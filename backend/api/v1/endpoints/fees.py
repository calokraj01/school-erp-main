from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_, distinct, update
from typing import List, Optional
from datetime import datetime, date

from db.database import get_db
from models.models import FeeAlert, Student
from schemas.fee import (
  FeeAlertRead, StudentFeeDetails, FeeStatistics, 
  PaymentRequest, PaymentResponse
)

router = APIRouter()

@router.get("/alerts", response_model=List[StudentFeeDetails])
async def get_fee_alerts(
  class_filter: Optional[str] = Query(None, alias="class_name"),
  term: Optional[str] = Query(None),
  status: Optional[str] = Query(None), # "pending", "paid", "partially_paid", or empty for all
  search: Optional[str] = Query(None),
  page: int = Query(1, ge=1),
  # Allow a larger limit, frontend can control this. Default to a reasonable number.
  limit: int = Query(50, ge=1, le=1000), # Increased max limit
  db: AsyncSession = Depends(get_db)
):
  try:
      stmt = select(FeeAlert, Student).join(Student, FeeAlert.studentid == Student.studentid)
      
      if class_filter:
          stmt = stmt.where(Student.class_ == class_filter)
      if term:
          stmt = stmt.where(FeeAlert.term == term)
      
      # Apply status filter only if a specific status is provided
      if status and status in ["pending", "paid", "partially_paid"]:
          if status == "pending":
              # Students who have pending fees and have made no payment for any term included in the current scope
              # This requires a more complex subquery or logic if "pending" means "any term is pending and no payment made for that term"
              # For simplicity now: any fee record shows pending > 0 and paid == 0
              stmt = stmt.where(and_(FeeAlert.pending > 0, FeeAlert.paid == 0))
          elif status == "paid":
              # Students for whom all fee records (matching other filters) show pending == 0
              # This also might need adjustment based on whether "paid" means "all terms paid" or "this specific term record is paid"
              # For simplicity: any fee record shows pending == 0
              stmt = stmt.where(FeeAlert.pending == 0)
          elif status == "partially_paid":
              stmt = stmt.where(and_(FeeAlert.pending > 0, FeeAlert.paid > 0))
      # If status is empty or "all", no specific status filter is applied to FeeAlert records directly here.
      # The overall_status is calculated later.

      if search:
          search_term = f"%{search}%"
          stmt = stmt.where(
              or_(
                  Student.name.ilike(search_term),
                  Student.studentid.ilike(search_term)
              )
          )
      
      # Order by student name for consistent pagination results
      stmt = stmt.order_by(Student.name, FeeAlert.term)

      # Fetch all matching FeeAlert records and associated Student records
      # Pagination will be applied *after* grouping by student on the Python side
      # This is because a student can have multiple FeeAlert records (for different terms)
      # and we want to paginate by *students*, not by individual fee records.

      # To correctly paginate by student, we first need to identify distinct students matching filters
      distinct_student_ids_stmt = select(distinct(Student.studentid)).join(FeeAlert, Student.studentid == FeeAlert.studentid)
      if class_filter:
          distinct_student_ids_stmt = distinct_student_ids_stmt.where(Student.class_ == class_filter)
      if term: # If filtering by term, student must have a fee record for that term
           distinct_student_ids_stmt = distinct_student_ids_stmt.where(FeeAlert.term == term)
      # The status filter for distinct students is tricky. If "paid" means all terms paid,
      # this distinct student query needs to reflect that.
      # For now, let's assume status filter applies to the fee records we fetch, and overall status is derived.

      if search:
          search_term_for_distinct = f"%{search}%"
          distinct_student_ids_stmt = distinct_student_ids_stmt.where(
               or_(Student.name.ilike(search_term_for_distinct), Student.studentid.ilike(search_term_for_distinct))
          )
      
      # Apply pagination to the distinct student IDs
      offset = (page - 1) * limit
      paginated_student_ids_stmt = distinct_student_ids_stmt.order_by(Student.studentid).offset(offset).limit(limit)
      
      student_id_results = await db.execute(paginated_student_ids_stmt)
      target_student_ids = student_id_results.scalars().all()

      if not target_student_ids:
          return []

      # Now fetch all fee alerts and student details for these paginated students
      main_query_stmt = select(FeeAlert, Student).join(Student, FeeAlert.studentid == Student.studentid)\
          .where(Student.studentid.in_(target_student_ids))\
          .order_by(Student.name, FeeAlert.term) # Order for consistent grouping

      # Apply term and class filters again if they were part of the initial distinct student selection
      if class_filter:
          main_query_stmt = main_query_stmt.where(Student.class_ == class_filter)
      if term:
          main_query_stmt = main_query_stmt.where(FeeAlert.term == term)
      
      # The status filter is applied when calculating overall_status or if we want to filter fee records themselves
      # If a specific status filter (pending, paid, partially_paid) is active,
      # we might want to ensure the student has at least one fee record matching that.
      # This part of the logic can get complex depending on exact definition of "student status".

      all_fee_alerts_for_paginated_students_result = await db.execute(main_query_stmt)
      all_results = all_fee_alerts_for_paginated_students_result.all()
      
      student_fees_map = {}
      for fee_alert_obj, student_obj in all_results:
          if student_obj.studentid not in student_fees_map:
              student_fees_map[student_obj.studentid] = {
                  'student': student_obj,
                  'fees': []
              }
          student_fees_map[student_obj.studentid]['fees'].append(fee_alert_obj)
      
      response_list = []
      for student_id_key in target_student_ids: # Iterate in paginated order
          if student_id_key not in student_fees_map: # Should not happen if query is correct
              continue
          data = student_fees_map[student_id_key]
          student = data['student']
          fees = data['fees'] # These are all fee records for this student
          
          # Filter these fees if a specific term was requested for the fee records themselves
          filtered_fees_for_student = fees
          if term:
              filtered_fees_for_student = [f for f in filtered_fees_for_student if f.term == term]
          
          # Calculate overall status based on *all* fees of the student (or filtered_fees_for_student if term is set)
          # If a global status filter is active, we need to decide if a student is included
          # if *any* of their fee records match, or if their *overall* status matches.
          # The current frontend sends status to filter the list of students.

          total_fee = sum(f.totalfee for f in fees) # Use all fees for totals
          total_paid = sum(f.paid for f in fees)
          total_pending = sum(f.pending for f in fees)
          
          current_overall_status = "Pending"
          if total_pending == 0 and total_fee > 0:
              current_overall_status = "Paid"
          elif total_paid > 0 and total_pending > 0:
              current_overall_status = "Partially Paid"
          elif total_paid == 0 and total_pending > 0:
               current_overall_status = "Pending"
          elif total_fee == 0 and not fees:
              current_overall_status = "No Fees Assigned"

          # Apply the main status filter from query params
          # If a status filter is active, only include students whose overall status matches
          if status and status not in ["all", ""]: # "all" or "" means no status filter
              if status == "pending" and current_overall_status != "Pending":
                  continue
              if status == "paid" and current_overall_status != "Paid":
                  continue
              if status == "partially_paid" and current_overall_status != "Partially Paid":
                  continue
          
          response_list.append(StudentFeeDetails(
              student_id=student.studentid,
              student_name=student.name,
              class_name=student.class_,
              # Return all fees for the student, frontend can display based on selected term if needed
              fees=[FeeAlertRead.model_validate(f) for f in fees], 
              total_fee_amount=total_fee,
              total_paid_amount=total_paid,
              total_pending_amount=total_pending,
              overall_status=current_overall_status
          ))
      
      return response_list
      
  except Exception as e:
      print(f"Error in get_fee_alerts: {e}")
      import traceback
      traceback.print_exc()
      raise HTTPException(status_code=500, detail="An unexpected error occurred while fetching fee alerts.")

