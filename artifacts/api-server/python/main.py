from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import Base, engine
import models  # noqa: F401 — register all models before create_all

from routers import auth, onboarding, profile, courses, timetable, periods, tasks, sessions, focus, calendar, analytics, settings

# Create all tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(title="StudyFlow API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/healthz")
def health():
    return {"status": "ok"}


# Include all routers under /api prefix
app.include_router(auth.router, prefix="/api")
app.include_router(onboarding.router, prefix="/api")
app.include_router(profile.router, prefix="/api")
app.include_router(courses.router, prefix="/api")
app.include_router(timetable.router, prefix="/api")
app.include_router(periods.router, prefix="/api")
app.include_router(tasks.router, prefix="/api")
app.include_router(sessions.router, prefix="/api")
app.include_router(focus.router, prefix="/api")
app.include_router(calendar.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")
app.include_router(settings.router, prefix="/api")
