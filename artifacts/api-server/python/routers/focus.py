from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from auth import get_current_user
import models

router = APIRouter(prefix="/focus", tags=["focus"])


def focus_dict(f: models.FocusSession):
    return {
        "id": f.id,
        "user_id": f.user_id,
        "study_session_id": f.study_session_id,
        "started_at": f.started_at.isoformat() if f.started_at else None,
        "completed_at": f.completed_at.isoformat() if f.completed_at else None,
        "duration_minutes": f.duration_minutes,
        "pomodoros_completed": f.pomodoros_completed,
        "status": f.status,
    }


class FocusStartIn(BaseModel):
    study_session_id: int
    duration_minutes: int = 25


@router.post("/start", status_code=201)
def start_focus(body: FocusStartIn, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    session = db.query(models.StudySession).filter(
        models.StudySession.id == body.study_session_id,
        models.StudySession.user_id == current_user.id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Study session not found")

    focus = models.FocusSession(
        user_id=current_user.id,
        study_session_id=body.study_session_id,
        duration_minutes=body.duration_minutes,
        status="active",
    )
    db.add(focus)
    session.status = "confirmed"
    db.commit()
    db.refresh(focus)
    return focus_dict(focus)


@router.post("/{focus_id}/complete")
def complete_focus(focus_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    focus = db.query(models.FocusSession).filter(
        models.FocusSession.id == focus_id,
        models.FocusSession.user_id == current_user.id
    ).first()
    if not focus:
        raise HTTPException(status_code=404, detail="Focus session not found")

    focus.status = "completed"
    focus.completed_at = datetime.utcnow()
    focus.pomodoros_completed = focus.pomodoros_completed + 1

    # Mark study session completed
    study_session = db.query(models.StudySession).filter(
        models.StudySession.id == focus.study_session_id
    ).first()
    if study_session:
        study_session.status = "completed"

    db.commit()
    db.refresh(focus)
    return focus_dict(focus)