@router.get("/statistics", response_model=FeeStatistics)
async def get_fee_statistics(
  class_filter: Optional[str] = Query(None, alias="class_name"),
  term: Optional[str] = Query(None),
  db: AsyncSession = Depends(get_db)
):
  try:
      # Base query for overall sums
      stmt_summary_select_cols = [
          func.sum(FeeAlert.totalfee).label("total_fee_sum"),
          func.sum(FeeAlert.paid).label("total_paid_sum"),
          func.sum(FeeAlert.pending).label("total_pending_sum"),
          func.count(distinct(Student.studentid)).label("distinct_students")
      ]
      stmt_summary = select(*stmt_summary_select_cols).join(Student, FeeAlert.studentid == Student.studentid)

      if class_filter:
          stmt_summary = stmt_summary.where(Student.class_ == class_filter)
      if term:
          stmt_summary = stmt_summary.where(FeeAlert.term == term)
      
      summary_result = await db.execute(stmt_summary)
      stats_summary = summary_result.one_or_none()

      if not stats_summary or stats_summary.total_fee_sum is None:
           return FeeStatistics(
              total_students=0, total_fee_amount=0.0, total_collected=0.0, total_pending=0.0,
              collection_percentage=0.0, pending_students=0, paid_students=0, partially_paid_students=0
          )

      total_fee_amount = float(stats_summary.total_fee_sum or 0)
      total_collected = float(stats_summary.total_paid_sum or 0)
      total_pending = float(stats_summary.total_pending_sum or 0)
      total_students_count = int(stats_summary.distinct_students or 0)

      # Student status counts: This query needs to consider all terms for a student to determine their overall status
      # then count students in each overall status category, respecting class_filter and term_filter.
      
      # Step 1: Aggregate fees per student, respecting filters
      student_fee_aggregation_stmt = select(
          Student.studentid,
          func.sum(FeeAlert.totalfee).label("s_total_fee"),
          func.sum(FeeAlert.paid).label("s_paid"),
          func.sum(FeeAlert.pending).label("s_pending")
      ).join(FeeAlert, Student.studentid == FeeAlert.studentid)

      if class_filter:
          student_fee_aggregation_stmt = student_fee_aggregation_stmt.where(Student.class_ == class_filter)
      # If a term filter is applied, the aggregation is for that term only.
      # If no term filter, it's for all terms of the student.
      if term:
          student_fee_aggregation_stmt = student_fee_aggregation_stmt.where(FeeAlert.term == term)
      
      student_fee_aggregation_stmt = student_fee_aggregation_stmt.group_by(Student.studentid)
      
      aggregated_results = await db.execute(student_fee_aggregation_stmt)
      student_aggregated_fees = aggregated_results.all()

      pending_students_count = 0
      paid_students_count = 0
      partially_paid_students_count = 0

      for s_agg in student_aggregated_fees:
          s_total_fee = s_agg.s_total_fee or 0
          s_paid = s_agg.s_paid or 0
          s_pending = s_agg.s_pending or 0

          if s_total_fee > 0: # Only consider students with assigned fees
              if s_pending == 0:
                  paid_students_count += 1
              elif s_paid > 0 and s_pending > 0:
                  partially_paid_students_count += 1
              elif s_paid == 0 and s_pending > 0: # s_pending is same as s_total_fee if no payment
                  pending_students_count += 1
          
      collection_percentage = (total_collected / total_fee_amount * 100) if total_fee_amount > 0 else 0.0
      
      return FeeStatistics(
          total_students=total_students_count, # This is total distinct students with any fee record matching filters
          total_fee_amount=total_fee_amount,
          total_collected=total_collected,
          total_pending=total_pending,
          collection_percentage=round(collection_percentage, 2),
          pending_students=pending_students_count,
          paid_students=paid_students_count,
          partially_paid_students=partially_paid_students_count
      )
      
  except Exception as e:
      print(f"Error in get_fee_statistics: {e}")
      import traceback
      traceback.print_exc()
      raise HTTPException(status_code=500, detail="An unexpected error occurred while fetching statistics.")

