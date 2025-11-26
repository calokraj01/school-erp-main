from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Body, Response, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_, delete as sqlalchemy_delete, update as sqlalchemy_update, Integer, distinct
from sqlalchemy.orm import aliased # Keep if used, remove if not
from db.database import get_db
from models.models import Student, ExamResult, Attendance, ClassManagement, Parent # Added ClassManagement, Parent
from schemas.student import StudentSchema, StudentCreate, StudentUpdate # StudentPerformance might be needed if returned directly
from schemas.auth import TokenData
from api.v1.endpoints.auth import get_current_user
import csv
import io
from datetime import date 
import logging

logger = logging.getLogger(__name__)
router = APIRouter()

# --- ID Generation ---
async def get_next_student_id(db: AsyncSession) -> str:
    # This logic should be identical to your previous stable version
    last_student_result = await db.execute(
        select(Student.studentid).order_by(Student.studentid.desc()).limit(1)
    )
    last_student_id = last_student_result.scalar_one_or_none()

    if last_student_id is None:
        return "S00001"
    
    try:
        prefix = last_student_id[0]
        # Handle cases where studentid might be purely numeric or have different prefix logic
        if not prefix.isalpha(): # Assuming 'S' is the standard prefix
            # This block might need adjustment based on your exact historical ID formats if they varied
            current_number = int(last_student_id) # Or int(last_student_id[1:]) if prefix was always there but sometimes not 'S'
            new_number = current_number + 1
            # Preserve leading zeros or original length if that was the convention
            if last_student_id.startswith('0') and len(last_student_id) > len(str(new_number)): 
                 # This specific formatting might be new or adjusted
                 return f"S{new_number:0{len(last_student_id)-1}d}" 
            elif len(last_student_id) > len(str(new_number)): # General case for padding
                 return f"{new_number:0{len(last_student_id)}d}" # Or f"S{new_number:05d}" if always 5 digits after S
            return f"S{new_number:05d}" # Default to Sxxxxx format

        current_number = int(last_student_id[1:])
        new_number = current_number + 1
        return f"{prefix}{new_number:05d}"
    except (ValueError, IndexError): 
        # Fallback if parsing fails (e.g., unexpected format in DB)
        all_ids_result = await db.execute(select(Student.studentid))
        max_num = 0
        default_prefix = "S" # Fallback prefix
        for sid_tuple in all_ids_result.fetchall():
            sid_str = sid_tuple[0]
            if sid_str and sid_str[0].isalpha(): # Try to infer prefix from existing data
                default_prefix = sid_str[0] 
            numeric_part = ''.join(filter(str.isdigit, sid_str))
            if numeric_part: 
                max_num = max(max_num, int(numeric_part))
        return f"{default_prefix}{max_num + 1:05d}"

# --- Student CRUD ---
@router.post("/", response_model=StudentSchema, status_code=status.HTTP_201_CREATED)
async def create_student(
    student_in: StudentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user) 
):
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")

    generated_student_id = await get_next_student_id(db)
    
    # --- NEW LOGIC for Parent Linking ---
    final_parent_name = student_in.parentname 
    if student_in.parentid:
        parent_record = await db.get(Parent, student_in.parentid)
        if not parent_record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Parent with ID {student_in.parentid} not found.")
        final_parent_name = parent_record.name # Sync parent name from Parent record
    # --- END NEW LOGIC for Parent Linking ---

    student_data = student_in.model_dump(by_alias=True, exclude_none=True)
    student_data['parentname'] = final_parent_name # Ensure parentname is set based on new/existing parent logic

    # Core student data assignment
    new_student = Student( 
        studentid=generated_student_id,
        **student_data, # This includes parentid if provided in student_in
        # Default performance fields - this should be consistent with previous version
        quarterlytotalmarks=0.0,
        quarterlypercentage=0.0,
        halfyearlytotalmarks=0.0,
        halfyearlypercentage=0.0,
        annualtotalmarks=0.0,
        annualpercentage=0.0
    )
    db.add(new_student)

    # --- NEW LOGIC for ClassManagement Count Update ---
    class_management_record = None
    if student_in.class_: # Ensure class is provided
        class_management_record = await db.get(ClassManagement, student_in.class_)
        if class_management_record:
            class_management_record.studentcount = (class_management_record.studentcount or 0) + 1
        else:
            logger.warning(f"Class '{student_in.class_}' not found in ClassManagement. Student count not updated.")
            # Depending on requirements, you might raise an error here if class must exist
            # raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Class '{student_in.class_}' is not a configured class.")
    # --- END NEW LOGIC for ClassManagement Count Update ---

    try:
        await db.commit()
        await db.refresh(new_student)
        if class_management_record and student_in.class_: # also refresh if it was updated
             await db.refresh(class_management_record)
        logger.info(f"Student {generated_student_id} created. Class: {student_in.class_}.")
        return new_student
    except Exception as e:
        await db.rollback()
        logger.error(f"Error creating student: {e}", exc_info=True)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to create student.")


