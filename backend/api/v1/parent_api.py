from fastapi import APIRouter
from .endpoints import (
    parent_auth, 
    parent_dashboard, 
    parent_students, 
    parent_student_attendance, 
    parent_events, 
    parent_fees, 
    parent_exam_results, 
    parent_notifications,
    parent_fee_info,
    parent_attendance,
    parent_settings
)

api_router = APIRouter()

# Include all parent-related routes
api_router.include_router(parent_auth.router, prefix="/auth", tags=["parent-auth"])
api_router.include_router(parent_dashboard.router, prefix="/dashboard", tags=["parent-dashboard"])
api_router.include_router(parent_students.router, prefix="/students", tags=["parent-students"])
api_router.include_router(parent_student_attendance.router, prefix="/student-attendance", tags=["parent_student_attendance"])
api_router.include_router(parent_notifications.router, prefix="/notifications", tags=["parent_notifications"])
api_router.include_router(parent_events.router, prefix="/events", tags=["parent-events"])
api_router.include_router(parent_exam_results.router, prefix="/exam-results", tags=["parent_exam_results"])
api_router.include_router(parent_fees.router, prefix="/fees", tags=["parent-fees"])
api_router.include_router(parent_attendance.router, prefix="/attendance", tags=["parent_attendance"])
api_router.include_router(parent_fee_info.router, prefix="/fee-info", tags=["parent-fee-info"])
api_router.include_router(parent_settings.router, prefix="/settings", tags=["parent-settings"])