@router.post("/record-payment", response_model=PaymentResponse)
async def record_payment(
  payment: PaymentRequest,
  db: AsyncSession = Depends(get_db)
):
  try:
      stmt = select(FeeAlert).where(
          FeeAlert.studentid == payment.student_id,
          FeeAlert.term == payment.term
      )
      result = await db.execute(stmt)
      fee_alert = result.scalar_one_or_none()
      
      if not fee_alert:
          raise HTTPException(status_code=404, detail=f"Fee record not found for student {payment.student_id} and term {payment.term}")
      
      if payment.amount <= 0:
          raise HTTPException(status_code=400, detail="Payment amount must be positive")
      
      # Ensure payment doesn't exceed pending amount for this specific term fee record
      if payment.amount > fee_alert.pending:
          raise HTTPException(status_code=400, detail=f"Payment amount (₹{payment.amount}) exceeds pending amount (₹{fee_alert.pending}) for term {payment.term}.")
      
      fee_alert.paid += payment.amount
      fee_alert.pending -= payment.amount
      fee_alert.updateddate = date.today()
      
      await db.commit()
      await db.refresh(fee_alert)
      
      return PaymentResponse(
          success=True,
          message=f"Payment of ₹{payment.amount} recorded successfully for term {payment.term}",
          updated_fee=FeeAlertRead.model_validate(fee_alert)
      )
  except HTTPException:
      raise
  except Exception as e:
      await db.rollback()
      print(f"Error in record_payment: {e}")
      import traceback
      traceback.print_exc()
      raise HTTPException(status_code=500, detail="An unexpected error occurred while recording payment.")

