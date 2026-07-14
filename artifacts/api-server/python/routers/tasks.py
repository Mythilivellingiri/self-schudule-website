from datetime import datetime, timedelta, date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from auth import get_current_user
import models

router = APIRouter(prefix="/tasks", tags=["tasks"])


def task_dict(t: models.Task):
    completed = sum(1 for s in t.study_sessions if s.status == "completed")
    return {
        "id": t.id,
        "user_id": t.user_id,
        "title": t.title,
        "description": t.description,
        "course_id": t.course_id,
        "course_title": t.course.title if t.course else None,
        "course_color": t.course.color if t.course else None,
        "due_date": t.due_date.isoformat() if t.due_date else None,
        "estimated_hours": t.estimated_hours,
        "priority": t.priority,
        "status": t.status,
        "ai_scheduled": t.ai_scheduled,
        "sessions_count": len(t.study_sessions),
        "sessions_completed": completed,
        "created_at": t.created_at.isoformat() if t.created_at else None,
    }


class TaskIn(BaseModel):
    title: str
    description: Optional[str] = None
    course_id: Optional[int] = None
    due_date: Optional[str] = None
    estimated_hours: Optional[float] = None
    priority: Optional[str] = "medium"


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    course_id: Optional[int] = None
    due_date: Optional[str] = None
    estimated_hours: Optional[float] = None
    priority: Optional[str] = None
    status: Optional[str] = None


@router.get("")
def list_tasks(
    status: Optional[str] = Query(None),
    course_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    q = db.query(models.Task).filter(models.Task.user_id == current_user.id)
    if status:
        q = q.filter(models.Task.status == status)
    if course_id:
        q = q.filter(models.Task.course_id == course_id)
    tasks = q.order_by(models.Task.created_at.desc()).all()
    return [task_dict(t) for t in tasks]


@router.post("", status_code=201)
def create_task(body: TaskIn, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    due = None
    if body.due_date:
        try:
            due = date.fromisoformat(body.due_date)
        except ValueError:
            pass

    task = models.Task(
        user_id=current_user.id,
        title=body.title,
        description=body.description,
        course_id=body.course_id,
        due_date=due,
        estimated_hours=body.estimated_hours,
        priority=body.priority or "medium",
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return task_dict(task)


@router.get("/{task_id}")
def get_task(task_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    task = db.query(models.Task).filter(models.Task.id == task_id, models.Task.user_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task_dict(task)


@router.put("/{task_id}")
def update_task(task_id: int, body: TaskUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    task = db.query(models.Task).filter(models.Task.id == task_id, models.Task.user_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    if body.title is not None:
        task.title = body.title
    if body.description is not None:
        task.description = body.description
    if body.course_id is not None:
        task.course_id = body.course_id
    if body.due_date is not None:
        try:
            task.due_date = date.fromisoformat(body.due_date)
        except ValueError:
            pass
    if body.estimated_hours is not None:
        task.estimated_hours = body.estimated_hours
    if body.priority is not None:
        task.priority = body.priority
    if body.status is not None:
        task.status = body.status

    db.commit()
    db.refresh(task)
    return task_dict(task)


@router.delete("/{task_id}", status_code=204)
def delete_task(task_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    task = db.query(models.Task).filter(models.Task.id == task_id, models.Task.user_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    db.delete(task)
    db.commit()


@router.post("/{task_id}/auto-schedule")
def auto_schedule_task(task_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    task = db.query(models.Task).filter(models.Task.id == task_id, models.Task.user_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    # Remove existing pending sessions
    db.query(models.StudySession).filter(
        models.StudySession.task_id == task_id,
        models.StudySession.status == "pending"
    ).delete()

    # Generate sessions based on estimated hours
    hours = task.estimated_hours or 2.0
    session_duration = 50  # minutes
    total_sessions = max(1, round((hours * 60) / session_duration))

    now = datetime.utcnow()
    course = task.course
    sessions = []

    for i in range(total_sessions):
        # Schedule sessions starting from tomorrow, 2 hours apart
        offset_days = i // 3
        offset_hours = (i % 3) * 2 + 9  # 9am, 11am, 1pm
        start = now.replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=offset_days + 1, hours=offset_hours)
        end = start + timedelta(minutes=session_duration)

        session = models.StudySession(
            user_id=current_user.id,
            task_id=task_id,
            title=f"Part {i+1} of {total_sessions}: {task.title}",
            start_time=start,
            end_time=end,
            duration_minutes=session_duration,
            status="pending",
            part_number=i + 1,
            total_parts=total_sessions,
        )
        db.add(session)
        sessions.append(session)

    task.ai_scheduled = True
    db.commit()
    for s in sessions:
        db.refresh(s)

    return [session_to_dict(s, course) for s in sessions]


def session_to_dict(s: models.StudySession, course=None):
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
        "course_color": (s.task.course.color if s.task and s.task.course else None) or (course.color if course else None),
    }
