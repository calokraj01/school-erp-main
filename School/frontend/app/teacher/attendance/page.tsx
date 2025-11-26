"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { format } from "date-fns"
import { CalendarIcon } from "lucide-react"
import { toast } from "sonner"
import AttendanceService from "@/lib/api/attendance-service"
import TeacherService from "@/lib/api/teacher-service"
import StudentService from "@/lib/api/student-service"
import AuthService from "@/lib/api/auth-service"

interface Student {
  studentid: string
  rollno: number
  name: string
  morningPresent: boolean
  noonPresent: boolean
}

export default function AttendancePage() {
  const [selectedClass, setSelectedClass] = useState("")
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [studentData, setStudentData] = useState<Student[]>([])
  const [teacherClasses, setTeacherClasses] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [isLoadingClasses, setIsLoadingClasses] = useState(true)

  // Fetch teacher's assigned classes on component mount
  useEffect(() => {
    const fetchTeacherClasses = async () => {
      setIsLoadingClasses(true)
      try {
        const user = AuthService.getCurrentUser()
        if (!user) {
          toast.error("You must be logged in to view this page")
          return
        }

        const response = await TeacherService.getTeacherClasses()
        const classes = response.map((c) => c.classname)
        setTeacherClasses(classes)

        // Set the first class as default
        if (classes.length > 0) {
          setSelectedClass(classes[0])
        } else {
          toast.warning("You don't have any classes assigned to you")
        }
      } catch (error) {
        console.error("Error fetching teacher classes:", error)
        toast.error("Failed to load your assigned classes")
        // Provide some default classes for testing
        const defaultClasses = ["9A", "9B", "10A", "10B"]
        setTeacherClasses(defaultClasses)
        setSelectedClass(defaultClasses[0])
      } finally {
        setIsLoadingClasses(false)
      }
    }

    fetchTeacherClasses()
  }, [])

  // Fetch students and attendance when class or date changes
  useEffect(() => {
    if (selectedClass && selectedDate) {
      fetchStudentsAndAttendance()
    }
  }, [selectedClass, selectedDate])

  const fetchStudentsAndAttendance = async () => {
    if (!selectedClass) return

    setIsLoading(true)
    try {
      // Fetch students for the selected class
      const students = await StudentService.getStudentsByClass(selectedClass)

      // Fetch attendance for the selected date
      const dateStr = format(selectedDate, "yyyy-MM-dd")
      const attendanceRecords = await AttendanceService.getAttendance(selectedClass, dateStr)

      // Map students with their attendance status
      const studentsWithAttendance = students.map((student) => {
        const attendanceRecord = attendanceRecords.find((record) => record.studentid === student.studentid)

        return {
          studentid: student.studentid,
          rollno: student.rollno,
          name: student.name,
          morningPresent: attendanceRecord ? attendanceRecord.morningatt === "present" : true,
          noonPresent: attendanceRecord ? attendanceRecord.noonatt === "present" : true,
        }
      })

      setStudentData(studentsWithAttendance)
    } catch (error) {
      console.error("Error fetching data:", error)
      toast.error("Failed to load student data")

      // Provide some mock data for testing
      const mockStudents = Array.from({ length: 19 }, (_, i) => ({
        studentid: `S${i + 1}`,
        rollno: i + 1,
        name: `Student ${i + 1}`,
        morningPresent: Math.random() > 0.2,
        noonPresent: Math.random() > 0.2,
      }))
      setStudentData(mockStudents)
    } finally {
      setIsLoading(false)
    }
  }

  // Handle attendance change
  const handleAttendanceChange = (studentIndex: number, session: "morning" | "noon", checked: boolean) => {
    if (!isEditing) {
      toast.error("Please click Edit to modify attendance")
      return
    }

    setStudentData((prev) =>
      prev.map((student, index) => {
        if (index === studentIndex) {
          return {
            ...student,
            [session === "morning" ? "morningPresent" : "noonPresent"]: checked,
          }
        }
        return student
      }),
    )
  }

  // Handle save attendance
  const handleSaveAttendance = async () => {
    if (!selectedClass) {
      toast.error("Please select a class")
      return
    }

    setIsSaving(true)
    try {
      const dateStr = format(selectedDate, "yyyy-MM-dd")

      // Prepare attendance records
      const attendanceRecords = studentData.map((student) => ({
        studentid: student.studentid,
        rollno: student.rollno,
        name: student.name,
        morningatt: student.morningPresent ? "present" : "absent",
        noonatt: student.noonPresent ? "present" : "absent",
      }))

      await AttendanceService.createBulkAttendance({
        class_: selectedClass,
        date: dateStr,
        attendance_records: attendanceRecords,
      })

      toast.success("Attendance saved successfully")
      setIsEditing(false)
    } catch (error) {
      console.error("Error saving attendance:", error)
      toast.error("Failed to save attendance")
    } finally {
      setIsSaving(false)
    }
  }

  // Count statistics
  const totalStudents = studentData.length
  const presentStudents = studentData.filter((s) => s.morningPresent && s.noonPresent).length
  const absentStudentsCount = totalStudents - presentStudents

  // Get absent students
  const absentStudents = studentData.filter((student) => !student.morningPresent || !student.noonPresent)

  return (
    <div className="w-full space-y-4">
      {/* Top section - Dropdown selectors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-[600px]">
        <div className="w-full">
          <div className="relative">
            <Select value={selectedClass} onValueChange={setSelectedClass} disabled={isLoadingClasses}>
              <SelectTrigger className="w-full bg-[#1a1a1a] border border-[#333] rounded-md text-white h-10 [&>svg]:hidden">
                <div className="flex items-center w-full pr-8">
                  <span className="flex-1 text-center">
                    {isLoadingClasses ? "Loading classes..." : selectedClass || "Select Class"}
                  </span>
                </div>
              </SelectTrigger>
              <div className="absolute inset-y-0 right-0 flex items-center bg-[#c33a62] px-2 rounded-r-md pointer-events-none">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4 text-white"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </div>
              <SelectContent>
                {teacherClasses.length > 0 ? (
                  teacherClasses.map((cls) => (
                    <SelectItem key={cls} value={cls}>
                      {cls}
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem value="no-classes" disabled>
                    No classes assigned
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="w-full">
          <div className="relative">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full bg-[#1a1a1a] border border-[#333] rounded-md text-white h-10 justify-start text-left font-normal hover:bg-[#1a1a1a] hover:text-white"
                >
                  <div className="flex items-center w-full pr-8">
                    <span className="flex-1 text-center">{format(selectedDate, "dd MMM yyyy")}</span>
                  </div>
                </Button>
              </PopoverTrigger>
              <div className="absolute inset-y-0 right-0 flex items-center bg-[#c33a62] px-2 rounded-r-md pointer-events-none">
                <CalendarIcon className="h-4 w-4 text-white" />
              </div>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => date && setSelectedDate(date)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </div>

      {/* Main section - Attendance Table and Absentees List side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-[calc(100vh-220px)]">
        {/* Attendance Table */}
        <div className="lg:col-span-2 flex flex-col h-full">
          <Card className="border-0 rounded-lg overflow-hidden bg-[#1a1a1a] border-[#c33a62] border h-full">
            <div className="h-full flex flex-col">
              <table className="w-full">
                <thead>
                  <tr className="bg-[#c33a62] text-white">
                    <th className="py-4 px-4 text-left w-1/4 text-lg">Roll No.</th>
                    <th className="py-4 px-4 text-left w-1/4 text-lg">Name</th>
                    <th className="py-4 px-4 text-center w-1/4 text-lg">Morning</th>
                    <th className="py-4 px-4 text-center w-1/4 text-lg">Noon</th>
                  </tr>
                </thead>
              </table>
              <div className="overflow-y-auto flex-1 scrollbar-thin scrollbar-thumb-[#c33a62] scrollbar-track-[#2a2a2a] max-h-[calc(100vh-300px)]">
                {isLoading ? (
                  <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#c33a62]"></div>
                  </div>
                ) : studentData.length > 0 ? (
                  <table className="w-full">
                    <tbody>
                      {studentData.map((student, index) => (
                        <tr key={student.studentid} className={index % 2 === 0 ? "bg-[#1a1a1a]" : "bg-[#252525]"}>
                          <td className="py-5 px-4 text-white w-1/4 text-base">{student.rollno}</td>
                          <td className="py-5 px-4 text-white w-1/4 text-base">{student.name}</td>
                          <td className="py-5 px-4 text-center w-1/4">
                            <div className="flex justify-center">
                              <Checkbox
                                checked={student.morningPresent}
                                onCheckedChange={(checked) =>
                                  handleAttendanceChange(index, "morning", checked as boolean)
                                }
                                className="w-5 h-5 border-2 border-white data-[state=checked]:bg-green-500 data-[state=checked]:border-green-500"
                                disabled={!isEditing}
                              />
                            </div>
                          </td>
                          <td className="py-5 px-4 text-center w-1/4">
                            <div className="flex justify-center">
                              <Checkbox
                                checked={student.noonPresent}
                                onCheckedChange={(checked) => handleAttendanceChange(index, "noon", checked as boolean)}
                                className="w-5 h-5 border-2 border-white data-[state=checked]:bg-green-500 data-[state=checked]:border-green-500"
                                disabled={!isEditing}
                              />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="flex justify-center items-center h-64 text-gray-400">
                    {selectedClass ? "No students found for this class" : "Please select a class"}
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* Right column - Status cards and Absentees */}
        <div className="lg:col-span-1 flex flex-col gap-4 h-full">
          {/* Student count cards - positioned above the absentees card */}
          <div className="grid grid-cols-3 gap-2">
            <Card className="border-0 rounded-lg overflow-hidden bg-[#1a1a1a] border-[#c33a62] border">
              <CardContent className="p-4 text-center bg-[#3d2c17]">
                <div className="text-white text-sm">Total</div>
                <div className="text-orange-500 text-3xl font-bold">{totalStudents}</div>
              </CardContent>
            </Card>
            <Card className="border-0 rounded-lg overflow-hidden bg-[#1a1a1a] border-[#c33a62] border">
              <CardContent className="p-4 text-center bg-[#1a2a1a]">
                <div className="text-white text-sm">Present</div>
                <div className="text-green-500 text-3xl font-bold">{presentStudents}</div>
              </CardContent>
            </Card>
            <Card className="border-0 rounded-lg overflow-hidden bg-[#1a1a1a] border-[#c33a62] border">
              <CardContent className="p-4 text-center bg-[#2a1a1a]">
                <div className="text-white text-sm">Absent</div>
                <div className="text-red-500 text-3xl font-bold">{absentStudentsCount}</div>
              </CardContent>
            </Card>
          </div>

          {/* Absentees List */}
          <div className="flex-1 flex flex-col h-[calc(100vh-300px)]">
            <Card className="border-0 rounded-lg overflow-hidden bg-[#1a1a1a] border-[#c33a62] border h-full">
              <div className="bg-[#c33a62] p-3 text-white">
                <h2 className="text-lg font-semibold text-center">Absentees</h2>
              </div>
              <CardContent className="p-0 h-full">
                <div className="h-full overflow-y-auto scrollbar-thin scrollbar-thumb-[#c33a62] scrollbar-track-[#2a2a2a] max-h-[calc(100vh-380px)]">
                  {absentStudents.length > 0 ? (
                    absentStudents.map((student, i) => (
                      <div
                        key={student.studentid}
                        className={`p-3 text-white ${i % 2 === 0 ? "bg-[#1a1a1a]" : "bg-[#252525]"}`}
                      >
                        <div className="font-medium">{student.name}</div>
                        <div className="text-xs text-gray-400">
                          {!student.morningPresent && !student.noonPresent
                            ? "Absent full day"
                            : !student.morningPresent
                              ? "Absent morning"
                              : "Absent noon"}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-3 text-center text-gray-400">No absentees today</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
        <Button
          className="bg-[#f5f5f5] hover:bg-[#e0e0e0] text-[#c33a62] border border-[#c33a62]"
          onClick={() => setIsEditing(!isEditing)}
          disabled={studentData.length === 0}
        >
          {isEditing ? "Cancel" : "Edit"}
        </Button>
        <Button
          className="bg-green-600 hover:bg-green-700 text-white"
          onClick={handleSaveAttendance}
          disabled={!isEditing || isSaving || studentData.length === 0}
        >
          {isSaving ? "Saving..." : "Submit"}
        </Button>
        <Button
          className="bg-[#c33a62] hover:bg-[#a02e4f] text-white"
          onClick={fetchStudentsAndAttendance}
          disabled={isLoading || !selectedClass}
        >
          Update
        </Button>
      </div>
    </div>
  )
}
