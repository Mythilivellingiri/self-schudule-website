from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from auth import get_current_user
import models

router = APIRouter(prefix="/onboarding", tags=["onboarding"])


class RoleIn(BaseModel):
    role: str  # school | college


class ProfileIn(BaseModel):
    name: str
    institution: str
    timezone: str


@router.post("/role")
def set_role(body: RoleIn, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    current_user.role = body.role
    db.commit()
    return {"message": f"Role set to {body.role}"}


@router.post("/profile")
def set_profile(body: ProfileIn, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    current_user.name = body.name
    current_user.institution = body.institution
    current_user.timezone = body.timezone
    db.commit()
    return {"message": "Profile updated"}


@router.post("/complete")
def complete_onboarding(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    current_user.onboarding_complete = True
    if not current_user.settings:
        settings = models.UserSettings(user_id=current_user.id)
        db.add(settings)
    db.commit()
    return {"message": "Onboarding complete"}
