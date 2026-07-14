from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from auth import get_current_user
import models

router = APIRouter(prefix="/sessions", tags=["sessions"])


def session_dict(s: models.StudySession):
    return {
        "id": s.id,
        "task_id": s.task_id,
        "user_id": s.user_id,
        "title": s.title,
        "start_time": s.start_time.isoformat() if s.start_time else None,
        "end_time": s.end_time.isoformat() if s.end_time else None,
        "duration_minutes": s.duration_minutes,
        "status": s.status,
        "part_number": s.part_number,
        "total_parts": s.total_parts,
        "task_title": s.task.title if s.task else None,
        "course_color": s.task.course.color if s.task and s.task.course else None,
    }


class SessionUpdate(BaseModel):
    status: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None


@router.get("")
def list_sessions(
    task_id: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    date: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    q = db.query(models.StudySession).filter(models.StudySession.user_id == current_user.id)
    if task_id:
        q = q.filter(models.StudySession.task_id == task_id)
    if status:
        q = q.filter(models.StudySession.status == status)
    if date:
        try:
            from datetime import date as date_type
            d = date_type.fromisoformat(date)
            from datetime import datetime
            start = datetime(d.year, d.month, d.day)
            end = datetime(d.year, d.month, d.day, 23, 59, 59)
            q = q.filter(models.StudySession.start_time >= start, models.StudySession.start_time <= end)
        except ValueError:
            pass
    sessions = q.order_by(models.StudySession.start_time).all()
    return [session_dict(s) for s in sessions]


@router.get("/{session_id}")
def get_session(session_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    s = db.query(models.StudySession).filter(models.StudySession.id == session_id, models.StudySession.user_id == current_user.id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Session not found")
    return session_dict(s)


@router.put("/{session_id}")
def update_session(session_id: int, body: SessionUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    s = db.query(models.StudySession).filter(models.StudySession.id == session_id, models.StudySession.user_id == current_user.id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Session not found")
    if body.status is not None:
        s.status = body.status
    if body.start_time is not None:
        try:
            s.start_time = datetime.fromisoformat(body.start_time.replace("Z", "+00:00"))
        except ValueError:
            pass
    if body.end_time is not None:
        try:
            s.end_time = datetime.fromisoformat(body.end_time.replace("Z", "+00:00"))
        except ValueError:
            pass
    db.commit()
    db.refresh(s)
    return session_dict(s)


@router.post("/{session_id}/complete")
def complete_session(session_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    s = db.query(models.StudySession).filter(models.StudySession.id == session_id, models.StudySession.user_id == current_user.id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Session not found")
    s.status = "completed"
    db.commit()
    db.refresh(s)
    return session_dict(s)