@router.get("/", response_model=List[StudentSchema])
async def read_students(
    skip: int = 0, limit: int = 100,
    search: Optional[str] = Query(None, description="Search by name, class, student ID, parent ID, or parent name"), 
    class_filter: Optional[str] = Query(None, alias="class_filter", description="Filter by class name"),
    sort_by: Optional[str] = Query(None, description="Field to sort by (e.g., name, class_, joiningyear)"), # Use class_ for schema field
    sort_dir: Optional[str] = Query("asc", description="Sort direction: 'asc' or 'desc'"),
    db: AsyncSession = Depends(get_db), 
    current_user: TokenData = Depends(get_current_user) 
):
    query = select(Student) 

    if class_filter and class_filter != "All Classes": # Assuming "All Classes" means no filter
        query = query.where(Student.class_ == class_filter)

    if search:
        search_term = f"%{search.lower()}%"
        search_conditions = [
            func.lower(Student.name).like(search_term),
            func.lower(Student.class_).like(search_term), 
            func.lower(Student.studentid).like(search_term), # Student ID is often case-sensitive in search
            # --- NEW SEARCH FIELD ---
            func.lower(Student.parentid).like(search_term), 
            # --- END NEW SEARCH FIELD ---
        ]
        # These hasattr checks are good practice if fields are truly optional in the model
        if hasattr(Student, 'parentname') and Student.parentname.is_attribute: # Check if it's a mapped attribute
             search_conditions.append(func.lower(Student.parentname).like(search_term))
        if hasattr(Student, 'address') and Student.address.is_attribute:
             search_conditions.append(func.lower(Student.address).like(search_term))
        query = query.where(or_(*search_conditions))
          
    if sort_by:
        column_to_sort = getattr(Student, sort_by, None)
        if column_to_sort and hasattr(column_to_sort, 'desc'): # Ensure it's a valid column attribute
            if sort_dir.lower() == "desc":
                query = query.order_by(column_to_sort.desc())
            else:
                query = query.order_by(column_to_sort.asc())
        else: # Default sort if sort_by is invalid
            logger.warning(f"Invalid sort_by field: {sort_by}. Defaulting to sort by name.")
            query = query.order_by(Student.name.asc()) 
    else: # Default sort if sort_by is not provided
        query = query.order_by(Student.rollno.asc()) 

    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    students = result.scalars().all()
    return students 

@router.get("/classes/", response_model=List[str]) # Fetches distinct classes from Students table
async def get_unique_student_classes(
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user) # Auth for consistency, may not be strictly needed if public
):
    query = select(distinct(Student.class_)).where(Student.class_ != None).order_by(Student.class_)
    result = await db.execute(query)
    classes = result.scalars().all()
    return classes

@router.get("/{student_id}", response_model=StudentSchema)
async def read_student( # Get a single student by ID
    student_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user) # Auth for consistency
):
    # Using db.get for primary key lookup is efficient
    student = await db.get(Student, student_id) 
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")
    return student

