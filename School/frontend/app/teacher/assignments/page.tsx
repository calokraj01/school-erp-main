"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Edit, Plus, Trash, Upload, Camera, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"

// Define types for type safety
interface Assignment {
  id: number
  date: string
  title: string
  description: string
  dueDate: string
  files: string[]
  pending: number
}

interface Student {
  id: number
  rollNo: number
  name: string
  submitted: boolean
  lateSubmission: boolean
  incomplete: boolean
}

export default function AssignmentsPage() {
  const router = useRouter()

  // State for assignments
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [students, setStudents] = useState<Student[]>([])

  // Form state
  const [selectedSubject, setSelectedSubject] = useState("Social Studies")
  const [showSubjects, setShowSubjects] = useState(false)
  const [selectedMonth, setSelectedMonth] = useState("Month")
  const [showMonths, setShowMonths] = useState(false)
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [dueDate, setDueDate] = useState("")
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState<string[]>([])
  const [activeTab, setActiveTab] = useState("pending")

  // Initialize data
  useEffect(() => {
    // This would be replaced with an API call in a real backend
    const initialAssignments: Assignment[] = Array.from({ length: 6 }, (_, i) => ({
      id: i + 1,
      date: "15/05/2025",
      title: `Assignment ${i + 1}`,
      description: "Assignment description goes here",
      dueDate: "22/05/2025",
      files: [],
      pending: Math.floor(Math.random() * 10) + 1,
    }))

    const initialStudents: Student[] = Array.from({ length: 15 }, (_, i) => ({
      id: i + 1,
      rollNo: i % 2 === 0 ? 1 : 2,
      name: `Student ${i + 1}`,
      submitted: Math.random() > 0.4,
      lateSubmission: Math.random() > 0.7,
      incomplete: Math.random() > 0.6,
    }))

    setAssignments(initialAssignments)
    setStudents(initialStudents)
  }, [])

  const handleSignOut = () => {
    router.push("/")
  }

  const handleAddFile = () => {
    // In a real app, this would open a file picker
    const newFile = `file-${uploadedFiles.length + 1}.pdf`
    setUploadedFiles([...uploadedFiles, newFile])
  }

  const handleRemoveFile = (index: number) => {
    const newFiles = [...uploadedFiles]
    newFiles.splice(index, 1)
    setUploadedFiles(newFiles)
  }

  const handleSubjectChange = (subject: string) => {
    setSelectedSubject(subject)
    setShowSubjects(false)
  }

  const handleMonthChange = (month: string) => {
    setSelectedMonth(month)
    setShowMonths(false)
  }

  const handleDateChange = (date: string) => {
    setDueDate(date)
    setShowDatePicker(false)
  }

  const handleSubmit = () => {
    if (!title) {
      alert("Please enter an assignment title")
      return
    }

    if (!dueDate) {
      alert("Please select a due date")
      return
    }

    const newAssignment: Assignment = {
      id: Date.now(),
      date: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "2-digit" }),
      title,
      description,
      dueDate,
      files: [...uploadedFiles],
      pending: students.length,
    }

    setAssignments([newAssignment, ...assignments])

    // Reset form
    setTitle("")
    setDescription("")
    setDueDate("")
    setUploadedFiles([])

    alert("Assignment created successfully!")
  }

  const handleStudentSubmissionChange = (studentId: number, field: "submitted" | "lateSubmission" | "incomplete") => {
    const updatedStudents = students.map((student) => {
      if (student.id === studentId) {
        return { ...student, [field]: !student[field] }
      }
      return student
    })

    setStudents(updatedStudents)
  }

  const handleSubmitAssignment = () => {
    alert("Assignment submissions updated successfully!")
  }

  // Calculate incomplete percentage
  const incompleteCount = students.filter((s) => s.incomplete).length
  const incompletePercentage = Math.round((incompleteCount / students.length) * 100)

  // Filter students based on active tab
  const filteredStudents = students.filter((student) => {
    if (activeTab === "pending") return !student.submitted
    if (activeTab === "ontime") return student.submitted && !student.lateSubmission
    if (activeTab === "late") return student.submitted && student.lateSubmission
    if (activeTab === "incomplete") return student.incomplete
    return true
  })

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <main className="w-full p-4 bg-[#1a1a1a] min-h-screen">
        <div className="min-h-[calc(100vh-76px)] flex flex-col">
          {/* Subject and Month Selectors */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="bg-[#c33a62] rounded-md overflow-hidden relative">
              <div
                className="w-full bg-[#c33a62] border-none text-white h-12 flex items-center justify-between px-4 cursor-pointer"
                onClick={() => setShowSubjects(!showSubjects)}
              >
                <div>{selectedSubject}</div>
                <ChevronDown className="h-5 w-5" />
              </div>

              {showSubjects && (
                <div className="absolute top-full left-0 w-full bg-[#a02e4f] z-10 shadow-lg">
                  <div
                    className="px-4 py-2 hover:bg-[#8a2744] cursor-pointer text-white"
                    onClick={() => handleSubjectChange("Mathematics")}
                  >
                    Mathematics
                  </div>
                  <div
                    className="px-4 py-2 hover:bg-[#8a2744] cursor-pointer text-white"
                    onClick={() => handleSubjectChange("Science")}
                  >
                    Science
                  </div>
                  <div
                    className="px-4 py-2 hover:bg-[#8a2744] cursor-pointer text-white"
                    onClick={() => handleSubjectChange("English")}
                  >
                    English
                  </div>
                  <div
                    className="px-4 py-2 hover:bg-[#8a2744] cursor-pointer text-white"
                    onClick={() => handleSubjectChange("Social Studies")}
                  >
                    Social Studies
                  </div>
                </div>
              )}
            </div>
            <div className="bg-[#c33a62] rounded-md overflow-hidden relative">
              <div
                className="w-full bg-[#c33a62] border-none text-white h-12 flex items-center justify-between px-4 cursor-pointer"
                onClick={() => setShowMonths(!showMonths)}
              >
                <div>{selectedMonth}</div>
                <ChevronDown className="h-5 w-5" />
              </div>

              {showMonths && (
                <div className="absolute top-full left-0 w-full bg-[#a02e4f] z-10 shadow-lg">
                  <div
                    className="px-4 py-2 hover:bg-[#8a2744] cursor-pointer text-white"
                    onClick={() => handleMonthChange("January")}
                  >
                    January
                  </div>
                  <div
                    className="px-4 py-2 hover:bg-[#8a2744] cursor-pointer text-white"
                    onClick={() => handleMonthChange("February")}
                  >
                    February
                  </div>
                  <div
                    className="px-4 py-2 hover:bg-[#8a2744] cursor-pointer text-white"
                    onClick={() => handleMonthChange("March")}
                  >
                    March
                  </div>
                  <div
                    className="px-4 py-2 hover:bg-[#8a2744] cursor-pointer text-white"
                    onClick={() => handleMonthChange("April")}
                  >
                    April
                  </div>
                  <div
                    className="px-4 py-2 hover:bg-[#8a2744] cursor-pointer text-white"
                    onClick={() => handleMonthChange("May")}
                  >
                    May
                  </div>
                  <div
                    className="px-4 py-2 hover:bg-[#8a2744] cursor-pointer text-white"
                    onClick={() => handleMonthChange("Month")}
                  >
                    Month
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Main Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
            {/* Left Column - Assignment Creation and Recent Assignments */}
            <div className="flex flex-col space-y-4">
              {/* Assignment Creation Card */}
              <Card className="border-0 rounded-lg overflow-hidden bg-[#1a1a1a] border-[#c33a62] border">
                <CardContent className="p-0">
                  <div className="flex justify-between items-center p-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-red-500 hover:text-red-600 hover:bg-transparent"
                      onClick={() => {
                        setTitle("")
                        setDescription("")
                        setDueDate("")
                        setUploadedFiles([])
                      }}
                    >
                      <Trash className="h-5 w-5" />
                    </Button>
                    <Button
                      className="bg-transparent hover:bg-transparent text-white hover:text-[#c33a62] border-none shadow-none"
                      onClick={handleAddFile}
                    >
                      <Plus className="h-4 w-4 mr-1" /> Add Assignment
                    </Button>
                  </div>

                  <div className="p-4 space-y-4">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center">
                        <div className="text-white">Title</div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-white hover:text-[#c33a62] hover:bg-transparent ml-2"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="text-white">Date</div>
                    </div>

                    <input
                      type="text"
                      className="w-full bg-[#2a2a2a] border border-[#3a3a3a] rounded px-3 py-2 text-white"
                      placeholder="Enter assignment title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />

                    <textarea
                      className="w-full bg-[#2a2a2a] border border-[#3a3a3a] rounded px-3 py-2 text-white h-20"
                      placeholder="Enter assignment description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    ></textarea>

                    <div className="flex gap-2">
                      <Button
                        className="bg-[#2a2a2a] hover:bg-[#3a3a3a] text-white flex-1"
                        onClick={() => alert("Camera functionality would be implemented here")}
                      >
                        <Camera className="h-4 w-4 mr-2" /> Take Photo
                      </Button>
                      <Button className="bg-[#2a2a2a] hover:bg-[#3a3a3a] text-white flex-1" onClick={handleAddFile}>
                        <Upload className="h-4 w-4 mr-2" /> Upload PDF
                      </Button>
                    </div>

                    {/* Uploaded Files */}
                    <div className="flex gap-2 py-2">
                      {uploadedFiles.map((file, index) => (
                        <div
                          key={index}
                          className="w-12 h-12 bg-gray-300 rounded flex items-center justify-center relative"
                        >
                          <div className="text-gray-600 text-xs">PDF</div>
                          <button
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center"
                            onClick={() => handleRemoveFile(index)}
                          >
                            ×
                          </button>
                        </div>
                      ))}

                      {uploadedFiles.length === 0 && <div className="text-gray-400 text-sm">No files uploaded</div>}
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="text-white text-sm">Assignment Completion Date :</div>
                      <div className="relative">
                        <Button
                          className="bg-[#f5f5f5] hover:bg-[#e0e0e0] text-[#1a1a1a] text-sm h-8"
                          onClick={() => setShowDatePicker(!showDatePicker)}
                        >
                          {dueDate || "Select Date"}
                        </Button>

                        {showDatePicker && (
                          <div className="absolute top-full right-0 mt-1 bg-[#2a2a2a] border border-[#3a3a3a] rounded p-2 z-10">
                            <input
                              type="date"
                              className="bg-[#1a1a1a] text-white p-2 rounded"
                              onChange={(e) => {
                                const date = new Date(e.target.value)
                                const formattedDate = `${date.getDate().toString().padStart(2, "0")}/${(date.getMonth() + 1).toString().padStart(2, "0")}/${date.getFullYear().toString().slice(-2)}`
                                handleDateChange(formattedDate)
                              }}
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    <Button className="w-full bg-[#c33a62] hover:bg-[#a02e4f] text-white" onClick={handleSubmit}>
                      Send
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Recent Assignments */}
              <Card className="border-0 rounded-lg overflow-hidden bg-[#1a1a1a] border-[#c33a62] border flex-1">
                <CardContent className="p-0">
                  <div className="p-3 text-white font-semibold">Recent Assignments</div>
                  <div className="max-h-[calc(100vh-450px)] overflow-y-auto scrollbar-thin scrollbar-thumb-[#c33a62] scrollbar-track-[#2a2a2a]">
                    {assignments.map((assignment, index) => (
                      <div
                        key={index}
                        className="flex justify-between items-center p-3 border-b border-[#333] hover:bg-[#2a2a2a]"
                      >
                        <div className="text-white text-sm">{assignment.date}</div>
                        <div className="text-white text-sm">{assignment.title}</div>
                        <div className="text-[#c33a62] text-sm">Pending {assignment.pending}</div>
                      </div>
                    ))}

                    {assignments.length === 0 && (
                      <div className="p-4 text-center text-gray-400">No assignments created yet</div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Student Submissions */}
            <Card className="border-0 rounded-lg overflow-hidden bg-[#1a1a1a] border-[#c33a62] border">
              <CardContent className="p-0 h-full">
                {/* Tabs */}
                <div className="grid grid-cols-4 border-b border-[#333]">
                  <button
                    className={`p-2 text-center text-sm ${
                      activeTab === "pending" ? "bg-[#c33a62] text-white" : "bg-[#2a2a2a] text-gray-300"
                    }`}
                    onClick={() => setActiveTab("pending")}
                  >
                    Pending
                  </button>
                  <button
                    className={`p-2 text-center text-sm ${
                      activeTab === "ontime" ? "bg-[#c33a62] text-white" : "bg-[#2a2a2a] text-gray-300"
                    }`}
                    onClick={() => setActiveTab("ontime")}
                  >
                    On Time Submission
                  </button>
                  <button
                    className={`p-2 text-center text-sm ${
                      activeTab === "late" ? "bg-[#c33a62] text-white" : "bg-[#2a2a2a] text-gray-300"
                    }`}
                    onClick={() => setActiveTab("late")}
                  >
                    Late Submission
                  </button>
                  <button
                    className={`p-2 text-center text-sm ${
                      activeTab === "incomplete" ? "bg-[#c33a62] text-white" : "bg-[#2a2a2a] text-gray-300"
                    }`}
                    onClick={() => setActiveTab("incomplete")}
                  >
                    Incomplete
                  </button>
                </div>

                {/* Student List */}
                <div className="max-h-[calc(100vh-250px)] overflow-y-auto scrollbar-thin scrollbar-thumb-[#c33a62] scrollbar-track-[#2a2a2a]">
                  <table className="w-full">
                    <tbody>
                      {filteredStudents.map((student, index) => (
                        <tr key={index} className={index % 2 === 0 ? "bg-[#1a1a1a]" : "bg-[#252525]"}>
                          <td className="py-3 px-2 text-white text-center w-1/6">{student.rollNo}</td>
                          <td className="py-3 px-2 text-white w-2/6">{student.name}</td>
                          <td className="py-3 px-2 text-center w-1/6">
                            <input
                              type="checkbox"
                              checked={student.submitted}
                              onChange={() => handleStudentSubmissionChange(student.id, "submitted")}
                              className="rounded border-white"
                            />
                          </td>
                          <td className="py-3 px-2 text-center w-1/6">
                            <input
                              type="checkbox"
                              checked={student.lateSubmission}
                              onChange={() => handleStudentSubmissionChange(student.id, "lateSubmission")}
                              className="rounded border-white"
                            />
                          </td>
                          <td className="py-3 px-2 text-center w-1/6">
                            <input
                              type="checkbox"
                              checked={student.incomplete}
                              onChange={() => handleStudentSubmissionChange(student.id, "incomplete")}
                              className="rounded border-white"
                            />
                          </td>
                        </tr>
                      ))}

                      {filteredStudents.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-4 text-center text-gray-400">
                            No students found in this category
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Bottom Stats and Submit Button */}
                <div className="mt-auto p-4 flex flex-col md:flex-row justify-between items-center gap-4">
                  <div className="flex items-center gap-2 w-full md:w-1/2">
                    <div className="text-white">Incomplete</div>
                    <div className="flex-1">
                      <Progress value={incompletePercentage} className="h-4" />
                    </div>
                    <div className="text-[#c33a62] font-bold">{incompletePercentage}%</div>
                  </div>
                  <Button
                    className="bg-[#c33a62] hover:bg-[#a02e4f] text-white w-full md:w-1/3"
                    onClick={handleSubmitAssignment}
                  >
                    Submit
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
