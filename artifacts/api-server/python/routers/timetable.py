from typing import Optional, List
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from auth import get_current_user
import models

router = APIRouter(prefix="/timetable", tags=["timetable"])


def tt_dict(t: models.Timetable):
    return {
        "id": t.id,
        "user_id": t.user_id,
        "week_type": t.week_type,
        "is_finalized": t.is_finalized,
        "school_days": t.school_days.split(",") if t.school_days else ["monday", "tuesday", "wednesday", "thursday", "friday"],
    }


class TimetableUpdate(BaseModel):
    week_type: Optional[str] = None
    school_days: Optional[List[str]] = None
    is_finalized: Optional[bool] = None


def get_or_create_timetable(db: Session, user_id: int) -> models.Timetable:
    tt = db.query(models.Timetable).filter(models.Timetable.user_id == user_id).first()
    if not tt:
        tt = models.Timetable(user_id=user_id)
        db.add(tt)
        db.commit()
        db.refresh(tt)
    return tt


@router.get("")
def get_timetable(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    tt = get_or_create_timetable(db, current_user.id)
    return tt_dict(tt)


@router.put("")
def update_timetable(body: TimetableUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    tt = get_or_create_timetable(db, current_user.id)
    if body.week_type is not None:
        tt.week_type = body.week_type
    if body.school_days is not None:
        tt.school_days = ",".join(body.school_days)
    if body.is_finalized is not None:
        tt.is_finalized = body.is_finalized
    db.commit()
    db.refresh(tt)
    return tt_dict(tt)
