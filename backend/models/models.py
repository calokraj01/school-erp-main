from sqlalchemy import Column, String, Integer, Boolean, Date, DateTime, ForeignKey, Float, Text, Time, ARRAY, UniqueConstraint, Numeric
from sqlalchemy.orm import relationship
from db.database import Base
from datetime import datetime as dt_datetime, date as py_date
from sqlalchemy.sql import func

# New Management Table
class Management(Base):
  __tablename__ = "management"
  managementid = Column(String, primary_key=True, index=True)
  name = Column(String, nullable=False)
  email = Column(String, unique=True, nullable=False)
  phoneno = Column(String, nullable=True)

  login_info = relationship("LoginManagement", back_populates="management_user_details", uselist=False)

class Student(Base):
  __tablename__ = "students"
  studentid = Column(String, primary_key=True, index=True)
  rollno = Column(Integer)
  name = Column(String, nullable=False)
  gender = Column(String)
  class_ = Column("class", String)
  joiningyear = Column(Integer)
  bus = Column(Boolean, default=False)
  bloodgroup = Column(String, nullable=True)
  dob = Column(Date, nullable=True)
  address = Column(Text, nullable=True)
  city = Column(String, nullable=True)
  state = Column(String, nullable=True)
  pincode = Column(String, nullable=True)
  quarterlytotalmarks = Column(Float, default=0.0, nullable=True)
  quarterlypercentage = Column(Float, default=0.0, nullable=True)
  halfyearlytotalmarks = Column(Float, default=0.0, nullable=True)
  halfyearlypercentage = Column(Float, default=0.0, nullable=True)
  annualtotalmarks = Column(Float, default=0.0, nullable=True)
  annualpercentage = Column(Float, default=0.0, nullable=True)
  parentid = Column(String, ForeignKey("parents.parentid"), nullable=True)
  parentname = Column(String, nullable=True) 
  feealert = Column(String, nullable=True)  # TEXT field with "true"/"false" values
  parent = relationship("Parent", back_populates="students")
  attendance_records = relationship("Attendance", back_populates="student", cascade="all, delete-orphan")
  exam_results = relationship("ExamResult", back_populates="student", cascade="all, delete-orphan")
  fee_alerts = relationship("FeeAlert", back_populates="student", cascade="all, delete-orphan")

class Parent(Base):
  __tablename__ = "parents"
  parentid = Column(String, primary_key=True, index=True)
  name = Column(String, nullable=False)
  phone = Column(String)
  email = Column(String, unique=True)
  students = relationship("Student", back_populates="parent")
  login = relationship("LoginParent", back_populates="parent", uselist=False)

class Teacher(Base):
  __tablename__ = "teachers"
  teacherid = Column(String, primary_key=True, index=True)
  name = Column(String, nullable=False)
  gender = Column(String)
  subject = Column(String)
  classteacherofsection = Column(String, nullable=True)
  joiningyear = Column(Integer)
  email = Column(String, unique=True)
  phone = Column(String)
  bloodgroup = Column(String)
  address = Column(Text)
  city = Column(String)
  state = Column(String)
  pincode = Column(String)
  class_mappings = relationship("TeacherClassMapping", back_populates="teacher")
  login = relationship("LoginTeacher", back_populates="teacher", uselist=False)
  timetables = relationship("TeacherTimetable", back_populates="teacher")
  attendance_records = relationship("TeacherAttendance", back_populates="teacher", cascade="all, delete-orphan")
  assigned_periods = relationship("ClassPeriod", back_populates="teacher")
  leave_records = relationship("TeacherLeaveManagement", back_populates="teacher")

class TeacherClassMapping(Base):
  __tablename__ = "teacherclassmapping"
  teacherid = Column(String, ForeignKey("teachers.teacherid"), primary_key=True)
  classname = Column(String, ForeignKey("class_management.class"), primary_key=True)
  role = Column(String)
  teacher = relationship("Teacher", back_populates="class_mappings")
  class_managed = relationship("ClassManagement", foreign_keys=[classname], primaryjoin="TeacherClassMapping.classname == ClassManagement.class_")

