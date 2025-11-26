from typing import Any, List, Optional
from datetime import datetime as dt, date, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query, Body, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_, text, distinct, update, delete, cast, String as SQLString
from sqlalchemy.orm import joinedload
import logging

import io
import csv
from fastapi.responses import StreamingResponse


from db.database import get_db
from models.models import Teacher, TeacherClassMapping, ExamResult, Student, Attendance as StudentAttendance, TeacherAttendance, LoginTeacher # Assuming Subject model might not exist, will use Teacher.subject
from schemas.teacher import (
    Teacher as TeacherSchema, 
    TeacherWithClasses,
    TeacherCreate as TeacherCreateSchema,
    TeacherUpdate as TeacherUpdateSchema,
    TeacherAttendanceRecord as TeacherAttendanceRecordSchema,
    TeacherAttendanceUpdate as TeacherAttendanceUpdateSchema,
    TeacherAttendanceBulkUpdate as TeacherAttendanceBulkUpdateSchema,
    TeacherPasswordReset
)
from schemas.auth import TokenData
from api.v1.endpoints.auth import get_current_user
from core.security import get_password_hash

router = APIRouter()
logger = logging.getLogger(__name__)
# logging.basicConfig(level=logging.INFO) # Configure globally or in main.py

async def get_next_teacher_id(db: AsyncSession) -> str:
    result = await db.execute(
        select(Teacher.teacherid)
        .order_by(func.length(Teacher.teacherid).desc(), Teacher.teacherid.desc())
        .limit(1)
    )
    last_id_record = result.scalar_one_or_none()
    if last_id_record:
        try:
            num_part = int(last_id_record[1:])
            next_num = num_part + 1
            return f"T{next_num:05d}"
        except ValueError:
            count_result = await db.execute(select(func.count(Teacher.teacherid)))
            current_count = count_result.scalar_one()
            return f"T{(current_count + 1):05d}"
    else:
        return "T00001"

@router.post("/", response_model=TeacherSchema, status_code=status.HTTP_201_CREATED)
async def create_teacher(
    teacher_in: TeacherCreateSchema,
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user),
):
    if current_user.role not in ["management", "director"]:
        logger.warning(f"Unauthorized attempt to create teacher by user {current_user.username} with role {current_user.role}")
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to create teachers")
    next_id = await get_next_teacher_id(db)
    existing_teacher_email = await db.execute(select(Teacher).where(Teacher.email == teacher_in.email))
    if existing_teacher_email.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")
    teacher_data = teacher_in.model_dump(exclude={"password"})
    db_teacher = Teacher(teacherid=next_id, **teacher_data)
    db.add(db_teacher)
    if teacher_in.password:
        username = f"teacher_{next_id.lower()}"
        hashed_password = get_password_hash(teacher_in.password)
        current_time = dt.utcnow()
        existing_login = await db.execute(select(LoginTeacher).where(LoginTeacher.teacherid == next_id))
        if existing_login.scalar_one_or_none():
             raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Login record already exists for teacher ID {next_id}")
        db_login_teacher = LoginTeacher(
            teacherid=next_id, username=username, password=hashed_password,
            login_time=current_time, logout_time=current_time
        )
        db.add(db_login_teacher)
    try:
        await db.commit()
        await db.refresh(db_teacher)
    except Exception as e:
        await db.rollback()
        logger.error(f"Error creating teacher or login record: {e}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Error creating teacher or login record.")
    return db_teacher


@router.put("/{teacher_id_param}/reset-password", status_code=status.HTTP_200_OK)
async def reset_teacher_password(
    teacher_id_param: str,
    payload: TeacherPasswordReset,
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user),
):
    if current_user.role not in ["management", "director"]:
        logger.warning(f"Unauthorized attempt to reset password by {current_user.username} (role: {current_user.role})")
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    teacher_result = await db.execute(select(Teacher).where(Teacher.teacherid == teacher_id_param))
    db_teacher = teacher_result.scalar_one_or_none()
    if not db_teacher:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Teacher not found")
    login_teacher_result = await db.execute(select(LoginTeacher).where(LoginTeacher.teacherid == teacher_id_param))
    db_login_teacher = login_teacher_result.scalar_one_or_none()
    hashed_password = get_password_hash(payload.new_password)
    current_time = dt.utcnow()
    if db_login_teacher:
        db_login_teacher.password = hashed_password
    else:
        username = f"teacher_{teacher_id_param.lower()}" 
        db_login_teacher = LoginTeacher(
            teacherid=teacher_id_param, username=username, password=hashed_password,
            login_time=current_time, logout_time=current_time 
        )
        db.add(db_login_teacher)
    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        logger.error(f"Error resetting teacher password for {teacher_id_param}: {e}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Error resetting teacher password.")
    return {"message": "Teacher password reset successfully"}

