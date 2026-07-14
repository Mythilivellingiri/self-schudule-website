from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from auth import get_current_user
import models

router = APIRouter(prefix="/periods", tags=["periods"])


def period_dict(p: models.Period):
    return {
        "id": p.id,
        "user_id": p.user_id,
        "name": p.name,
        "subject": p.subject,
        "color": p.color,
        "start_time": p.start_time,
        "end_time": p.end_time,
        "day_of_week": p.day_of_week,
        "week_label": p.week_label,
    }


class PeriodIn(BaseModel):
    name: str
    subject: Optional[str] = None
    color: Optional[str] = None
    start_time: str
    end_time: str
    day_of_week: str
    week_label: Optional[str] = None


class PeriodUpdate(BaseModel):
    name: Optional[str] = None
    subject: Optional[str] = None
    color: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    day_of_week: Optional[str] = None
    week_label: Optional[str] = None


@router.get("")
def list_periods(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    periods = db.query(models.Period).filter(models.Period.user_id == current_user.id).all()
    return [period_dict(p) for p in periods]


@router.post("", status_code=201)
def create_period(body: PeriodIn, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    # get or create timetable
    tt = db.query(models.Timetable).filter(models.Timetable.user_id == current_user.id).first()
    period = models.Period(
        user_id=current_user.id,
        timetable_id=tt.id if tt else None,
        name=body.name,
        subject=body.subject,
        color=body.color,
        start_time=body.start_time,
        end_time=body.end_time,
        day_of_week=body.day_of_week,
        week_label=body.week_label,
    )
    db.add(period)
    db.commit()
    db.refresh(period)
    return period_dict(period)


@router.put("/{period_id}")
def update_period(period_id: int, body: PeriodUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    period = db.query(models.Period).filter(models.Period.id == period_id, models.Period.user_id == current_user.id).first()
    if not period:
        raise HTTPException(status_code=404, detail="Period not found")
    for field, val in body.model_dump(exclude_none=True).items():
        setattr(period, field, val)
    db.commit()
    db.refresh(period)
    return period_dict(period)


@router.delete("/{period_id}", status_code=204)
def delete_period(period_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    period = db.query(models.Period).filter(models.Period.id == period_id, models.Period.user_id == current_user.id).first()
    if not period:
        raise HTTPException(status_code=404, detail="Period not found")
    db.delete(period)
    db.commit()