class TeacherTimetable(Base):
  __tablename__ = "teacher_timetable"

  id = Column(Integer, primary_key=True, index=True, autoincrement=True)
  teacherid = Column(String, ForeignKey("teachers.teacherid"))
  day_of_week = Column(String)

  period_1 = Column(String, nullable=True)
  period_1_class = Column(String, nullable=True)

  period_2 = Column(String, nullable=True)
  period_2_class = Column(String, nullable=True)

  period_3 = Column(String, nullable=True)
  period_3_class = Column(String, nullable=True)

  period_4 = Column(String, nullable=True)
  period_4_class = Column(String, nullable=True)

  period_5 = Column(String, nullable=True)
  period_5_class = Column(String, nullable=True)

  period_6 = Column(String, nullable=True)
  period_6_class = Column(String, nullable=True)
  created_date = Column(DateTime, default=dt_datetime.utcnow)
  teacher = relationship("Teacher", back_populates="timetables")

class TeacherAttendance(Base):
  __tablename__ = "teacher_attendance"
  id = Column(Integer, primary_key=True, index=True, autoincrement=True)
  datetime = Column(Date, nullable=False)
  teacherid = Column(String, ForeignKey("teachers.teacherid"), nullable=False)
  name = Column(String, nullable=False)
  subject = Column(String)
  attendance = Column(String, nullable=False)
  created_timestamp = Column(DateTime, default=dt_datetime.utcnow, nullable=False)
  teacher = relationship("Teacher", back_populates="attendance_records")

class ClassManagement(Base):
  __tablename__ = "class_management"
  class_ = Column("class", String, primary_key=True, index=True)
  studentcount = Column(Integer)
  periods = relationship("ClassPeriod", back_populates="class_details", cascade="all, delete-orphan")

class ClassPeriod(Base):
  __tablename__ = "class_periods"

  id = Column(Integer, primary_key=True, index=True, autoincrement=True)
  class_name = Column(String, ForeignKey("class_management.class"), nullable=False, index=True)
  day_of_week = Column(String, nullable=False)
  period_number = Column(Integer, nullable=False)
  start_time = Column(Time, nullable=True)
  end_time = Column(Time, nullable=True)
  subject_name = Column(String, nullable=True)
  teacher_id = Column(String, ForeignKey("teachers.teacherid"), nullable=True)

  class_details = relationship("ClassManagement", back_populates="periods")
  teacher = relationship("Teacher", back_populates="assigned_periods")

  __table_args__ = (UniqueConstraint('class_name', 'day_of_week', 'period_number', name='_class_day_period_uc'),)

class Attendance(Base):
  __tablename__ = "attendance"
  id = Column(Integer, primary_key=True, index=True, autoincrement=True)
  datetime = Column(DateTime, default=dt_datetime.utcnow)
  class_ = Column("class", String)
  studentid = Column(String, ForeignKey("students.studentid"))
  rollno = Column(Integer)
  name = Column(String)
  morningatt = Column(String)
  noonatt = Column(String)
  student = relationship("Student", back_populates="attendance_records")

class ExamResult(Base):
  __tablename__ = "examresults"
  id = Column(Integer, primary_key=True, index=True, autoincrement=True)
  studentid = Column(String, ForeignKey("students.studentid"))
  name = Column(String)
  class_ = Column("class", String)
  examtype = Column(String)
  examdate = Column(Date)
  subject = Column(String)
  marks = Column(Float)
  student = relationship("Student", back_populates="exam_results")

class FeeAlert(Base):
  __tablename__ = "feealert"
  id = Column(Integer, primary_key=True, index=True, autoincrement=True)
  studentid = Column(String, ForeignKey("students.studentid"))
  term = Column(String)
  totalfee = Column(Float)
  paid = Column(Float)
  pending = Column(Float)
  updateddate = Column(Date)
  student = relationship("Student", back_populates="fee_alerts")

