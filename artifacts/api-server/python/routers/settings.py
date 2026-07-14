import json
from typing import Optional, List
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from auth import get_current_user
import models

router = APIRouter(prefix="/settings", tags=["settings"])


def settings_dict(s: models.UserSettings):
    try:
        blocked = json.loads(s.blocked_sites_json or "[]")
    except Exception:
        blocked = []
    return {
        "user_id": s.user_id,
        "theme": s.theme,
        "notifications_enabled": s.notifications_enabled,
        "pomodoro_duration": s.pomodoro_duration,
        "break_duration": s.break_duration,
        "parent_email": s.parent_email,
        "distraction_blocker_enabled": s.distraction_blocker_enabled,
        "blocked_sites": blocked,
    }


def get_or_create_settings(db: Session, user_id: int) -> models.UserSettings:
    s = db.query(models.UserSettings).filter(models.UserSettings.user_id == user_id).first()
    if not s:
        s = models.UserSettings(user_id=user_id)
        db.add(s)
        db.commit()
        db.refresh(s)
    return s


class SettingsUpdate(BaseModel):
    theme: Optional[str] = None
    notifications_enabled: Optional[bool] = None
    pomodoro_duration: Optional[int] = None
    break_duration: Optional[int] = None
    parent_email: Optional[str] = None
    distraction_blocker_enabled: Optional[bool] = None
    blocked_sites: Optional[List[str]] = None


@router.get("")
def get_settings(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    s = get_or_create_settings(db, current_user.id)
    return settings_dict(s)


@router.put("")
def update_settings(body: SettingsUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    s = get_or_create_settings(db, current_user.id)
    if body.theme is not None:
        s.theme = body.theme
    if body.notifications_enabled is not None:
        s.notifications_enabled = body.notifications_enabled
    if body.pomodoro_duration is not None:
        s.pomodoro_duration = body.pomodoro_duration
    if body.break_duration is not None:
        s.break_duration = body.break_duration
    if body.parent_email is not None:
        s.parent_email = body.parent_email
    if body.distraction_blocker_enabled is not None:
        s.distraction_blocker_enabled = body.distraction_blocker_enabled
    if body.blocked_sites is not None:
        s.blocked_sites_json = json.dumps(body.blocked_sites)
    db.commit()
    db.refresh(s)
    return settings_dict(s)
