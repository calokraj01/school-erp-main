from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import and_, func, text
from typing import Any, List, Dict, Optional
from datetime import datetime
from pydantic import BaseModel

from db.database import get_db
from models.models import Parent, Student, ExamResult
from api.v1.endpoints.parent_auth import get_current_parent

router = APIRouter()

@router.get("/exam-types")
async def get_exam_types(
    db: AsyncSession = Depends(get_db),
    current_parent = Depends(get_current_parent)
):
    """Get all available exam types"""
    try:
        # Get distinct exam types from examresults table
        exam_types_query = text("""
            SELECT DISTINCT examtype 
            FROM examresults 
            ORDER BY examtype
        """)
        
        result = await db.execute(exam_types_query)
        exam_types = [row[0] for row in result.fetchall()]

        if not exam_types:
            # Return default exam types if none found
            return {"exam_types": ["quarterly", "half-yearly", "annual"]}

        return {"exam_types": exam_types}

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@router.get("/exam-results/{student_id}")
async def get_exam_results(
    student_id: str,
    examtype: str = Query(..., description="Exam type (unittest, quarterly, half-yearly, annual)"),
    db: AsyncSession = Depends(get_db),
    current_parent = Depends(get_current_parent)
):
    """Get exam results for a specific student and exam type"""
    
    try:
        # Verify parent owns this student
        parent_check_query = text("""
            SELECT COUNT(*) as count 
            FROM students 
            WHERE studentid = :student_id AND parentid = :parent_id
        """)
        
        parent_result = await db.execute(
            parent_check_query, 
            {"student_id": student_id, "parent_id": current_parent.parentid}
        )
        parent_count = parent_result.fetchone()
        
        if not parent_count or parent_count.count == 0:
            raise HTTPException(status_code=403, detail="Access denied")

        # Get exam results for the specific exam type
        exam_results_query = text("""
            SELECT id, studentid, name, class, examtype, examdate, subject, marks
            FROM examresults 
            WHERE studentid = :student_id AND examtype = :examtype
            ORDER BY subject
        """)
        
        exam_results = await db.execute(
            exam_results_query, 
            {"student_id": student_id, "examtype": examtype}
        )
        results = exam_results.fetchall()

        # Get student summary data
        student_summary_query = text("""
            SELECT studentid, name, class, quarterlytotalmarks, quarterlypercentage,
                   halfyearlytotalmarks, halfyearlypercentage, annualtotalmarks, annualpercentage
            FROM students 
            WHERE studentid = :student_id
        """)
        
        student_summary = await db.execute(
            student_summary_query, 
            {"student_id": student_id}
        )
        summary = student_summary.fetchone()

        if not summary:
            raise HTTPException(status_code=404, detail="Student not found")

        # Convert results to list of dictionaries
        results_list = []
        for result in results:
            results_list.append({
                "id": result[0],
                "studentid": result[1],
                "name": result[2],
                "class": result[3],
                "examtype": result[4],
                "examdate": str(result[5]),
                "subject": result[6],
                "marks": result[7]
            })

        # Convert summary to dictionary
        summary_dict = {
            "studentid": summary[0],
            "name": summary[1],
            "class": summary[2],
            "quarterlytotalmarks": summary[3] or 0,
            "quarterlypercentage": summary[4] or 0,
            "halfyearlytotalmarks": summary[5] or 0,
            "halfyearlypercentage": summary[6] or 0,
            "annualtotalmarks": summary[7] or 0,
            "annualpercentage": summary[8] or 0
        }

        return {
            "results": results_list,
            "summary": summary_dict,
            "maxMarksPerSubject": 100
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@router.get("/{student_id}")
async def get_student_exam_results(
    student_id: str,
    exam_type: Optional[str] = Query(None, description="Filter by exam type: unittest, quarterly, half-yearly, annual"),
    current_parent: Parent = Depends(get_current_parent),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Get exam results for a specific student with subject-wise marks and overall statistics
    """
    # Verify the student belongs to the parent
    student_query = select(Student).where(
        Student.studentid == student_id,
        Student.parentid == current_parent.parentid
    )
    student_result = await db.execute(student_query)
    student = student_result.scalars().first()
    
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found or does not belong to the parent"
        )
    
    # Query exam results from examresults table
    exam_query = select(ExamResult).where(ExamResult.studentid == student_id)
    
    if exam_type:
        exam_query = exam_query.where(ExamResult.examtype == exam_type)
        
    exam_query = exam_query.order_by(ExamResult.examdate.desc())
    
    exam_result = await db.execute(exam_query)
    exam_records = exam_result.scalars().all()
    
    # Group results by exam type
    exam_types_data = {}
    all_subjects = set()
    
    for record in exam_records:
        if record.examtype not in exam_types_data:
            exam_types_data[record.examtype] = {
                "subjects": {},
                "total_marks": 0,
                "subject_count": 0
            }
        
        exam_types_data[record.examtype]["subjects"][record.subject] = {
            "marks": record.marks,
            "exam_date": record.examdate.isoformat() if record.examdate else None
        }
        exam_types_data[record.examtype]["total_marks"] += record.marks
        exam_types_data[record.examtype]["subject_count"] += 1
        all_subjects.add(record.subject)
    
    # Get overall statistics from students table
    overall_stats = {
        "quarterly": {
            "total": student.quarterlytotalmarks or 0,
            "percentage": student.quarterlypercentage or 0.0
        },
        "half-yearly": {
            "total": student.halfyearlytotalmarks or 0,
            "percentage": student.halfyearlypercentage or 0.0
        },
        "annual": {
            "total": student.annualtotalmarks or 0,
            "percentage": student.annualpercentage or 0.0
        }
    }
    
    # Prepare exam summaries
    exam_summaries = []
    for exam_type_key, data in exam_types_data.items():
        # Use overall stats if available, otherwise calculate from subject marks
        if exam_type_key in overall_stats and overall_stats[exam_type_key]["total"] > 0:
            total_marks = overall_stats[exam_type_key]["total"]
            percentage = overall_stats[exam_type_key]["percentage"]
        else:
            total_marks = data["total_marks"]
            max_possible = data["subject_count"] * 100  # Assuming max marks per subject is 100
            percentage = (total_marks / max_possible * 100) if max_possible > 0 else 0
        
        exam_summaries.append({
            "exam_type": exam_type_key,
            "subjects": data["subjects"],
            "total_marks": total_marks,
            "percentage": round(percentage, 1),
            "grade": get_grade(percentage),
            "subject_count": data["subject_count"]
        })
    
    # Prepare subject-wise comparison data for charts
    subject_comparison = []
    for subject in sorted(all_subjects):
        subject_data = {
            "subject": subject,
            "marks": []
        }
        
        for exam_type_key in ["unittest", "quarterly", "half-yearly", "annual"]:
            if exam_type_key in exam_types_data and subject in exam_types_data[exam_type_key]["subjects"]:
                mark = exam_types_data[exam_type_key]["subjects"][subject]["marks"]
            else:
                mark = 0
            
            subject_data["marks"].append({
                "exam_type": exam_type_key,
                "mark": mark
            })
        
        subject_comparison.append(subject_data)
    
    # Calculate progress by exam type for charts
    progress_by_exam = []
    for exam_type_key in ["unittest", "quarterly", "half-yearly", "annual"]:
        if exam_type_key in exam_types_data:
            if exam_type_key in overall_stats and overall_stats[exam_type_key]["percentage"] > 0:
                percentage = overall_stats[exam_type_key]["percentage"]
            else:
                data = exam_types_data[exam_type_key]
                max_possible = data["subject_count"] * 100
                percentage = (data["total_marks"] / max_possible * 100) if max_possible > 0 else 0
        else:
            percentage = 0
            
        progress_by_exam.append({
            "exam": exam_type_key.replace("-", " ").title(),
            "percentage": round(percentage, 1)
        })
    
    return {
        "student_id": student_id,
        "student_name": student.name,
        "class": student.class_,
        "roll_no": student.rollno,
        "exam_results": exam_summaries,
        "subject_comparison": subject_comparison,
        "progress_by_exam": progress_by_exam,
        "overall_stats": overall_stats,
        "available_exam_types": list(exam_types_data.keys()),
        "total_subjects": len(all_subjects)
    }

def get_grade(percentage):
    """Helper function to determine grade based on percentage"""
    if percentage >= 90:
        return "A+"
    elif percentage >= 80:
        return "A"
    elif percentage >= 70:
        return "B+"
    elif percentage >= 60:
        return "B"
    elif percentage >= 50:
        return "C"
    elif percentage >= 40:
        return "D"
    else:
        return "F"
