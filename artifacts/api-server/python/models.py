from datetime import datetime, date
from sqlalchemy import (
    Column, Integer, String, Boolean, Float, DateTime, Date,
    ForeignKey, Text, ARRAY, func
)
from sqlalchemy.orm import relationship
from database import Base


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=True)
    name = Column(String, nullable=False)
    role = Column(String, nullable=True)  # school | college
    is_verified = Column(Boolean, default=False)
    onboarding_complete = Column(Boolean, default=False)
    institution = Column(String, nullable=True)
    timezone = Column(String, default="UTC")
    avatar_url = Column(String, nullable=True)
    otp_code = Column(String, nullable=True)
    otp_expires_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    courses = relationship("Course", back_populates="user", cascade="all, delete-orphan")
    periods = relationship("Period", back_populates="user", cascade="all, delete-orphan")
    timetable = relationship("Timetable", back_populates="user", uselist=False, cascade="all, delete-orphan")
    tasks = relationship("Task", back_populates="user", cascade="all, delete-orphan")
    study_sessions = relationship("StudySession", back_populates="user", cascade="all, delete-orphan")
    focus_sessions = relationship("FocusSession", back_populates="user", cascade="all, delete-orphan")
    calendar_events = relationship("CalendarEvent", back_populates="user", cascade="all, delete-orphan")
    settings = relationship("UserSettings", back_populates="user", uselist=False, cascade="all, delete-orphan")


class Course(Base):
    __tablename__ = "courses"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String, nullable=False)
    professor = Column(String, nullable=True)
    credits = Column(Integer, nullable=True)
    color = Column(String, default="#6366f1")
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="courses")
    tasks = relationship("Task", back_populates="course")


class Timetable(Base):
    __tablename__ = "timetables"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    week_type = Column(String, default="fixed")  # fixed | rotating_ab
    is_finalized = Column(Boolean, default=False)
    school_days = Column(Text, default="monday,tuesday,wednesday,thursday,friday")

    user = relationship("User", back_populates="timetable")
    periods = relationship("Period", back_populates="timetable")


class Period(Base):
    __tablename__ = "periods"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    timetable_id = Column(Integer, ForeignKey("timetables.id"), nullable=True)
    name = Column(String, nullable=False)
    subject = Column(String, nullable=True)
    color = Column(String, nullable=True)
    start_time = Column(String, nullable=False)  # HH:MM
    end_time = Column(String, nullable=False)    # HH:MM
    day_of_week = Column(String, nullable=False)
    week_label = Column(String, nullable=True)   # A | B | null

    user = relationship("User", back_populates="periods")
    timetable = relationship("Timetable", back_populates="periods")


class Task(Base):
    __tablename__ = "tasks"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    due_date = Column(Date, nullable=True)
    estimated_hours = Column(Float, nullable=True)
    priority = Column(String, default="medium")  # low | medium | high
    status = Column(String, default="pending")   # pending | in_progress | completed
    ai_scheduled = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="tasks")
    course = relationship("Course", back_populates="tasks")
    study_sessions = relationship("StudySession", back_populates="task", cascade="all, delete-orphan")


class StudySession(Base):
    __tablename__ = "study_sessions"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    task_id = Column(Integer, ForeignKey("tasks.id"), nullable=False)
    title = Column(String, nullable=True)
    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=False)
    duration_minutes = Column(Integer, default=50)
    status = Column(String, default="pending")  # pending | confirmed | completed | skipped
    part_number = Column(Integer, default=1)
    total_parts = Column(Integer, default=1)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="study_sessions")
    task = relationship("Task", back_populates="study_sessions")
    focus_sessions = relationship("FocusSession", back_populates="study_session")


class FocusSession(Base):
    __tablename__ = "focus_sessions"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    study_session_id = Column(Integer, ForeignKey("study_sessions.id"), nullable=False)
    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    duration_minutes = Column(Integer, default=25)
    pomodoros_completed = Column(Integer, default=0)
    status = Column(String, default="active")  # active | completed | cancelled

    user = relationship("User", back_populates="focus_sessions")
    study_session = relationship("StudySession", back_populates="focus_sessions")


class CalendarEvent(Base):
    __tablename__ = "calendar_events"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=False)
    event_type = Column(String, default="personal")  # class | study | task | personal | focus
    color = Column(String, nullable=True)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=True)
    task_id = Column(Integer, ForeignKey("tasks.id"), nullable=True)
    is_recurring = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="calendar_events")


class UserSettings(Base):
    __tablename__ = "user_settings"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    theme = Column(String, default="system")
    notifications_enabled = Column(Boolean, default=True)
    pomodoro_duration = Column(Integer, default=25)
    break_duration = Column(Integer, default=5)
    parent_email = Column(String, nullable=True)
    distraction_blocker_enabled = Column(Boolean, default=False)
    blocked_sites_json = Column(Text, default="[]")

    user = relationship("User", back_populates="settings")
