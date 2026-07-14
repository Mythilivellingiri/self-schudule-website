from datetime import datetime, date as date_type
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from auth import get_current_user
import models

router = APIRouter(prefix="/calendar", tags=["calendar"])


def event_dict(e: models.CalendarEvent):
    return {
        "id": e.id,
        "user_id": e.user_id,
        "title": e.title,
        "description": e.description,
        "start_time": e.start_time.isoformat() if e.start_time else None,
        "end_time": e.end_time.isoformat() if e.end_time else None,
        "event_type": e.event_type,
        "color": e.color,
        "course_id": e.course_id,
        "task_id": e.task_id,
        "is_recurring": e.is_recurring,
    }


class EventIn(BaseModel):
    title: str
    description: Optional[str] = None
    start_time: str
    end_time: str
    event_type: str = "personal"
    color: Optional[str] = None
    course_id: Optional[int] = None


@router.get("/events")
def get_events(
    start_date: str = Query(...),
    end_date: str = Query(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    try:
        start = datetime.fromisoformat(start_date) if "T" in start_date else datetime(
            *[int(x) for x in start_date.split("-")]
        )
        end_d = date_type.fromisoformat(end_date)
        end = datetime(end_d.year, end_d.month, end_d.day, 23, 59, 59)
    except Exception:
        start = datetime.utcnow().replace(hour=0, minute=0, second=0)
        end = datetime.utcnow().replace(hour=23, minute=59, second=59)

    events = db.query(models.CalendarEvent).filter(
        models.CalendarEvent.user_id == current_user.id,
        models.CalendarEvent.start_time >= start,
        models.CalendarEvent.start_time <= end,
    ).all()

    # Also include confirmed/pending study sessions as calendar events
    sessions = db.query(models.StudySession).filter(
        models.StudySession.user_id == current_user.id,
        models.StudySession.start_time >= start,
        models.StudySession.start_time <= end,
    ).all()

    result = [event_dict(e) for e in events]
    for s in sessions:
        result.append({
            "id": -s.id,  # negative to distinguish
            "user_id": s.user_id,
            "title": s.title or f"Study: {s.task.title if s.task else ''}",
            "description": None,
            "start_time": s.start_time.isoformat() if s.start_time else None,
            "end_time": s.end_time.isoformat() if s.end_time else None,
            "event_type": "study",
            "color": s.task.course.color if s.task and s.task.course else "#6366f1",
            "course_id": s.task.course_id if s.task else None,
            "task_id": s.task_id,
            "is_recurring": False,
        })

    return result


@router.post("/events", status_code=201)
def create_event(body: EventIn, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    try:
        start = datetime.fromisoformat(body.start_time.replace("Z", "+00:00"))
        end = datetime.fromisoformat(body.end_time.replace("Z", "+00:00"))
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid datetime format")

    event = models.CalendarEvent(
        user_id=current_user.id,
        title=body.title,
        description=body.description,
        start_time=start,
        end_time=end,
        event_type=body.event_type,
        color=body.color,
        course_id=body.course_id,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event_dict(event)


@router.delete("/events/{event_id}", status_code=204)
def delete_event(event_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    event = db.query(models.CalendarEvent).filter(
        models.CalendarEvent.id == event_id,
        models.CalendarEvent.user_id == current_user.id
    ).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    db.delete(event)
    db.commit()
