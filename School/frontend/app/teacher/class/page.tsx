"use client"

import { useState, useEffect } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import TeacherService, { type ClassInfo } from "@/lib/api/teacher-service"
import StudentService, { type Student } from "@/lib/api/student-service"
import { toast } from "sonner"

export default function ClassManagementPage() {
  const [selectedClass, setSelectedClass] = useState<string>("")
  const [classes, setClasses] = useState<ClassInfo[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [classStats, setClassStats] = useState({ total: 0, boys: 0, girls: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)
  const [classTeacherSection, setClassTeacherSection] = useState<string | null>(null)

  // Fetch teacher's profile to get classteacherofsection
  useEffect(() => {
    const fetchTeacherProfile = async () => {
      try {
        const profile = await TeacherService.getProfile()
        setClassTeacherSection(profile.classteacherofsection)
      } catch (error) {
        console.error("Error fetching teacher profile:", error)
        toast.error("Failed to load teacher profile")
      }
    }

    fetchTeacherProfile()
  }, [])

  // Fetch teacher's classes
  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const teacherClasses = await TeacherService.getTeacherClasses()
        setClasses(teacherClasses)

        // Set initial selected class to the class teacher section if available
        if (classTeacherSection) {
          setSelectedClass(classTeacherSection)
        } else if (teacherClasses.length > 0) {
          setSelectedClass(teacherClasses[0].classname)
        }
      } catch (error) {
        console.error("Error fetching classes:", error)
        toast.error("Failed to load classes")
        setIsLoading(false)
      }
    }

    fetchClasses()
  }, [classTeacherSection])

  // Fetch students when selected class changes
  useEffect(() => {
    const fetchStudents = async () => {
      if (!selectedClass) return

      setIsLoading(true)
      try {
        // Fetch students for the selected class
        const studentsData = await StudentService.getStudentsByClass(selectedClass)
        setStudents(studentsData)

        // Calculate stats
        const total = studentsData.length
        const boys = studentsData.filter((s) => s.gender === "Male").length
        const girls = studentsData.filter((s) => s.gender === "Female").length

        setClassStats({ total, boys, girls })
      } catch (error) {
        console.error("Error fetching students:", error)
        toast.error("Failed to load students")
      } finally {
        setIsLoading(false)
      }
    }

    fetchStudents()
  }, [selectedClass])

  const formatClassName = (classInfo: ClassInfo) => {
    return classInfo.classname === classTeacherSection ? `${classInfo.classname} (CT)` : classInfo.classname
  }

  // Format student ID to SXXXXX format
  const formatStudentID = (id: string) => {
    if (id.startsWith("S")) return id

    // Extract numeric part if it exists
    const numericPart = id.replace(/\D/g, "")

    // Pad with zeros to make it 5 digits
    const paddedNumber = numericPart.padStart(5, "0")

    return `S${paddedNumber}`
  }

  return (
    <div className="w-full p-4 md:p-6 bg-[#1a1a1a] min-h-screen">
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">Class Management</h1>
        <p className="text-gray-400 text-base md:text-lg">Manage your class and view student information</p>
      </div>

      <div className="max-w-4xl mx-auto">
        {/* Left Column - Class and Student List */}
        <div className="w-full">
          {/* Class Selector */}
          <div className="flex justify-center md:justify-start mb-6">
            <Select value={selectedClass} onValueChange={setSelectedClass}>
              <SelectTrigger className="w-full max-w-xs bg-[#c33a62] border-[#c33a62] text-white rounded-md">
                <div className="flex justify-between items-center w-full">
                  <span>Class</span>
                  <SelectValue placeholder="Select class" />
                </div>
              </SelectTrigger>
              <SelectContent>
                {classes.map((classInfo) => (
                  <SelectItem key={classInfo.classname} value={classInfo.classname}>
                    {formatClassName(classInfo)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Student Count Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6 mb-6">
            <div className="bg-[#1a2a3a] rounded-lg p-6 md:p-8 text-center">
              <div className="text-white text-sm md:text-base mb-2">Total Students</div>
              <div className="text-blue-500 text-3xl md:text-5xl font-bold">{classStats.total}</div>
            </div>
            <div className="bg-[#2a1a3a] rounded-lg p-6 md:p-8 text-center">
              <div className="text-white text-sm md:text-base mb-2">Boys</div>
              <div className="text-purple-500 text-3xl md:text-5xl font-bold">{classStats.boys}</div>
            </div>
            <div className="bg-[#3a1a2a] rounded-lg p-6 md:p-8 text-center">
              <div className="text-white text-sm md:text-base mb-2">Girls</div>
              <div className="text-pink-500 text-3xl md:text-5xl font-bold">{classStats.girls}</div>
            </div>
          </div>

          {/* Student List */}
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden">
            <div className="p-4 md:p-6 bg-[#2a2a2a] text-white font-medium text-lg md:text-xl">
              Student List - Class {selectedClass}
            </div>
            <div className="h-[500px] overflow-y-auto scrollbar-thin scrollbar-thumb-[#c33a62] scrollbar-track-[#2a2a2a]">
              {isLoading ? (
                <div className="flex justify-center items-center h-full">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#c33a62]"></div>
                </div>
              ) : (
                <table className="w-full">
                  <thead className="bg-[#2a2a2a] text-white sticky top-0">
                    <tr>
                      <th className="py-4 md:py-6 px-4 md:px-8 text-left text-base md:text-lg font-medium">Roll No.</th>
                      <th className="py-4 md:py-6 px-4 md:px-8 text-left text-base md:text-lg font-medium">
                        Student Name
                      </th>
                      <th className="py-4 md:py-6 px-4 md:px-8 text-right text-base md:text-lg font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2a2a2a]">
                    {students.map((student, index) => (
                      <tr
                        key={student.studentid}
                        className={`${index % 2 === 0 ? "bg-[#1a1a1a]" : "bg-[#252525]"} hover:bg-[#2a2a2a] transition-colors`}
                      >
                        <td className="py-4 md:py-6 px-4 md:px-8 text-white text-base md:text-lg font-medium">
                          {student.rollno}
                        </td>
                        <td className="py-4 md:py-6 px-4 md:px-8 text-white text-base md:text-lg">{student.name}</td>
                        <td className="py-4 md:py-6 px-4 md:px-8 text-right">
                          <Dialog>
                            <DialogTrigger>
                              <button
                                className="text-[#c33a62] hover:text-[#a02e4f] text-sm md:text-base font-medium hover:underline transition-colors"
                                onClick={() => setSelectedStudent(student)}
                              >
                                View Details
                              </button>
                            </DialogTrigger>
                            <DialogContent className="bg-[#1a1a1a] text-white border-[#3a3a3a] max-w-3xl">
                              <DialogHeader>
                                <DialogTitle className="text-xl font-bold text-white">Student Details</DialogTitle>
                              </DialogHeader>

                              {selectedStudent && (
                                <div className="space-y-4 p-4">
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                      <h3 className="text-lg font-semibold mb-4 text-[#c33a62]">
                                        Personal Information
                                      </h3>
                                      <div className="space-y-2">
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">Name:</span>
                                          <span className="font-medium">{selectedStudent.name}</span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">Roll No:</span>
                                          <span className="font-medium">{selectedStudent.rollno}</span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">Class:</span>
                                          <span className="font-medium">{selectedStudent.class}</span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">Gender:</span>
                                          <span className="font-medium">{selectedStudent.gender}</span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">Date of Birth:</span>
                                          <span className="font-medium">{selectedStudent.dob}</span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">Blood Group:</span>
                                          <span className="font-medium">
                                            {selectedStudent.bloodgroup || "Not specified"}
                                          </span>
                                        </div>
                                      </div>
                                    </div>

                                    <div>
                                      <h3 className="text-lg font-semibold mb-4 text-[#c33a62]">Contact Information</h3>
                                      <div className="space-y-2">
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">Parent Name:</span>
                                          <span className="font-medium">{selectedStudent.parentname}</span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">Address:</span>
                                          <span className="font-medium">
                                            {selectedStudent.address || "Not specified"}
                                          </span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">City:</span>
                                          <span className="font-medium">{selectedStudent.city || "Not specified"}</span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">State:</span>
                                          <span className="font-medium">
                                            {selectedStudent.state || "Not specified"}
                                          </span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">Pincode:</span>
                                          <span className="font-medium">
                                            {selectedStudent.pincode || "Not specified"}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  <div>
                                    <h3 className="text-lg font-semibold mb-4 text-[#c33a62]">Academic Information</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                      <div className="bg-[#2a2a2a] p-4 rounded-lg">
                                        <div className="text-center text-gray-400 mb-1">Quarterly</div>
                                        <div className="text-center text-xl font-bold">
                                          {selectedStudent.quarterlypercentage || "-"}%
                                        </div>
                                      </div>
                                      <div className="bg-[#2a2a2a] p-4 rounded-lg">
                                        <div className="text-center text-gray-400 mb-1">Half Yearly</div>
                                        <div className="text-center text-xl font-bold">
                                          {selectedStudent.halfyearlypercentage || "-"}%
                                        </div>
                                      </div>
                                      <div className="bg-[#2a2a2a] p-4 rounded-lg">
                                        <div className="text-center text-gray-400 mb-1">Annual</div>
                                        <div className="text-center text-xl font-bold">
                                          {selectedStudent.annualpercentage || "-"}%
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  <div>
                                    <h3 className="text-lg font-semibold mb-4 text-[#c33a62]">
                                      Additional Information
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                      <div className="bg-[#2a2a2a] p-4 rounded-lg">
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">Joining Year:</span>
                                          <span className="font-medium">{selectedStudent.joiningyear}</span>
                                        </div>
                                        <div className="flex justify-between mt-2">
                                          <span className="text-gray-400">Bus Transport:</span>
                                          <span className="font-medium">{selectedStudent.bus ? "Yes" : "No"}</span>
                                        </div>
                                      </div>
                                      <div className="bg-[#2a2a2a] p-4 rounded-lg">
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">Student ID:</span>
                                          <span className="font-medium">
                                            {formatStudentID(selectedStudent.studentid)}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
