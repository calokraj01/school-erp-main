from fastapi import APIRouter
from api.v1.endpoints import (
    auth,
    students,
    teachers,
    parents,
    attendance,
    subjects,
    notifications,
    classes,
    class_timetables,
    fees,
    dashboard,
    events,
    leaves,
    director,
    expenditures,
    management,
)

api_router = APIRouter()

# Include all routers
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(students.router, prefix="/students", tags=["Students"])
api_router.include_router(teachers.router, prefix="/teachers", tags=["Teachers"])
api_router.include_router(parents.router, prefix="/parents", tags=["Parents"])
api_router.include_router(attendance.router, prefix="/attendance", tags=["Attendance"])
api_router.include_router(subjects.router, prefix="/subjects", tags=["Subjects"])
api_router.include_router(notifications.router, prefix="/notifications", tags=["Notifications"])
api_router.include_router(classes.router, prefix="/classes", tags=["Classes"])
api_router.include_router(class_timetables.router, prefix="/class-timetables", tags=["Class Timetables"])
api_router.include_router(fees.router, prefix="/fees", tags=["Fees"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"])
api_router.include_router(events.router, prefix="/events", tags=["Events"])
api_router.include_router(leaves.router, prefix="/leaves", tags=["Leaves"])
api_router.include_router(director.router, prefix="/director", tags=["Director Profile"])
api_router.include_router(expenditures.router, prefix="/expenditures", tags=["Expenditures"])
api_router.include_router(management.router, prefix="/management", tags=["Management"])