@router.get("/next-id/", response_model=dict)
async def get_next_teacher_id_endpoint(
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    next_id = await get_next_teacher_id(db)
    return {"next_teacher_id": next_id}

@router.get("/", response_model=List[TeacherSchema])
async def list_teachers( 
    skip: int = 0, limit: int = 100, 
    search: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user),
):
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    query = select(Teacher)
    if search:
        search_term = f"%{search.lower()}%"
        query = query.where(
            or_(
                func.lower(Teacher.name).like(search_term), func.lower(Teacher.email).like(search_term),
                func.lower(Teacher.subject).like(search_term), func.lower(Teacher.phone).like(search_term),
                func.lower(Teacher.teacherid).like(search_term)
            )
        )
    query = query.order_by(Teacher.teacherid).offset(skip).limit(limit)
    result = await db.execute(query)
    teachers = result.scalars().all()
    return teachers

@router.get("/profile", response_model=TeacherWithClasses)
async def get_teacher_profile(
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> Any:
    if current_user.role != "teacher":
        logger.warning(f"Access to /teachers/profile denied for user {current_user.username} with role '{current_user.role}'. Expected 'teacher'.")
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized. This endpoint is for teachers only.")
    result = await db.execute(select(Teacher).where(Teacher.teacherid == current_user.user_id))
    teacher = result.scalar_one_or_none()
    if not teacher:
        logger.error(f"Teacher not found in DB for teacher_id (from token user_id): {current_user.user_id}")
        raise HTTPException(status_code=404, detail="Teacher profile not found.")
    class_result = await db.execute(select(TeacherClassMapping).where(TeacherClassMapping.teacherid == current_user.user_id))
    class_mappings = class_result.scalars().all()
    subjects_set = {teacher.subject}
    for m in class_mappings:
        if '-' in m.classname:
            subjects_set.add(m.classname.split('-')[-1])
    teacher_dict = {
        "teacherid": teacher.teacherid, "name": teacher.name, "gender": teacher.gender,
        "subject": teacher.subject, "subjects": sorted(list(subjects_set)),
        "classteacherofsection": teacher.classteacherofsection, "joiningyear": teacher.joiningyear,
        "email": teacher.email, "phone": teacher.phone, "bloodgroup": teacher.bloodgroup,
        "address": teacher.address, "city": teacher.city, "state": teacher.state,
        "pincode": teacher.pincode,
        "classes": [{"classname": cm.classname, "role": cm.role} for cm in class_mappings]
    }
    return teacher_dict

@router.get("/details/{teacher_id_param}", response_model=TeacherSchema) 
async def get_teacher_details_by_id( 
    teacher_id_param: str, 
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user), 
):
    if current_user.role not in ["management", "director"]:
        if not (current_user.role == "teacher" and current_user.user_id == teacher_id_param):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to view these teacher details.")
    result = await db.execute(select(Teacher).where(Teacher.teacherid == teacher_id_param))
    teacher = result.scalar_one_or_none()
    if teacher is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Teacher not found")
    return teacher