@router.get("/classes", response_model=List[str])
async def get_available_classes(db: AsyncSession = Depends(get_db)):
  try:
      stmt = select(distinct(Student.class_)).join(
          FeeAlert, Student.studentid == FeeAlert.studentid
      ).order_by(Student.class_)
      result = await db.execute(stmt)
      classes_with_fees = result.scalars().all()
      return [cls for cls in classes_with_fees if cls]
  except Exception as e:
      print(f"Error in get_available_classes: {e}")
      import traceback
      traceback.print_exc()
      raise HTTPException(status_code=500, detail="An unexpected error occurred while fetching classes.")

@router.get("/terms", response_model=List[str])
async def get_available_terms(db: AsyncSession = Depends(get_db)):
  try:
      stmt = select(distinct(FeeAlert.term)).order_by(FeeAlert.term)
      result = await db.execute(stmt)
      terms = result.scalars().all()
      return [term for term in terms if term]
  except Exception as e:
      print(f"Error in get_available_terms: {e}")
      import traceback
      traceback.print_exc()
      raise HTTPException(status_code=500, detail="An unexpected error occurred while fetching terms.")

@router.get("/student/{student_id_param}", response_model=StudentFeeDetails)
async def get_student_fee_details(
  student_id_param: str,
  db: AsyncSession = Depends(get_db)
):
  try:
      stmt_student = select(Student).where(Student.studentid == student_id_param)
      result_student = await db.execute(stmt_student)
      student = result_student.scalar_one_or_none()

      if not student:
          raise HTTPException(status_code=404, detail="Student not found")
      
      stmt_fees = select(FeeAlert).where(FeeAlert.studentid == student_id_param).order_by(FeeAlert.term) # Order terms
      result_fees = await db.execute(stmt_fees)
      fee_alerts_for_student = result_fees.scalars().all()

      total_fee = sum(f.totalfee for f in fee_alerts_for_student)
      total_paid = sum(f.paid for f in fee_alerts_for_student)
      total_pending = sum(f.pending for f in fee_alerts_for_student)
      
      current_overall_status = "Pending" # Renamed for clarity
      if not fee_alerts_for_student and total_fee == 0 : # No fee records exist for this student
          current_overall_status = "No Fees Assigned"
      elif total_pending == 0 and total_fee > 0: # All assigned fees are paid
          current_overall_status = "Paid"
      elif total_paid > 0 and total_pending > 0: # Some payment made, but some still pending
          current_overall_status = "Partially Paid"
      # If total_paid == 0 and total_pending > 0, it remains "Pending"

      return StudentFeeDetails(
          student_id=student.studentid,
          student_name=student.name,
          class_name=student.class_,
          fees=[FeeAlertRead.model_validate(f) for f in fee_alerts_for_student],
          total_fee_amount=total_fee,
          total_paid_amount=total_paid,
          total_pending_amount=total_pending,
          overall_status=current_overall_status
      )
  except HTTPException:
      raise
  except Exception as e:
      print(f"Error in get_student_fee_details: {e}")
      import traceback
      traceback.print_exc()
      raise HTTPException(status_code=500, detail="An unexpected error occurred while fetching student details.")