@router.get("/{student_id}/with-parent/", response_model=dict)
async def get_student_with_parent_details(
    student_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    """Get student details along with parent information"""
    # Get student details
    student = await db.get(Student, student_id)
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")
    
    # Get parent details if parentid exists
    parent = None
    if student.parentid:
        parent = await db.get(Parent, student.parentid)
    
    # Convert student to dict - using correct column names from your database schema
    student_dict = {
        "studentid": student.studentid,
        "rollno": student.rollno,
        "name": student.name,
        "gender": student.gender,
        "class_": student.class_,  # Note: using class_ as per your schema
        "joiningyear": student.joiningyear,
        "bus": student.bus,
        "bloodgroup": student.bloodgroup,
        "dob": student.dob.isoformat() if student.dob else None,
        "parentname": getattr(student, 'parentname', None),  # Safe access
        "parentid": student.parentid,
        "address": student.address,
        "city": student.city,
        "state": student.state,
        "pincode": student.pincode,
        "quarterlytotalmarks": student.quarterlytotalmarks,
        "quarterlypercentage": student.quarterlypercentage,
        "halfyearlytotalmarks": student.halfyearlytotalmarks,
        "halfyearlypercentage": student.halfyearlypercentage,
        "annualtotalmarks": student.annualtotalmarks,
        "annualpercentage": student.annualpercentage,
    }
    
    # Convert parent to dict if exists
    parent_dict = None
    if parent:
        parent_dict = {
            "parentid": parent.parentid,
            "name": parent.name,
            "phone": parent.phone,
            "email": parent.email,
        }
    
    return {
        "student": student_dict,
        "parent": parent_dict
    }

@router.put("/{student_id}", response_model=StudentSchema)
async def update_student_details( 
    student_id: str,
    student_in: StudentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")

    student_db = await db.get(Student, student_id)
    if not student_db:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    update_data = student_in.model_dump(exclude_unset=True, by_alias=True) 
    
    original_class = student_db.class_ # Store original class before any updates
    
    # --- NEW LOGIC for Parent Linking Update ---
    if 'parentid' in update_data:
        if update_data['parentid']: # If a new parentid is provided
            parent_record = await db.get(Parent, update_data['parentid'])
            if not parent_record:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Parent with ID {update_data['parentid']} not found for update.")
            update_data['parentname'] = parent_record.name # Sync parentname
        else: # If parentid is explicitly set to null (clearing the link)
            update_data['parentname'] = None 
    # --- END NEW LOGIC for Parent Linking Update ---

    # Apply updates to student_db object
    for field, value in update_data.items():
        setattr(student_db, field, value)
    
    new_class = student_db.class_ # Get the potentially updated class

    # --- NEW LOGIC for ClassManagement Count Update on class change ---
    if original_class != new_class:
        logger.info(f"Student {student_id} class changing from {original_class} to {new_class}. Updating counts.")
        # Decrement count in old class
        if original_class: # Ensure there was an old class
            old_class_mgm = await db.get(ClassManagement, original_class)
            if old_class_mgm:
                old_class_mgm.studentcount = max(0, (old_class_mgm.studentcount or 0) - 1)
            else:
                logger.warning(f"Original class '{original_class}' not found in ClassManagement. Count not decremented.")
        
        # Increment count in new class
        if new_class: # Ensure there is a new class
            new_class_mgm = await db.get(ClassManagement, new_class)
            if new_class_mgm:
                new_class_mgm.studentcount = (new_class_mgm.studentcount or 0) + 1
            else:
                logger.warning(f"New class '{new_class}' not found in ClassManagement. Count not incremented.")
    # --- END NEW LOGIC for ClassManagement Count Update ---
    
    try:
        await db.commit()
        await db.refresh(student_db)
        # If class objects were modified, they are part of the session and will be committed.
        # No explicit refresh needed for them unless you want their updated state immediately after commit.
        return student_db
    except Exception as e:
        await db.rollback()
        logger.error(f"Error updating student {student_id}: {e}", exc_info=True)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to update student.")


@router.delete("/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_student_record( 
    student_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")

    student_db = await db.get(Student, student_id)
    if not student_db:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")

    student_class_to_update = student_db.class_ # Get class before deleting student

    await db.delete(student_db)

    # --- NEW LOGIC for ClassManagement Count Update ---
    if student_class_to_update:
        class_management_record = await db.get(ClassManagement, student_class_to_update)
        if class_management_record:
            class_management_record.studentcount = max(0, (class_management_record.studentcount or 0) - 1)
        else:
            logger.warning(f"Class '{student_class_to_update}' not found in ClassManagement. Count not updated on delete.")
    # --- END NEW LOGIC for ClassManagement Count Update ---
    
    try:
        await db.commit()
        # No content to return for 204
        return Response(status_code=status.HTTP_204_NO_CONTENT)
    except Exception as e:
        await db.rollback()
        logger.error(f"Error deleting student or updating class count: {e}", exc_info=True)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to delete student.")


@router.get("/download/csv/", response_class=Response)
async def download_students_csv(
    search: Optional[str] = Query(None),
    class_filter: Optional[str] = Query(None, alias="class_filter"), 
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user) # Assuming auth is needed
):
    # This query logic should mirror read_students for consistency
    query = select(Student)
    if class_filter and class_filter != "All Classes":
        query = query.where(Student.class_ == class_filter)
    if search:
        search_term = f"%{search.lower()}%"
        search_conditions = [
            func.lower(Student.name).like(search_term),
            func.lower(Student.class_).like(search_term),
            func.lower(Student.studentid).like(search_term),
            # --- NEW SEARCH FIELD ---
            func.lower(Student.parentid).like(search_term),
            # --- END NEW SEARCH FIELD ---
        ]
        if hasattr(Student, 'parentname') and Student.parentname.is_attribute:
             search_conditions.append(func.lower(Student.parentname).like(search_term))
        if hasattr(Student, 'address') and Student.address.is_attribute:
             search_conditions.append(func.lower(Student.address).like(search_term))
        query = query.where(or_(*search_conditions))

    query = query.order_by(Student.name.asc()) # Default sort for CSV
    
    result = await db.execute(query)
    students_data = result.scalars().all() 

    output = io.StringIO()
    writer = csv.writer(output)
    
    # Dynamically get headers from the Student model
    # Ensure Student.__table__.columns exists and is the correct way to get them for your SQLAlchemy version
    headers = [column.key for column in Student.__table__.columns] 
    writer.writerow(headers)
    
    for student_item in students_data: 
        row_data = []
        for header in headers:
            value = getattr(student_item, header, None)
            if isinstance(value, date): # Format date objects
                value = value.isoformat()
            row_data.append(value)
        writer.writerow(row_data)
      
    output.seek(0)
    
    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=students_data.csv"}
    )

# --- Other Student-Related Endpoints (should be largely unchanged) ---
@router.get("/class/{class_name}", response_model=List[StudentSchema])
async def get_students_by_class( # Get all students in a specific class
    class_name: str,
    current_user: TokenData = Depends(get_current_user), # Assuming auth needed
    db: AsyncSession = Depends(get_db)
) -> Any: # Using Any if response can vary, but List[StudentSchema] is more specific
    result = await db.execute(
        select(Student).where(Student.class_ == class_name).order_by(Student.rollno)
    )
    students_data = result.scalars().all() 
    if not students_data:
        return [] # Return empty list if no students, consistent with frontend expectations
    return students_data

@router.get("/{student_id}/performance/", response_model=Any) # Using Any as response is a custom dict
async def get_student_performance(
    student_id: str,
    current_user: TokenData = Depends(get_current_user), # Assuming auth needed
    db: AsyncSession = Depends(get_db)
) -> Any:
    student_db = await db.get(Student, student_id)
    if not student_db:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")
    
    # Exam results fetching
    exam_results_exec = await db.execute( 
        select(ExamResult).where(ExamResult.studentid == student_id)
    )
    exams = exam_results_exec.scalars().all()
    
    # Attendance stats fetching
    attendance_result_exec = await db.execute( 
        select(
            func.count(Attendance.id).label('total_days'),
            func.sum(func.cast(Attendance.morningatt == 'present', Integer)).label('morning_present'), 
            func.sum(func.cast(Attendance.noonatt == 'present', Integer)).label('noon_present')   
        ).where(Attendance.studentid == student_id)
    )
    attendance_stats = attendance_result_exec.first() # .first() is appropriate here
    
    subject_performance_data = {} 
    for exam in exams:
        if exam.subject not in subject_performance_data:
            subject_performance_data[exam.subject] = {'marks': [],'average': 0.0}
        try:
            mark_value = float(exam.marks) if exam.marks is not None else 0.0
        except (ValueError, TypeError):
            mark_value = 0.0 # Default if conversion fails
        subject_performance_data[exam.subject]['marks'].append(mark_value)
    
    for subject, data in subject_performance_data.items():
        if data['marks']: # Avoid division by zero
            data['average'] = sum(data['marks']) / len(data['marks'])
  
    attendance_percentage = 0.0
    total_days_val = attendance_stats.total_days if attendance_stats and attendance_stats.total_days is not None else 0
    morning_present_val = attendance_stats.morning_present if attendance_stats and attendance_stats.morning_present is not None else 0
    noon_present_val = attendance_stats.noon_present if attendance_stats and attendance_stats.noon_present is not None else 0

    if total_days_val > 0:
        total_sessions = total_days_val * 2 # Assuming two sessions per day
        present_sessions = morning_present_val + noon_present_val
        if total_sessions > 0: # Avoid division by zero
             attendance_percentage = (present_sessions / total_sessions) * 100
  
    # Constructing the response dictionary
    return {
        "student": {
            "studentid": student_db.studentid, "name": student_db.name,
            "class": student_db.class_, "rollno": student_db.rollno
        },
        "academic_performance": { # These come directly from Student table
            "quarterly": {"total_marks": student_db.quarterlytotalmarks, "percentage": student_db.quarterlypercentage},
            "half_yearly": {"total_marks": student_db.halfyearlytotalmarks, "percentage": student_db.halfyearlypercentage},
            "annual": {"total_marks": student_db.annualtotalmarks, "percentage": student_db.annualpercentage}
        },
        "subject_performance": subject_performance_data,
        "attendance": {
            "percentage": round(attendance_percentage, 2),
            "total_days": total_days_val,
            "morning_present": morning_present_val,
            "noon_present": noon_present_val
        }
    }

@router.get("/class/{class_name}/count/") # Get student count and gender breakdown for a class
async def get_class_student_count(
    class_name: str,
    current_user: TokenData = Depends(get_current_user), # Assuming auth needed
    db: AsyncSession = Depends(get_db)
) -> Any: # Response is a custom dict
    count_result = await db.execute(
        select(func.count(Student.studentid)).where(Student.class_ == class_name)
    )
    count = count_result.scalar_one_or_none() or 0
    
    gender_result_exec = await db.execute(
        select(Student.gender, func.count(Student.studentid))
        .where(Student.class_ == class_name).group_by(Student.gender)
    )
    # Ensure keys are strings for JSON compatibility, handle potential None gender
    gender_breakdown = {str(row[0] or "Unknown"): row[1] for row in gender_result_exec} 
    
    return {
        "class": class_name,
        "total_students": count,
        # Consolidate Male/M and Female/F if your data can have both
        "boys": gender_breakdown.get("Male", 0) + gender_breakdown.get("M", 0), 
        "girls": gender_breakdown.get("Female", 0) + gender_breakdown.get("F", 0), 
        "other": gender_breakdown.get("Other", 0) + gender_breakdown.get("Unknown",0) # Include unknown if any
    }

@router.get("/next-id/", response_model=dict) # Endpoint to get next student ID
async def get_next_student_id_endpoint( 
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user) 
):
    if current_user.role not in ["management", "director"]: 
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")
    next_id = await get_next_student_id(db)
    return {"next_student_id": next_id}
