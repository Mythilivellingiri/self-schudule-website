from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from auth import get_current_user
import models

router = APIRouter(prefix="/courses", tags=["courses"])

COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#3b82f6", "#ef4444", "#14b8a6"]


def course_dict(c: models.Course):
    return {
        "id": c.id,
        "user_id": c.user_id,
        "title": c.title,
        "professor": c.professor,
        "credits": c.credits,
        "color": c.color,
        "created_at": c.created_at.isoformat() if c.created_at else None,
    }


class CourseIn(BaseModel):
    title: str
    professor: Optional[str] = None
    credits: Optional[int] = None
    color: Optional[str] = None


class CourseUpdate(BaseModel):
    title: Optional[str] = None
    professor: Optional[str] = None
    credits: Optional[int] = None
    color: Optional[str] = None


@router.get("")
def list_courses(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    courses = db.query(models.Course).filter(models.Course.user_id == current_user.id).all()
    return [course_dict(c) for c in courses]


@router.post("", status_code=201)
def create_course(body: CourseIn, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    count = db.query(models.Course).filter(models.Course.user_id == current_user.id).count()
    color = body.color or COLORS[count % len(COLORS)]
    course = models.Course(
        user_id=current_user.id,
        title=body.title,
        professor=body.professor,
        credits=body.credits,
        color=color,
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    return course_dict(course)


@router.get("/{course_id}")
def get_course(course_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    course = db.query(models.Course).filter(models.Course.id == course_id, models.Course.user_id == current_user.id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course_dict(course)


@router.put("/{course_id}")
def update_course(course_id: int, body: CourseUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    course = db.query(models.Course).filter(models.Course.id == course_id, models.Course.user_id == current_user.id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    if body.title is not None:
        course.title = body.title
    if body.professor is not None:
        course.professor = body.professor
    if body.credits is not None:
        course.credits = body.credits
    if body.color is not None:
        course.color = body.color
    db.commit()
    db.refresh(course)
    return course_dict(course)


@router.delete("/{course_id}", status_code=204)
def delete_course(course_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    course = db.query(models.Course).filter(models.Course.id == course_id, models.Course.user_id == current_user.id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    db.delete(course)
    db.commit()