@router.put("/{teacher_id_param}", response_model=TeacherSchema)
async def update_teacher_details( 
    teacher_id_param: str, teacher_in: TeacherUpdateSchema,
    db: AsyncSession = Depends(get_db), current_user: TokenData = Depends(get_current_user),
):
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    result = await db.execute(select(Teacher).where(Teacher.teacherid == teacher_id_param))
    db_teacher = result.scalar_one_or_none()
    if db_teacher is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Teacher not found")
    update_data = teacher_in.model_dump(exclude_unset=True)
    if "email" in update_data and update_data["email"] != db_teacher.email:
        existing_teacher_email = await db.execute(select(Teacher).where(and_(Teacher.email == update_data["email"], Teacher.teacherid != teacher_id_param)))
        if existing_teacher_email.scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered by another teacher")
    for key, value in update_data.items():
        setattr(db_teacher, key, value)
    await db.commit()
    await db.refresh(db_teacher)
    return db_teacher

@router.delete("/{teacher_id_param}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_teacher_record( 
    teacher_id_param: str, db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user),
):
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    login_teacher_to_delete = await db.execute(select(LoginTeacher).where(LoginTeacher.teacherid == teacher_id_param))
    db_login_teacher = login_teacher_to_delete.scalar_one_or_none()
    if db_login_teacher:
        await db.delete(db_login_teacher)
    result = await db.execute(select(Teacher).where(Teacher.teacherid == teacher_id_param))
    db_teacher = result.scalar_one_or_none()
    if db_teacher is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Teacher not found")
    await db.delete(db_teacher)
    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        logger.error(f"Error deleting teacher {teacher_id_param}: {e}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Error deleting teacher.")
    return None

@router.get("/download/csv/", response_model=Any) 
async def download_teachers_csv(
    search: Optional[str] = Query(None), db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user),
):
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    query = select(Teacher)
    if search:
        search_term = f"%{search.lower()}%"
        query = query.where(
             or_(
                func.lower(Teacher.name).like(search_term), func.lower(Teacher.email).like(search_term),
                func.lower(Teacher.subject).like(search_term)
            )
        )
    query = query.order_by(Teacher.teacherid)
    result = await db.execute(query)
    teachers_data = result.scalars().all()
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "teacherid", "name", "gender", "subject", "classteacherofsection", 
        "joiningyear", "email", "phone", "bloodgroup", "address", 
        "city", "state", "pincode"
    ])
    for teacher_obj in teachers_data:
        writer.writerow([
            teacher_obj.teacherid, teacher_obj.name, teacher_obj.gender, teacher_obj.subject,
            teacher_obj.classteacherofsection, teacher_obj.joiningyear, teacher_obj.email,
            teacher_obj.phone, teacher_obj.bloodgroup, teacher_obj.address, teacher_obj.city,
            teacher_obj.state, teacher_obj.pincode
        ])
    output.seek(0)
    return StreamingResponse(
        output, media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=teachers_list_{dt.now().strftime('%Y%m%d_%H%M%S')}.csv"}
    )

# New endpoint to get all unique subject names
@router.get("/subjects/all", response_model=List[str])
async def get_all_subjects_list(
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user) # Assuming only authenticated users can access
):
    # Add role check if necessary, e.g., only teachers or management
    # if current_user.role not in ["teacher", "management", "director"]:
    #     raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    # Query distinct non-null subject names from the Teacher table
    # Also consider subjects from TeacherClassMapping if they are stored like "10A-Maths"
    
    teacher_subjects_query = select(distinct(Teacher.subject)).where(Teacher.subject.isnot(None))
    teacher_subjects_result = await db.execute(teacher_subjects_query)
    all_subjects = {row[0] for row in teacher_subjects_result.all()}

    # Consider subjects from TeacherClassMapping if they are stored like "10A-Maths"
    # This part might be complex if subjects are not consistently stored.
    # For now, let's assume primary subjects from Teacher table are sufficient for "all subjects" list.
    # If you have a separate "Subjects" table, query that instead.

    # Example: If subjects can also be derived from class mappings like "ClassX-SubjectY"
    # mapping_subjects_query = select(distinct(TeacherClassMapping.classname))
    # mapping_subjects_result = await db.execute(mapping_subjects_query)
    # for row in mapping_subjects_result.all():
    #     classname = row[0]
    #     if classname and '-' in classname:
    #         try:
    #             subject_part = classname.split('-', 1)[1] # Get part after first hyphen
    #             if subject_part: # Ensure it's not empty
    #                 all_subjects.add(subject_part)
    #         except IndexError:
    #             pass # Should not happen if '-' is present

    if not all_subjects:
        # Fallback if no subjects are found, or provide a default list
        # This depends on your application's requirements
        return ["Maths", "Physics", "Chemistry", "Biology", "English", "History", "Computer Science"]

    return sorted(list(all_subjects))


