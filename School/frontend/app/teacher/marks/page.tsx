"use client"

import { useState, useEffect } from "react"
import { Edit } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import TeacherService, { type ClassInfo, type StudentMark } from "@/lib/api/teacher-service"

export default function MarksPage() {
  const [selectedClass, setSelectedClass] = useState<string>("")
  const [selectedExam, setSelectedExam] = useState<string>("half-yearly")
  const [selectedSubject, setSelectedSubject] = useState<string>("")
  const [classes, setClasses] = useState<ClassInfo[]>([])
  const [examTypes, setExamTypes] = useState<string[]>([])
  const [subjects, setSubjects] = useState<string[]>([])
  const [studentMarks, setStudentMarks] = useState<StudentMark[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [editingStudent, setEditingStudent] = useState<string | null>(null)
  const [editedMarks, setEditedMarks] = useState<{ [key: string]: number }>({})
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

        // Set initial selected class
        if (teacherClasses.length > 0) {
          setSelectedClass(teacherClasses[0].classname)
        }
      } catch (error) {
        console.error("Error fetching classes:", error)
        toast.error("Failed to load classes")
      }
    }

    fetchClasses()
  }, [])

  // Fetch exam types
  useEffect(() => {
    const fetchExamTypes = async () => {
      try {
        const types = await TeacherService.getExamTypes()
        setExamTypes(types)
      } catch (error) {
        console.error("Error fetching exam types:", error)
        toast.error("Failed to load exam types")
      }
    }

    fetchExamTypes()
  }, [])

  // Update subjects based on selected class
  useEffect(() => {
    const updateSubjects = async () => {
      if (!selectedClass) return

      try {
        // Check if teacher is class teacher for this class
        const isClassTeacherForThisClass = selectedClass === classTeacherSection

        if (isClassTeacherForThisClass) {
          // If class teacher, get all subjects
          const allSubjs = await TeacherService.getAllSubjects()
          setSubjects(allSubjs)
        } else {
          // If not class teacher, only show subjects they teach
          const teacherSubjects = await TeacherService.getTeacherSubjects()
          setSubjects(teacherSubjects)
        }

        // Set initial subject
        if (subjects.length > 0 && !selectedSubject) {
          setSelectedSubject(subjects[0])
        }
      } catch (error) {
        console.error("Error updating subjects:", error)
      }
    }

    updateSubjects()
  }, [selectedClass, classTeacherSection])

  // Fetch student marks when filters change
  useEffect(() => {
    const fetchStudentMarks = async () => {
      if (!selectedClass || !selectedExam || !selectedSubject) return

      setIsLoading(true)
      try {
        const marks = await TeacherService.getStudentMarks(selectedClass, selectedExam, selectedSubject)
        setStudentMarks(marks)
      } catch (error) {
        console.error("Error fetching student marks:", error)
        toast.error("Failed to load student marks")
      } finally {
        setIsLoading(false)
      }
    }

    fetchStudentMarks()
  }, [selectedClass, selectedExam, selectedSubject])

  const handleEditMark = (studentId: string, currentMark: number | null) => {
    setEditingStudent(studentId)
    setEditedMarks({ ...editedMarks, [studentId]: currentMark || 0 })
  }

  const handleSaveMark = async (studentId: string) => {
    try {
      const newMark = editedMarks[studentId]
      await TeacherService.updateStudentMark(studentId, selectedExam, selectedSubject, newMark)

      // Update local state
      setStudentMarks((prev) =>
        prev.map((student) => (student.studentid === studentId ? { ...student, marks: newMark } : student)),
      )

      setEditingStudent(null)
      toast.success("Mark updated successfully")
    } catch (error) {
      console.error("Error saving mark:", error)
      toast.error("Failed to save mark")
    }
  }

  const handleReset = () => {
    setEditingStudent(null)
    setEditedMarks({})
    // Refresh marks
    fetchStudentMarks()
  }

  const handleSubmitAll = async () => {
    try {
      // Submit all edited marks
      const promises = Object.entries(editedMarks).map(([studentId, mark]) =>
        TeacherService.updateStudentMark(studentId, selectedExam, selectedSubject, mark),
      )
      await Promise.all(promises)

      // Update local state
      setStudentMarks((prev) =>
        prev.map((student) => {
          if (editedMarks[student.studentid] !== undefined) {
            return { ...student, marks: editedMarks[student.studentid] }
          }
          return student
        }),
      )

      setEditingStudent(null)
      setEditedMarks({})
      toast.success("All marks updated successfully")
    } catch (error) {
      console.error("Error submitting marks:", error)
      toast.error("Failed to update marks")
    }
  }

  const formatClassName = (classInfo: ClassInfo) => {
    return classInfo.classname === classTeacherSection ? `${classInfo.classname} (CT)` : classInfo.classname
  }

  // Calculate statistics
  const totalStudents = studentMarks.length
  const passedStudents = studentMarks.filter((s) => (s.marks || 0) >= 40).length
  const failedStudents = totalStudents - passedStudents

  // Get top 5 students
  const topStudents = [...studentMarks]
    .filter((s) => s.marks !== null)
    .sort((a, b) => (b.marks || 0) - (a.marks || 0))
    .slice(0, 5)

  // Get focus students (failed or bottom 5)
  const focusStudents = [...studentMarks]
    .filter((s) => s.marks !== null && s.marks < 40)
    .sort((a, b) => (a.marks || 0) - (b.marks || 0))
    .slice(0, 5)

  // Mock rank holders data
  const rankHolders = [
    { rank: 1, name: "Neha Verma", total: 562 },
    { rank: 2, name: "Sanjay Gupta", total: 551 },
    { rank: 3, name: "Deepika Reddy", total: 549 },
    { rank: 4, name: "Meera Iyer", total: 540 },
    { rank: 5, name: "Aisha Khan", total: 535 },
  ]

  const fetchStudentMarks = async () => {
    if (!selectedClass || !selectedExam || !selectedSubject) return

    setIsLoading(true)
    try {
      const marks = await TeacherService.getStudentMarks(selectedClass, selectedExam, selectedSubject)
      setStudentMarks(marks)
    } catch (error) {
      console.error("Error fetching student marks:", error)
      toast.error("Failed to load student marks")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="w-full p-4 bg-black">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Left Column - Marks Table */}
          <div className="md:col-span-2">
            {/* Dropdown selectors */}
            <div className="bg-[#1a1a1a] rounded-md p-2 flex flex-col md:flex-row justify-between mb-4">
              <div className="w-full md:w-1/3 px-2 mb-2 md:mb-0">
                <Select value={selectedClass} onValueChange={setSelectedClass}>
                  <SelectTrigger className="w-full bg-white border-none text-black">
                    <div className="flex justify-between items-center w-full">
                      <span className="font-medium">Class</span>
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
              <div className="w-full md:w-1/3 px-2 mb-2 md:mb-0">
                <Select value={selectedExam} onValueChange={setSelectedExam}>
                  <SelectTrigger className="w-full bg-white border-none text-black">
                    <div className="flex justify-between items-center w-full">
                      <span className="font-medium">Examination</span>
                      <SelectValue placeholder="Select examination" />
                    </div>
                  </SelectTrigger>
                  <SelectContent>
                    {examTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type.charAt(0).toUpperCase() + type.slice(1).replace("-", " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-full md:w-1/3 px-2">
                <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                  <SelectTrigger className="w-full bg-white border-none text-black">
                    <div className="flex justify-between items-center w-full">
                      <span className="font-medium">Subject</span>
                      <SelectValue placeholder="Select subject" />
                    </div>
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map((subject) => (
                      <SelectItem key={subject} value={subject}>
                        {subject}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Marks Table */}
            <div className="border border-[#333] rounded-md overflow-hidden mb-4 flex flex-col h-[calc(100vh-140px)]">
              <div className="w-full">
                <table className="w-full">
                  <thead className="bg-[#c33a62]">
                    <tr>
                      <th className="py-3 px-4 text-left text-white font-medium w-1/6">Roll No</th>
                      <th className="py-3 px-4 text-left text-white font-medium w-3/6">Student Name</th>
                      <th className="py-3 px-4 text-center text-white font-medium w-1/6">Marks</th>
                      <th className="py-3 px-4 text-center text-white font-medium w-1/6">Actions</th>
                    </tr>
                  </thead>
                </table>
              </div>
              <div className="overflow-y-auto flex-1 scrollbar-thin scrollbar-thumb-[#c33a62] scrollbar-track-[#2a2a2a]">
                {isLoading ? (
                  <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#c33a62]"></div>
                  </div>
                ) : (
                  <table className="w-full">
                    <tbody>
                      {studentMarks.map((student, index) => (
                        <tr key={student.studentid} className={index % 2 === 0 ? "bg-[#111]" : "bg-[#1a1a1a]"}>
                          <td className="py-3 px-4 text-white text-left w-1/6">{student.rollno}</td>
                          <td className="py-3 px-4 text-white text-left w-3/6">{student.name}</td>
                          <td className="py-3 px-4 text-center w-1/6">
                            <div className="flex justify-center items-center">
                              {editingStudent === student.studentid ? (
                                <Input
                                  type="number"
                                  value={editedMarks[student.studentid] || 0}
                                  onChange={(e) =>
                                    setEditedMarks({
                                      ...editedMarks,
                                      [student.studentid]: Number(e.target.value),
                                    })
                                  }
                                  className="w-16 text-center bg-[#2a2a2a] border-[#c33a62] text-white"
                                  min="0"
                                  max="100"
                                />
                              ) : student.marks !== null ? (
                                <div
                                  className={`rounded-full px-3 py-1 ${
                                    student.marks >= 40 ? "bg-green-500" : "bg-red-500"
                                  } text-white w-16 text-center`}
                                >
                                  {student.marks}
                                </div>
                              ) : (
                                <div className="rounded-full px-3 py-1 border border-[#c33a62] text-white w-16 text-center">
                                  &nbsp;
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center w-1/6">
                            {editingStudent === student.studentid ? (
                              <Button
                                className="bg-green-600 hover:bg-green-700 text-white text-xs px-2 py-1 h-8"
                                onClick={() => handleSaveMark(student.studentid)}
                              >
                                Save
                              </Button>
                            ) : (
                              <button
                                className="text-white hover:text-[#c33a62] transition-colors"
                                onClick={() => handleEditMark(student.studentid, student.marks)}
                              >
                                <Edit className="h-4 w-4 mx-auto" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <Button
                variant="outline"
                className="border-[#c33a62] text-[#c33a62] hover:bg-[#c33a62] hover:text-white"
                onClick={handleReset}
              >
                Reset
              </Button>
              <Button className="bg-green-600 hover:bg-green-700 text-white" onClick={handleSubmitAll}>
                Submit
              </Button>
            </div>

            <div className="text-white text-center text-sm mb-4 bg-[#1a1a1a] p-2 rounded-md">
              Once updated, students will be sorted by rank. Pass mark is 40.
            </div>
          </div>

          {/* Right Column */}
          <div className="md:col-span-1">
            {/* Student count cards */}
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="bg-[#1a1a1a] rounded-md p-3 border border-yellow-500">
                <div className="text-white text-xs text-center">Total Students</div>
                <div className="text-yellow-500 text-3xl font-bold text-center">{totalStudents}</div>
              </div>
              <div className="bg-[#1a1a1a] rounded-md p-3 border border-green-500">
                <div className="text-white text-xs text-center">Passed</div>
                <div className="text-green-500 text-3xl font-bold text-center">{passedStudents}</div>
              </div>
              <div className="bg-[#1a1a1a] rounded-md p-3 border border-red-500">
                <div className="text-white text-xs text-center">Failed</div>
                <div className="text-red-500 text-3xl font-bold text-center">{failedStudents}</div>
              </div>
            </div>

            {/* Top 5 and Focus Students */}
            <div className="grid grid-cols-1 gap-4 mb-4">
              {/* Top 5 Students */}
              <div className="border border-[#333] bg-[#1a1a1a] rounded-md overflow-hidden">
                <div className="bg-[#c33a62] p-2 text-white flex items-center justify-center">
                  <h2 className="text-lg font-semibold">Top 5 Students</h2>
                </div>
                <div className="p-2 max-h-[200px] overflow-y-auto">
                  {topStudents.length > 0 ? (
                    topStudents.map((student, index) => (
                      <div
                        key={index}
                        className="flex justify-between items-center py-2 border-b border-[#333] last:border-0"
                      >
                        <span className="text-white">
                          {index + 1}. {student.name}
                        </span>
                        <span className="text-green-500 font-semibold">{student.marks}</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-center text-gray-400 py-4">No data available</div>
                  )}
                </div>
              </div>

              {/* Focus Students */}
              <div className="border border-[#333] bg-[#1a1a1a] rounded-md overflow-hidden">
                <div className="bg-[#c33a62] p-2 text-white flex items-center justify-center">
                  <h2 className="text-lg font-semibold">Focus Students</h2>
                </div>
                <div className="p-2 max-h-[200px] overflow-y-auto">
                  {focusStudents.length > 0 ? (
                    focusStudents.map((student, index) => (
                      <div
                        key={index}
                        className="flex justify-between items-center py-2 border-b border-[#333] last:border-0"
                      >
                        <span className="text-white">
                          {index + 1}. {student.name}
                        </span>
                        <span className="text-red-500 font-semibold">{student.marks}</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-center text-gray-400 py-4">No students need focus</div>
                  )}
                </div>
              </div>
            </div>

            {/* Update Button */}
            <Button
              className="w-full py-6 bg-[#c33a62] hover:bg-[#a02e4f] text-white rounded-md font-medium mb-4"
              onClick={handleSubmitAll}
            >
              Update All Marks
            </Button>

            {/* Class Rank Holders */}
            <div className="border border-[#333] bg-[#1a1a1a] rounded-md overflow-hidden mb-4">
              <div className="bg-[#c33a62] p-2 text-white text-center">
                <h2 className="text-lg font-semibold">Class {selectedClass} Rank Holders</h2>
              </div>
              <div className="max-h-[250px] overflow-y-auto">
                {rankHolders.map((student, index) => (
                  <div key={index} className="grid grid-cols-3 p-3 border-b border-[#333] last:border-0">
                    <span className="text-yellow-500">Rank {student.rank}</span>
                    <span className="text-white">{student.name}</span>
                    <span className="text-white text-right">{student.total}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="text-white text-center text-sm bg-[#1a1a1a] p-2 rounded-md">
              Focus Students: Failed candidates and bottom 5 students
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