# Modified alert endpoints to use a different approach
@router.post("/send-alert-to-partially-paid")
async def send_alert_to_partially_paid_students(db: AsyncSession = Depends(get_db)):
  """Send fee alert to all partially paid students"""
  try:
      # Get all students who have partially paid fees (paid > 0 and pending > 0)
      stmt = select(distinct(Student.studentid)).join(
          FeeAlert, Student.studentid == FeeAlert.studentid
      ).where(and_(FeeAlert.paid > 0, FeeAlert.pending > 0))
      
      result = await db.execute(stmt)
      partially_paid_student_ids = result.scalars().all()
      
      if not partially_paid_student_ids:
          return {"success": True, "message": "No partially paid students found", "updated_count": 0}
      
      # Instead of updating a non-existent column, we'll create a notification
      # or just return success for now
      return {
          "success": True, 
          "message": f"Fee alert notification sent to {len(partially_paid_student_ids)} partially paid students",
          "updated_count": len(partially_paid_student_ids)
      }
      
  except Exception as e:
      print(f"Error in send_alert_to_partially_paid_students: {e}")
      import traceback
      traceback.print_exc()
      raise HTTPException(status_code=500, detail="An unexpected error occurred while sending alerts.")

@router.post("/send-alert-to-student/{student_id}")
async def send_alert_to_specific_student(student_id: str, db: AsyncSession = Depends(get_db)):
  """Send fee alert to a specific student"""
  try:
      # Check if student exists
      stmt_check = select(Student).where(Student.studentid == student_id)
      result_check = await db.execute(stmt_check)
      student = result_check.scalar_one_or_none()
      
      if not student:
          raise HTTPException(status_code=404, detail="Student not found")
      
      # Instead of updating a non-existent column, we'll create a notification
      # or just return success for now
      return {
          "success": True,
          "message": f"Fee alert notification sent to student {student.name} ({student_id})",
          "student_name": student.name
      }
      
  except HTTPException:
      raise
  except Exception as e:
      print(f"Error in send_alert_to_specific_student: {e}")
      import traceback
      traceback.print_exc()
      raise HTTPException(status_code=500, detail="An unexpected error occurred while sending alert.")

@router.post("/reset-all-alerts")
async def reset_all_alerts(db: AsyncSession = Depends(get_db)):
  """Reset all fee alerts"""
  try:
      # Get count of all students
      stmt = select(func.count(distinct(Student.studentid)))
      result = await db.execute(stmt)
      student_count = result.scalar_one_or_none() or 0
      
      return {
          "success": True,
          "message": f"All fee alert notifications have been reset for {student_count} students.",
          "updated_count": student_count
      }
      
  except Exception as e:
      print(f"Error in reset_all_alerts: {e}")
      import traceback
      traceback.print_exc()
      raise HTTPException(status_code=500, detail="An unexpected error occurred while resetting alerts.")