@router.get("/classes")
async def get_teacher_classes(
  current_user: TokenData = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> Any:
  if current_user.role != "teacher":
      logger.warning(f"Access to /teachers/classes denied for user {current_user.username} with role '{current_user.role}'.")
      raise HTTPException(status_code=403, detail="Not authorized")
  class_result = await db.execute(
      select(TeacherClassMapping.classname, TeacherClassMapping.role).where( 
          TeacherClassMapping.teacherid == current_user.user_id
      )
  )
  class_mappings_rows = class_result.all()
  classes = [{"classname": cm.classname, "role": cm.role} for cm in class_mappings_rows]
  teacher_result = await db.execute(select(Teacher.classteacherofsection).where(Teacher.teacherid == current_user.user_id))
  class_teacher_of = teacher_result.scalar_one_or_none() 
  if class_teacher_of and not any(c["classname"] == class_teacher_of for c in classes):
      classes.append({"classname": class_teacher_of, "role": "class teacher"})
  return classes

@router.get("/student-marks")
async def get_student_marks(
  className: str, examType: str, subject: str,
  current_user: TokenData = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> Any:
  if current_user.role != "teacher":
      raise HTTPException(status_code=403, detail="Not authorized")
  teacher_result = await db.execute(select(Teacher).where(Teacher.teacherid == current_user.user_id))
  teacher = teacher_result.scalar_one_or_none()
  if not teacher:
      raise HTTPException(status_code=404, detail="Teacher not found")
  is_class_teacher_of_query_class = teacher.classteacherofsection == className
  class_mapping_result = await db.execute(
      select(TeacherClassMapping).where(and_(TeacherClassMapping.teacherid == current_user.user_id, TeacherClassMapping.classname == className))
  )
  class_mapping = class_mapping_result.scalar_one_or_none()
  teaches_this_subject_in_class = False
  if class_mapping: 
      if teacher.subject.lower() == subject.lower(): # Compare primary subject case-insensitively
          teaches_this_subject_in_class = True
      elif '-' in class_mapping.classname and class_mapping.classname.split('-')[-1].lower() == subject.lower():
          teaches_this_subject_in_class = True
  
  # If not class teacher and doesn't teach this specific subject in this class via mapping,
  # check if the teacher's primary subject matches the requested subject and they are mapped to the class (even without subject in mapping name)
  if not (is_class_teacher_of_query_class or teaches_this_subject_in_class):
      if not (class_mapping and teacher.subject.lower() == subject.lower()):
         logger.warning(f"Auth fail: Teacher {teacher.teacherid}, ClassTeacher: {is_class_teacher_of_query_class}, TeachesSubjectInClass: {teaches_this_subject_in_class}, ClassMapping: {class_mapping is not None}, TeacherPrimary: {teacher.subject}, ReqSubject: {subject}")
         raise HTTPException(status_code=403, detail="Not authorized to view marks for this class/subject combination.")

  students_result = await db.execute(select(Student).where(Student.class_ == className).order_by(Student.rollno))
  students = students_result.scalars().all()
  marks_data = []
  for student_obj in students:
      exam_result_query = await db.execute(
          select(ExamResult).where(and_(ExamResult.studentid == student_obj.studentid, ExamResult.subject.ilike(subject), ExamResult.examtype == examType))
      )
      result = exam_result_query.scalar_one_or_none()
      marks_data.append({
          "studentid": student_obj.studentid, "name": student_obj.name, "rollno": student_obj.rollno,
          "marks": result.marks if result else None, "subject": subject, "examtype": examType
      })
  return marks_data

@router.post("/update-mark")
async def update_student_mark(
  data: dict = Body(...), current_user: TokenData = Depends(get_current_user),
  db: AsyncSession = Depends(get_db)
) -> Any:
  if current_user.role != "teacher":
      raise HTTPException(status_code=403, detail="Not authorized")
  student_id = data.get("studentId")
  exam_type = data.get("examType")
  subject_name = data.get("subject")
  marks_value = data.get("marks") 
  if not all([student_id, exam_type, subject_name, marks_value is not None]): 
      raise HTTPException(status_code=400, detail="Missing required fields")
  try:
      marks_float = float(marks_value)
  except ValueError:
      raise HTTPException(status_code=400, detail="Marks must be a valid number.")
  student_result = await db.execute(select(Student).where(Student.studentid == student_id))
  student_obj = student_result.scalar_one_or_none()
  if not student_obj:
      raise HTTPException(status_code=404, detail="Student not found")
  teacher_result = await db.execute(select(Teacher).where(Teacher.teacherid == current_user.user_id))
  teacher = teacher_result.scalar_one_or_none()
  if not teacher: raise HTTPException(status_code=404, detail="Teacher not found")

  is_class_teacher_of_student_class = teacher.classteacherofsection == student_obj.class_
  class_mapping_result = await db.execute(
      select(TeacherClassMapping).where(and_(TeacherClassMapping.teacherid == current_user.user_id, TeacherClassMapping.classname == student_obj.class_))
  )
  class_mapping = class_mapping_result.scalar_one_or_none()
  teaches_this_subject_in_student_class = False
  if class_mapping:
      if teacher.subject.lower() == subject_name.lower():
          teaches_this_subject_in_student_class = True
      elif '-' in class_mapping.classname and class_mapping.classname.split('-')[-1].lower() == subject_name.lower():
          teaches_this_subject_in_student_class = True
  if not (is_class_teacher_of_student_class or teaches_this_subject_in_student_class):
      if not (class_mapping and teacher.subject.lower() == subject_name.lower()):
          raise HTTPException(status_code=403, detail="Not authorized to update marks for this student/class/subject.")

  exam_result_query = await db.execute(
      select(ExamResult).where(and_(ExamResult.studentid == student_id, ExamResult.subject.ilike(subject_name), ExamResult.examtype == exam_type))
  )
  result = exam_result_query.scalar_one_or_none()
  if result:
      result.marks = marks_float
  else:
      new_result = ExamResult(
          studentid=student_id, name=student_obj.name, class_=student_obj.class_, 
          examtype=exam_type, examdate=dt.now().date(), subject=subject_name, marks=marks_float
      )
      db.add(new_result)
  try:
    await db.commit()
  except Exception as e:
    await db.rollback()
    logger.error(f"Error updating mark for student {student_id}: {e}")
    raise HTTPException(status_code=500, detail="Could not update mark.")
  return {"success": True, "message": "Mark updated successfully"}

@router.get("/timetable")
async def get_teacher_timetable(
  current_user: TokenData = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> Any:
  if current_user.role != "teacher":
      raise HTTPException(status_code=403, detail="Not authorized")
  
  days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  try:
    current_day_idx = dt.now().weekday()
    current_day = days[current_day_idx] if current_day_idx < 6 else 'Monday'
  except IndexError:
    current_day = 'Monday'
  
  # Query the new teacher_timetable table structure
  query = text("""
    SELECT period_1, period_2, period_3, period_4, period_5, period_6,
           period_1_class, period_2_class, period_3_class, period_4_class, period_5_class, period_6_class
    FROM teacher_timetable 
    WHERE teacherid = :teacherid AND day_of_week = :day
  """)
  
  result = await db.execute(query, {"teacherid": current_user.user_id, "day": current_day})
  timetable_row = result.mappings().first()
  
  schedule_data = []
  if timetable_row:
      for period_num in range(1, 7):  # periods 1-6
          subject = timetable_row.get(f'period_{period_num}')
          class_name = timetable_row.get(f'period_{period_num}_class')
          
          if subject:
              if subject.lower() == "leisure":
                  schedule_data.append({
                      "time": f"Period {period_num}", 
                      "class": "Leisure", 
                      "isLeisure": True
                  })
              else:
                  display_text = f"{subject}"
                  if class_name:
                      display_text += f" - {class_name}"
                  
                  schedule_data.append({
                      "time": f"Period {period_num}", 
                      "class": display_text, 
                      "isLeisure": False
                  })
  
  return schedule_data

@router.get("/exam-types")
async def get_exam_types(
  current_user: TokenData = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> Any:
  result = await db.execute(select(distinct(ExamResult.examtype)).where(ExamResult.examtype.isnot(None)).order_by(ExamResult.examtype))
  exam_types = [row[0] for row in result.all()] 
  return exam_types

@router.get("/exam-results") 
async def get_teacher_exam_results(
  examType: Optional[str] = Query(None, alias="examType"), 
  current_user: TokenData = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> Any:
  logger.info(f"/teachers/exam-results called by user: {current_user.username}, role: {current_user.role}, examType: {examType}")
  if current_user.role != "teacher":
      logger.warning(f"Access to /teachers/exam-results denied for user {current_user.username} with role '{current_user.role}'.")
      raise HTTPException(status_code=403, detail="Not authorized")
  
  teacher_subject_result = await db.execute(
      select(Teacher.subject).where(Teacher.teacherid == current_user.user_id)
  )
  teacher_primary_subject = teacher_subject_result.scalar_one_or_none()
  if not teacher_primary_subject:
      logger.error(f"Teacher's primary subject not found for teacher_id: {current_user.user_id}")
      # Return empty or raise error, depends on how frontend handles it. For graph, empty is better.
      return [] # Or raise HTTPException(status_code=404, detail="Teacher's primary subject not found.")
  
  class_mappings_result = await db.execute(
      select(TeacherClassMapping.classname).where(
          TeacherClassMapping.teacherid == current_user.user_id
      )
  )
  mapped_class_names_raw = [row[0] for row in class_mappings_result.all()]
  
  associated_base_classes = set()
  for raw_cn in mapped_class_names_raw:
      associated_base_classes.add(raw_cn.split('-')[0]) 
  
  teacher_info_q = await db.execute(select(Teacher.classteacherofsection).where(Teacher.teacherid == current_user.user_id))
  class_teacher_of = teacher_info_q.scalar_one_or_none()
  if class_teacher_of:
      associated_base_classes.add(class_teacher_of.split('-')[0])

  if not associated_base_classes:
      logger.info(f"No associated classes found for teacher {current_user.user_id} for exam results.")
      return [] 

  exam_query = select(
      ExamResult.class_, 
      func.avg(ExamResult.marks).label('avg_marks')
  ).where(
      and_(
          ExamResult.class_.in_(list(associated_base_classes)), 
          ExamResult.subject.ilike(teacher_primary_subject) 
      )
  )
  
  active_exam_type = examType if examType else 'half-yearly' 
  exam_query = exam_query.where(ExamResult.examtype == active_exam_type)
  
  exam_query = exam_query.group_by(ExamResult.class_)
  
  result = await db.execute(exam_query)
  exam_data = []
  
  for row in result: 
      exam_data.append({
          "name": f"{teacher_primary_subject} ({row.class_})", 
          "value": round(row.avg_marks) if row.avg_marks is not None else 0
      })
  
  logger.info(f"Exam results for teacher {current_user.user_id}, type {active_exam_type}: {exam_data}")
  return exam_data

@router.get("/assignments") 
async def get_teacher_assignments( 
  current_user: TokenData = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> Any:
  if current_user.role != "teacher":
      raise HTTPException(status_code=403, detail="Not enough permissions")
  teacher_result = await db.execute(select(Teacher.subject).where(Teacher.teacherid == current_user.user_id))
  teacher_primary_subject = teacher_result.scalar_one_or_none()
  if not teacher_primary_subject:
      raise HTTPException(status_code=404, detail="Teacher or primary subject not found")
  class_result = await db.execute(select(TeacherClassMapping.classname).where(TeacherClassMapping.teacherid == current_user.user_id))
  class_mappings_raw = [row[0] for row in class_result.all()]
  assignments = []
  for raw_classname in class_mappings_raw:
      assigned_subject = teacher_primary_subject
      base_classname = raw_classname
      if '-' in raw_classname:
          parts = raw_classname.split('-', 1)
          base_classname = parts[0]
          assigned_subject = parts[1] 
      assignments.append({"subject": assigned_subject, "class": base_classname})
  teacher_info = await db.execute(select(Teacher.classteacherofsection).where(Teacher.teacherid == current_user.user_id))
  class_teacher_of_section = teacher_info.scalar_one_or_none()
  if class_teacher_of_section:
      base_class_teacher_section = class_teacher_of_section.split('-')[0]
      subject_for_class_teacher_role = teacher_primary_subject 
      if '-' in class_teacher_of_section:
          subject_for_class_teacher_role = class_teacher_of_section.split('-',1)[1]
      if not any(a['class'] == base_class_teacher_section and a['subject'] == subject_for_class_teacher_role for a in assignments):
          assignments.append({"subject": subject_for_class_teacher_role, "class": base_class_teacher_section})
  unique_assignments = []
  seen_assignments = set()
  for assign in assignments:
      assignment_tuple = (assign['class'], assign['subject'])
      if assignment_tuple not in seen_assignments:
          unique_assignments.append(assign)
          seen_assignments.add(assignment_tuple)
  return unique_assignments

@router.get("/attendance-stats")
async def get_teacher_attendance_stats(
  current_user: TokenData = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> Any:
  if current_user.role != "teacher":
      raise HTTPException(status_code=403, detail="Not authorized")
  now = dt.now()
  current_month = now.month 
  current_year = now.year 
  first_day_of_month = date(current_year, current_month, 1)
  if current_month == 12:
      last_day_of_month = date(current_year, 12, 31)
  else:
      last_day_of_month = date(current_year, current_month + 1, 1) - timedelta(days=1)
  effective_end_date_for_working_days = min(date.today(), last_day_of_month)
  working_days_so_far = 0
  current_date_iter = first_day_of_month
  while current_date_iter <= effective_end_date_for_working_days:
      if current_date_iter.weekday() < 6: 
          working_days_so_far += 1
      current_date_iter += timedelta(days=1)
  result = await db.execute(
      select(TeacherAttendance).where(
          and_(
              TeacherAttendance.teacherid == current_user.user_id,
              TeacherAttendance.datetime >= first_day_of_month, 
              TeacherAttendance.datetime <= effective_end_date_for_working_days  
          )
      ).order_by(TeacherAttendance.datetime) 
  )
  attendance_records_this_month = result.scalars().all()
  absent_days_list_this_month = []
  for record in attendance_records_this_month:
      if record.attendance.lower() == 'absent':
          absent_days_list_this_month.append(record.datetime.day) 
  absent_days_count_this_month = len(absent_days_list_this_month)
  monthly_attendance_percentage = round(((working_days_so_far - absent_days_count_this_month) / working_days_so_far * 100) if working_days_so_far > 0 else 0)
  all_time_result = await db.execute(select(TeacherAttendance.attendance).where(TeacherAttendance.teacherid == current_user.user_id))
  all_time_records_status = [r[0] for r in all_time_result.all()] 
  total_recorded_days_all_time = len(all_time_records_status)
  total_absent_all_time = len([status for status in all_time_records_status if status.lower() == 'absent'])
  overall_attendance_percentage = round(((total_recorded_days_all_time - total_absent_all_time) / total_recorded_days_all_time * 100) if total_recorded_days_all_time > 0 else 0)
  return {
      "workingDays": working_days_so_far, "absentDays": absent_days_list_this_month, 
      "absentDaysCount": absent_days_count_this_month, "monthlyAttendance": monthly_attendance_percentage,
      "overallAttendance": overall_attendance_percentage
  }

@router.get("/attendance-records", response_model=List[TeacherAttendanceRecordSchema])
async def get_teacher_attendance_records_all( 
  current_user: TokenData = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> Any:
  if current_user.role != "teacher":
      raise HTTPException(status_code=403, detail="Not authorized")
  teacher_info_res = await db.execute(select(Teacher.name, Teacher.subject).where(Teacher.teacherid == current_user.user_id))
  teacher_info = teacher_info_res.mappings().first() 
  if not teacher_info:
      raise HTTPException(status_code=404, detail="Teacher not found")
  result = await db.execute(select(TeacherAttendance).where(TeacherAttendance.teacherid == current_user.user_id).order_by(TeacherAttendance.datetime.desc()))
  attendance_records = result.scalars().all()
  return [
      TeacherAttendanceRecordSchema(
          id=record.id, teacherid=record.teacherid, name=teacher_info['name'], 
          subject=teacher_info['subject'], datetime=record.datetime, 
          attendance=record.attendance, created_timestamp=record.created_timestamp
      ) for record in attendance_records
  ]

@router.get("/attendance/{attendance_date_str}", response_model=List[TeacherAttendanceRecordSchema])
async def get_teachers_attendance_for_date(
    attendance_date_str: str, current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    try:
        attendance_date_obj = date.fromisoformat(attendance_date_str)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid date format. Use YYYY-MM-DD.")
    all_teachers_result = await db.execute(select(Teacher.teacherid, Teacher.name, Teacher.subject)) 
    all_teachers_info = {t.teacherid: {"name": t.name, "subject": t.subject} for t in all_teachers_result.all()}
    stmt = select(TeacherAttendance).where(TeacherAttendance.datetime == attendance_date_obj)
    existing_records_result = await db.execute(stmt)
    existing_records_map = {rec.teacherid: rec for rec in existing_records_result.scalars().all()}
    response_data: List[TeacherAttendanceRecordSchema] = []
    for teacher_id, info in all_teachers_info.items():
        record = existing_records_map.get(teacher_id)
        response_data.append(
            TeacherAttendanceRecordSchema(
                id=record.id if record else None, teacherid=teacher_id, name=info['name'],
                subject=info['subject'], datetime=attendance_date_obj, 
                attendance=record.attendance if record else "absent", 
                created_timestamp=record.created_timestamp if record else None 
            )
        )
    return sorted(response_data, key=lambda x: x.name) 

@router.post("/attendance/{attendance_date_str}", status_code=status.HTTP_200_OK)
async def record_teachers_attendance_for_date( 
    attendance_date_str: str, payload: TeacherAttendanceBulkUpdateSchema, 
    current_user: TokenData = Depends(get_current_user), db: AsyncSession = Depends(get_db),
):
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    try:
        attendance_date_obj = date.fromisoformat(attendance_date_str)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid date format. Use YYYY-MM-DD.")
    teacher_ids_in_payload = [att.teacherid for att in payload.attendances]
    teachers_info_stmt = select(Teacher.teacherid, Teacher.name, Teacher.subject).where(Teacher.teacherid.in_(teacher_ids_in_payload))
    teachers_info_result = await db.execute(teachers_info_stmt)
    teachers_info_map = {t.teacherid: {"name": t.name, "subject": t.subject} for t in teachers_info_result.all()}
    existing_records_stmt = select(TeacherAttendance).where(
        TeacherAttendance.datetime == attendance_date_obj, TeacherAttendance.teacherid.in_(teacher_ids_in_payload)
    )
    existing_records_result = await db.execute(existing_records_stmt)
    existing_records_map = {rec.teacherid: rec for rec in existing_records_result.scalars().all()}
    current_timestamp = dt.utcnow() 
    for attendance_update in payload.attendances:
        teacher_info = teachers_info_map.get(attendance_update.teacherid)
        if not teacher_info:
            logger.warning(f"Teacher with ID {attendance_update.teacherid} not found in DB during bulk attendance update. Skipping.")
            continue
        existing_record = existing_records_map.get(attendance_update.teacherid)
        if existing_record:
            existing_record.attendance = attendance_update.attendance
            existing_record.name = teacher_info['name'] 
            existing_record.subject = teacher_info['subject']
            existing_record.created_timestamp = current_timestamp 
        else:
            new_record = TeacherAttendance(
                teacherid=attendance_update.teacherid, name=teacher_info['name'], 
                subject=teacher_info['subject'], datetime=attendance_date_obj, 
                attendance=attendance_update.attendance, created_timestamp=current_timestamp,
            )
            db.add(new_record)
    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        logger.error(f"Error recording teacher attendance for date {attendance_date_str}: {e}")
        raise HTTPException(status_code=500, detail="Error recording teacher attendance.")
    return {"message": "Teacher attendance recorded successfully."}
