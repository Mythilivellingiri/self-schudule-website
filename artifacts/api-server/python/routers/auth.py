import random
import string
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from auth import (
    hash_password, verify_password, create_access_token,
    generate_otp, get_current_user
)
import models

router = APIRouter(prefix="/auth", tags=["auth"])


class RegisterIn(BaseModel):
    email: str
    password: str
    name: str


class VerifyOtpIn(BaseModel):
    email: str
    otp: str


class ResendOtpIn(BaseModel):
    email: str


class LoginIn(BaseModel):
    email: str
    password: str


def user_to_dict(u: models.User):
    return {
        "id": u.id,
        "email": u.email,
        "name": u.name,
        "role": u.role,
        "is_verified": u.is_verified,
        "onboarding_complete": u.onboarding_complete,
        "institution": u.institution,
        "timezone": u.timezone or "UTC",
        "avatar_url": u.avatar_url,
        "created_at": u.created_at.isoformat() if u.created_at else None,
    }


@router.post("/register", status_code=201)
def register(body: RegisterIn, db: Session = Depends(get_db)):
    existing = db.query(models.User).filter(models.User.email == body.email).first()
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")

    otp = generate_otp()
    otp_expires = datetime.utcnow() + timedelta(minutes=15)

    user = models.User(
        email=body.email,
        password_hash=hash_password(body.password),
        name=body.name,
        otp_code=otp,
        otp_expires_at=otp_expires,
    )
    db.add(user)
    db.commit()

    # In production, send email. For now, log OTP.
    print(f"[OTP] {body.email} → {otp}")

    return {"message": f"Account created. OTP sent to {body.email}. (Dev: {otp})"}


@router.post("/verify-otp")
def verify_otp(body: VerifyOtpIn, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == body.email).first()
    if not user:
        raise HTTPException(status_code=400, detail="User not found")
    if not user.otp_code or user.otp_code != body.otp:
        raise HTTPException(status_code=400, detail="Invalid OTP")
    if user.otp_expires_at and datetime.utcnow() > user.otp_expires_at:
        raise HTTPException(status_code=400, detail="OTP expired")

    user.is_verified = True
    user.otp_code = None
    user.otp_expires_at = None

    if not user.settings:
        settings = models.UserSettings(user_id=user.id)
        db.add(settings)

    db.commit()
    db.refresh(user)

    token = create_access_token(user.id)
    return {"token": token, "user": user_to_dict(user)}


@router.post("/resend-otp")
def resend_otp(body: ResendOtpIn, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == body.email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    otp = generate_otp()
    user.otp_code = otp
    user.otp_expires_at = datetime.utcnow() + timedelta(minutes=15)
    db.commit()

    print(f"[OTP] {body.email} → {otp}")
    return {"message": f"OTP resent. (Dev: {otp})"}


@router.post("/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == body.email).first()
    if not user or not user.password_hash:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not user.is_verified:
        raise HTTPException(status_code=403, detail="Email not verified")

    token = create_access_token(user.id)
    return {"token": token, "user": user_to_dict(user)}


@router.post("/logout")
def logout(current_user: models.User = Depends(get_current_user)):
    return {"message": "Logged out successfully"}


@router.get("/me")
def get_me(current_user: models.User = Depends(get_current_user)):
    return user_to_dict(current_user)
