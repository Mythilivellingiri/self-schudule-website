from datetime import datetime, timedelta, date as date_type
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from auth import get_current_user
import models

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/summary")
def get_summary(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    now = datetime.utcnow()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    today_end = now.replace(hour=23, minute=59, second=59)
    week_start = today_start - timedelta(days=7)

    total_tasks = db.query(models.Task).filter(models.Task.user_id == current_user.id).count()
    completed_tasks = db.query(models.Task).filter(
        models.Task.user_id == current_user.id,
        models.Task.status == "completed"
    ).count()

    pending_sessions = db.query(models.StudySession).filter(
        models.StudySession.user_id == current_user.id,
        models.StudySession.status.in_(["pending", "confirmed"])
    ).count()

    # Focus hours today
    today_focus = db.query(models.FocusSession).filter(
        models.FocusSession.user_id == current_user.id,
        models.FocusSession.status == "completed",
        models.FocusSession.completed_at >= today_start,
        models.FocusSession.completed_at <= today_end,
    ).all()
    focus_hours_today = sum(f.duration_minutes for f in today_focus) / 60

    # Focus hours this week
    week_focus = db.query(models.FocusSession).filter(
        models.FocusSession.user_id == current_user.id,
        models.FocusSession.status == "completed",
        models.FocusSession.completed_at >= week_start,
    ).all()
    focus_hours_week = sum(f.duration_minutes for f in week_focus) / 60

    # Streak: consecutive days with at least one completed session
    streak_days = 0
    check_date = today_start
    for _ in range(30):
        day_end = check_date.replace(hour=23, minute=59, second=59)
        count = db.query(models.StudySession).filter(
            models.StudySession.user_id == current_user.id,
            models.StudySession.status == "completed",
            models.StudySession.end_time >= check_date,
            models.StudySession.end_time <= day_end,
        ).count()
        if count > 0:
            streak_days += 1
            check_date -= timedelta(days=1)
        else:
            break

    # Upcoming deadlines
    upcoming_tasks = db.query(models.Task).filter(
        models.Task.user_id == current_user.id,
        models.Task.due_date is not None,
        models.Task.status != "completed",
        models.Task.due_date >= now.date(),
    ).order_by(models.Task.due_date).limit(5).all()

    deadlines = []
    for t in upcoming_tasks:
        if t.due_date:
            days = (t.due_date - now.date()).days
            deadlines.append({
                "task_id": t.id,
                "title": t.title,
                "due_date": t.due_date.isoformat(),
                "days_until_due": days,
                "priority": t.priority,
                "course_title": t.course.title if t.course else None,
                "course_color": t.course.color if t.course else None,
            })

    # Today's sessions
    today_sessions = db.query(models.StudySession).filter(
        models.StudySession.user_id == current_user.id,
        models.StudySession.start_time >= today_start,
        models.StudySession.start_time <= today_end,
    ).order_by(models.StudySession.start_time).all()

    def session_dict(s):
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

    return {
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "pending_sessions": pending_sessions,
        "focus_hours_today": round(focus_hours_today, 2),
        "focus_hours_week": round(focus_hours_week, 2),
        "streak_days": streak_days,
        "upcoming_deadlines": deadlines,
        "today_sessions": [session_dict(s) for s in today_sessions],
    }


@router.get("/weekly")
def get_weekly(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    now = datetime.utcnow()
    result = []
    day_names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

    for i in range(6, -1, -1):
        day = now - timedelta(days=i)
        day_start = day.replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day.replace(hour=23, minute=59, second=59)

        completed = db.query(models.StudySession).filter(
            models.StudySession.user_id == current_user.id,
            models.StudySession.status == "completed",
            models.StudySession.end_time >= day_start,
            models.StudySession.end_time <= day_end,
        ).all()

        focus_sessions = db.query(models.FocusSession).filter(
            models.FocusSession.user_id == current_user.id,
            models.FocusSession.status == "completed",
            models.FocusSession.completed_at >= day_start,
            models.FocusSession.completed_at <= day_end,
        ).all()

        study_hours = sum(s.duration_minutes for s in completed) / 60
        focus_hours = sum(f.duration_minutes for f in focus_sessions) / 60

        result.append({
            "date": day.date().isoformat(),
            "day_name": day_names[day.weekday()],
            "study_hours": round(study_hours, 2),
            "focus_hours": round(focus_hours, 2),
            "sessions_completed": len(completed),
        })

    return result