class Notification(Base):
  __tablename__ = "notifications"
  notificationid = Column(Integer, primary_key=True, index=True, autoincrement=True)
  type = Column(String)
  title = Column(String)
  createddate = Column(Date)
  enddate = Column(Date)
  description = Column(Text)
  bannertype = Column(String)
  to = Column(String, default='all', nullable=False)
  senddate = Column(Date, default=dt_datetime.utcnow, nullable=False)

class LoginParent(Base):
  __tablename__ = "login_parents"
  parentid = Column(String, ForeignKey("parents.parentid"), primary_key=True)
  username = Column(String, unique=True, nullable=False)
  password = Column(String, nullable=False)
  login_time = Column(DateTime, nullable=True)
  logout_time = Column(DateTime, nullable=True)
  parent = relationship("Parent", back_populates="login")

class LoginTeacher(Base):
  __tablename__ = "login_teachers"
  teacherid = Column(String, ForeignKey("teachers.teacherid"), primary_key=True)
  username = Column(String, unique=True, nullable=False)
  password = Column(String, nullable=False)
  login_time = Column(DateTime, nullable=True)
  logout_time = Column(DateTime, nullable=True)
  teacher = relationship("Teacher", back_populates="login")

class LoginManagement(Base):
  __tablename__ = "login_management"
  managementid = Column(String, ForeignKey("management.managementid"), primary_key=True)
  username = Column(String, unique=True, nullable=False)
  password = Column(String, nullable=False)
  login_time = Column(DateTime, nullable=True)
  logout_time = Column(DateTime, nullable=True)

  management_user_details = relationship("Management", back_populates="login_info")

class LoginDirector(Base):
  __tablename__ = "login_director"
  directorid = Column(String, primary_key=True)
  username = Column(String, unique=True, nullable=False)
  password = Column(String, nullable=False)
  login_time = Column(DateTime, nullable=True)
  logout_time = Column(DateTime, nullable=True)

class Event(Base):
  __tablename__ = "events"

  id = Column(Integer, primary_key=True, index=True, autoincrement=True)
  eventdate = Column(Date, nullable=False, index=True)
  time = Column(Time, nullable=True)
  eventtitle = Column(String(200), nullable=False)
  description = Column(Text, nullable=True)
  
  createddate = Column(Date, default=py_date.today)
  created_timestamp = Column(DateTime(timezone=True), server_default=func.now())

  def __repr__(self):
      return f"<Event(id={self.id}, title='{self.eventtitle}', date='{self.eventdate}')>"

class TeacherLeaveManagement(Base):
  __tablename__ = "teacherleavemanagement"

  id = Column(Integer, primary_key=True, index=True, autoincrement=True)
  teacherid = Column(String, ForeignKey("teachers.teacherid"), nullable=False)
  numberofdays = Column(Integer, nullable=False)
  detaileddescription = Column(Text, nullable=False)
  fromdate = Column(Date, nullable=False)
  todate = Column(Date, nullable=False)
  applieddate = Column(Date, default=py_date.today, nullable=False)
  status = Column(String(50), default="applied", nullable=False)
  response = Column(Text, nullable=True)
  created_timestamp = Column(DateTime(timezone=True), server_default=func.now())

  teacher = relationship("Teacher")

# Updated Expenditure Model with createdby field
class Expenditure(Base):
  __tablename__ = "expenditures"

  id = Column(Integer, primary_key=True, index=True, autoincrement=True)
  reason = Column(Text, nullable=False)
  amount = Column(Numeric(10, 2), nullable=False)
  date = Column(Date, nullable=False)
  createdby = Column(Text, nullable=True)  # NEW FIELD: Format "M00001Alex Rot"
  created_timestamp = Column(DateTime(timezone=True), server_default=func.now())
