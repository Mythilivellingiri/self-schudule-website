from typing import Optional
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from auth import get_current_user
import models

router = APIRouter(prefix="/profile", tags=["profile"])


class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    institution: Optional[str] = None
    timezone: Optional[str] = None
    parent_email: Optional[str] = None
    avatar_url: Optional[str] = None


def profile_dict(u: models.User):
    return {
        "id": u.id,
        "email": u.email,
        "name": u.name,
        "role": u.role,
        "institution": u.institution,
        "timezone": u.timezone or "UTC",
        "avatar_url": u.avatar_url,
        "parent_email": u.settings.parent_email if u.settings else None,
    }


@router.get("")
def get_profile(current_user: models.User = Depends(get_current_user)):
    return profile_dict(current_user)


@router.put("")
def update_profile(body: ProfileUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    if body.name is not None:
        current_user.name = body.name
    if body.institution is not None:
        current_user.institution = body.institution
    if body.timezone is not None:
        current_user.timezone = body.timezone
    if body.avatar_url is not None:
        current_user.avatar_url = body.avatar_url
    if body.parent_email is not None and current_user.settings:
        current_user.settings.parent_email = body.parent_email
    db.commit()
    db.refresh(current_user)
    return profile_dict(current_user)
