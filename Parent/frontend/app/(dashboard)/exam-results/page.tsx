"use client"

import { useState, useEffect } from "react"
import { ChevronDown, Download, MessageSquare } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { ExamResultsService } from "@/lib/api/exam-results-service"
import { format } from "date-fns"
import ParentAuthService from "@/lib/api/parent-auth-service"
import jsPDF from "jspdf"
import html2canvas from "html2canvas"

interface SubjectResult {
  subject: string
  marks: number
  total: number
}

export default function ExamResultsPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [studentId, setStudentId] = useState<string | null>(null)

  const [examTypes, setExamTypes] = useState<string[]>([])
  const [selectedPeriod, setSelectedPeriod] = useState<string>("annual")
  const [showPeriodDropdown, setShowPeriodDropdown] = useState(false)

  const [subjects, setSubjects] = useState<SubjectResult[]>([])
  const [selectedSubject, setSelectedSubject] = useState<string>("")
  const [showSubjectDropdown, setShowSubjectDropdown] = useState(false)

  const [studentName, setStudentName] = useState<string>("")
  const [studentClass, setStudentClass] = useState<string>("")
  const [examDate, setExamDate] = useState<string>("")

  const [totalMarks, setTotalMarks] = useState<number>(0)
  const [maxTotalMarks, setMaxTotalMarks] = useState<number>(0)
  const [percentage, setPercentage] = useState<number>(0)

  const [starSubject, setStarSubject] = useState<string>("")
  const [focusSubject, setFocusSubject] = useState<string>("")

  const [progressByExam, setProgressByExam] = useState<{ exam: string; percentage: number }[]>([
    { exam: "Unit Test", percentage: 0 },
    { exam: "Quarterly", percentage: 0 },
    { exam: "Half-Yearly", percentage: 0 },
    { exam: "Annual", percentage: 0 },
  ])

  // Get student ID from localStorage on component mount
  useEffect(() => {
    const storedStudent = localStorage.getItem("selectedStudent")
    if (storedStudent) {
      try {
        const student = JSON.parse(storedStudent)
        setStudentId(student.studentid)
      } catch (err) {
        console.error("Error parsing student data:", err)
      }
    }
  }, [])

  // Check authentication first
  useEffect(() => {
    if (!ParentAuthService.isAuthenticated()) {
      window.location.href = "/login"
      return
    }
  }, [])

  // Fetch exam types when component mounts
  useEffect(() => {
    async function fetchExamTypes() {
      if (!ParentAuthService.isAuthenticated()) return

      try {
        console.log("Fetching exam types...")
        const types = await ExamResultsService.getExamTypes()
        console.log("Received exam types:", types)
        setExamTypes(types)
        if (types && types.length > 0) {
          setSelectedPeriod(types[0])
        }
      } catch (err) {
        // Fallback to default exam types if API fails
        const defaultTypes = ["quarterly", "half-yearly", "annual"]
        setExamTypes(defaultTypes)
        setSelectedPeriod("annual")
        console.error("Error fetching exam types:", err)
      }
    }

    fetchExamTypes()
  }, [])

  // Fetch exam results when studentId or selectedPeriod changes
  useEffect(() => {
    async function fetchExamResults() {
      if (!studentId || !selectedPeriod || !ParentAuthService.isAuthenticated()) return

      setLoading(true)
      setError(null)

      try {
        console.log("Fetching exam results for:", studentId, selectedPeriod)
        const data = await ExamResultsService.getExamResults(studentId, selectedPeriod)
        console.log("Received exam results:", data)

        // Check if data and data.results exist
        if (!data || !data.results) {
          console.error("Invalid data format received:", data)
          setError("Invalid data format received from server")
          setLoading(false)
          return
        }

        // Set student info
        if (data.results.length > 0) {
          setStudentName(data.results[0].name || "")
          setStudentClass(data.results[0].class || "")

          // Use the first exam date available
          if (data.results[0].examdate) {
            try {
              setExamDate(format(new Date(data.results[0].examdate), "dd MMM yyyy"))
            } catch (err) {
              setExamDate("")
              console.error("Error formatting date:", err)
            }
          }
        } else if (data.summary) {
          // If no results but summary exists, use summary data
          setStudentName(data.summary.name || "")
          setStudentClass(data.summary.class || "")
          setExamDate("N/A")
        }

        // Process subject results with safety checks
        const subjectResults: SubjectResult[] = Array.isArray(data.results)
          ? data.results.map((result) => ({
              subject: result.subject || "Unknown",
              marks: typeof result.marks === "number" ? result.marks : 0,
              total: typeof data.maxMarksPerSubject === "number" ? data.maxMarksPerSubject : 100,
            }))
          : []

        setSubjects(subjectResults)
        if (subjectResults.length > 0 && !selectedSubject) {
          setSelectedSubject(subjectResults[0].subject)
        }

        // Set total marks and percentage with safety checks
        const summary = data.summary || {
          quarterlytotalmarks: 0,
          quarterlypercentage: 0,
          halfyearlytotalmarks: 0,
          halfyearlypercentage: 0,
          annualtotalmarks: 0,
          annualpercentage: 0,
        }

        let total = 0
        let percentage = 0

        switch (selectedPeriod.toLowerCase()) {
          case "quarterly":
            total = summary.quarterlytotalmarks || 0
            percentage = summary.quarterlypercentage || 0
            break
          case "half-yearly":
            total = summary.halfyearlytotalmarks || 0
            percentage = summary.halfyearlypercentage || 0
            break
          case "annual":
            total = summary.annualtotalmarks || 0
            percentage = summary.annualpercentage || 0
            break
          default:
            // For other exam types, calculate from the results
            total = subjectResults.reduce((sum, subject) => sum + subject.marks, 0)
            percentage =
              subjectResults.length > 0 ? (total / (subjectResults.length * (data.maxMarksPerSubject || 100))) * 100 : 0
        }

        setTotalMarks(total)
        setMaxTotalMarks(subjectResults.length * (data.maxMarksPerSubject || 100))
        setPercentage(Math.round(percentage * 10) / 10)

        // Calculate star and focus subjects
        if (subjectResults.length > 0) {
          // Star subject: highest marks and > 50%
          const highestSubject = [...subjectResults].sort((a, b) => b.marks - a.marks)[0]
          setStarSubject(highestSubject.marks > highestSubject.total * 0.5 ? highestSubject.subject : "None")

          // Focus subject: lowest marks
          const lowestSubject = [...subjectResults].sort((a, b) => a.marks - b.marks)[0]
          setFocusSubject(lowestSubject.subject)
        } else {
          setStarSubject("None")
          setFocusSubject("None")
        }

        // Set progress by exam type
        setProgressByExam([
          { exam: "Unit Test", percentage: Math.round(summary.quarterlypercentage || 0) },
          { exam: "Quarterly", percentage: Math.round(summary.quarterlypercentage || 0) },
          { exam: "Half-Yearly", percentage: Math.round(summary.halfyearlypercentage || 0) },
          { exam: "Annual", percentage: Math.round(summary.annualpercentage || 0) },
        ])

        setLoading(false)
      } catch (err) {
        setError("Failed to load exam results")
        setLoading(false)
        console.error(err)

        // Set default empty data
        setSubjects([])
        setStudentName("")
        setStudentClass("")
        setExamDate("")
        setTotalMarks(0)
        setMaxTotalMarks(0)
        setPercentage(0)
        setStarSubject("None")
        setFocusSubject("None")
      }
    }

    fetchExamResults()
  }, [studentId, selectedPeriod])

  const generatePDF = async () => {
    try {
      const pdf = new jsPDF("p", "mm", "a4")
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()

      // Add header
      pdf.setFontSize(20)
      pdf.setTextColor(0, 0, 0)
      pdf.text("Student Exam Report", pageWidth / 2, 20, { align: "center" })

      // Add student info
      pdf.setFontSize(12)
      pdf.text(`Student Name: ${studentName}`, 20, 40)
      pdf.text(`Class: ${studentClass}`, 20, 50)
      pdf.text(`Examination: ${selectedPeriod}`, 20, 60)
      pdf.text(`Date: ${examDate}`, 20, 70)

      // Add a line separator
      pdf.line(20, 75, pageWidth - 20, 75)

      // Add subjects table
      pdf.setFontSize(14)
      pdf.text("Subject-wise Marks:", 20, 90)

      let yPosition = 100
      pdf.setFontSize(10)

      // Table headers
      pdf.setFont(undefined, "bold")
      pdf.text("Subject", 25, yPosition)
      pdf.text("Marks Obtained", 100, yPosition)
      pdf.text("Total Marks", 150, yPosition)
      pdf.text("Percentage", 175, yPosition)

      // Table line
      pdf.line(20, yPosition + 2, pageWidth - 20, yPosition + 2)
      yPosition += 10

      pdf.setFont(undefined, "normal")

      // Add subject data
      subjects.forEach((subject, index) => {
        const percentage = ((subject.marks / subject.total) * 100).toFixed(1)
        pdf.text(subject.subject, 25, yPosition)
        pdf.text(subject.marks.toString(), 100, yPosition)
        pdf.text(subject.total.toString(), 150, yPosition)
        pdf.text(`${percentage}%`, 175, yPosition)
        yPosition += 8
      })

      // Add total line
      pdf.line(20, yPosition, pageWidth - 20, yPosition)
      yPosition += 10

      pdf.setFont(undefined, "bold")
      pdf.text("Total:", 25, yPosition)
      pdf.text(`${totalMarks}/${maxTotalMarks}`, 100, yPosition)
      pdf.text(`${percentage}%`, 175, yPosition)

      yPosition += 20

      // Add performance summary
      pdf.setFontSize(14)
      pdf.text("Performance Summary:", 20, yPosition)
      yPosition += 15

      pdf.setFontSize(10)
      pdf.setFont(undefined, "normal")
      pdf.text(`Star Subject: ${starSubject}`, 25, yPosition)
      yPosition += 8
      pdf.text(`Focus Subject: ${focusSubject}`, 25, yPosition)
      yPosition += 15

      // Add progress by exam type
      pdf.setFontSize(12)
      pdf.setFont(undefined, "bold")
      pdf.text("Progress by Exam Type:", 20, yPosition)
      yPosition += 10

      pdf.setFontSize(10)
      pdf.setFont(undefined, "normal")
      progressByExam.forEach((progress) => {
        pdf.text(`${progress.exam}: ${progress.percentage}%`, 25, yPosition)
        yPosition += 8
      })

      // Try to capture and add the performance chart
      try {
        const chartElement = document.querySelector(".bg-black.border-gray-700.border.rounded-xl")
        if (chartElement) {
          const canvas = await html2canvas(chartElement as HTMLElement, {
            backgroundColor: "#000000",
            scale: 1,
          })

          const imgData = canvas.toDataURL("image/png")
          const imgWidth = 170
          const imgHeight = (canvas.height * imgWidth) / canvas.width

          // Check if we need a new page
          if (yPosition + imgHeight > pageHeight - 20) {
            pdf.addPage()
            yPosition = 20
          }

          yPosition += 10
          pdf.setFontSize(12)
          pdf.setFont(undefined, "bold")
          pdf.text("Performance Chart:", 20, yPosition)
          yPosition += 10

          pdf.addImage(imgData, "PNG", 20, yPosition, imgWidth, imgHeight)
        }
      } catch (chartError) {
        console.warn("Could not capture chart:", chartError)
      }

      // Add footer
      const currentDate = new Date().toLocaleDateString()
      pdf.setFontSize(8)
      pdf.setTextColor(128, 128, 128)
      pdf.text(`Generated on: ${currentDate}`, 20, pageHeight - 10)
      pdf.text("Parent Portal - Exam Results", pageWidth - 20, pageHeight - 10, { align: "right" })

      // Save the PDF
      pdf.save(`${studentName}_${selectedPeriod}_Exam_Report.pdf`)
    } catch (error) {
      console.error("Error generating PDF:", error)
      alert("Error generating PDF. Please try again.")
    }
  }

  if (!ParentAuthService.isAuthenticated()) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-center">
          <h2 className="text-xl font-semibold mb-2">Not authenticated</h2>
          <p>Redirecting to login...</p>
        </div>
      </div>
    )
  }

  if (!studentId) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-center">
          <h2 className="text-xl font-semibold mb-2">No student selected</h2>
          <p>Please select a student first</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-center">
          <h2 className="text-xl font-semibold mb-2">Loading exam results...</h2>
          <p>Please wait</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-center">
          <h2 className="text-xl font-semibold mb-2">Error loading exam results</h2>
          <p>{error}</p>
          <Button className="mt-4" onClick={() => window.location.reload()}>
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <div className="p-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Left Column */}
          <div>
            {/* Period Selector */}
            <div className="flex gap-2 mb-4">
              <div className="relative flex-grow">
                <div
                  className="bg-gray-800 text-white border border-gray-700 rounded-md flex items-center h-10 overflow-hidden cursor-pointer"
                  onClick={() => setShowPeriodDropdown(!showPeriodDropdown)}
                >
                  <div className="flex-grow text-center capitalize">{selectedPeriod}</div>
                  <div className="bg-blue-600 h-full flex items-center justify-center px-3">
                    <ChevronDown className="w-5 h-5 text-white" />
                  </div>
                </div>
                {showPeriodDropdown && (
                  <div className="absolute top-full left-0 right-0 bg-gray-800 border border-gray-700 rounded-md mt-1 z-10">
                    {examTypes.map((period) => (
                      <div
                        key={period}
                        className="p-2 hover:bg-gray-700 cursor-pointer text-center text-white capitalize"
                        onClick={() => {
                          setSelectedPeriod(period)
                          setShowPeriodDropdown(false)
                        }}
                      >
                        {period}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <Button
                variant="outline"
                className="bg-red-500 hover:bg-red-600 text-white border-none rounded-md"
                onClick={generatePDF}
              >
                <Download className="w-5 h-5" />
              </Button>
            </div>

            {/* Report Card */}
            <div className="bg-gray-900 border-[#2dd4bf] border-2 rounded-xl overflow-hidden mb-4 pb-4">
              <h2 className="text-white text-center text-xl my-6 font-medium">Student Report Card</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 px-4 mb-6">
                <div className="relative">
                  <input
                    type="text"
                    className="bg-gray-900 text-white border border-[#2dd4bf] rounded-md p-2 text-sm w-full pl-[70px]"
                    value={studentName}
                    readOnly
                  />
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
                    Name :
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    className="bg-gray-900 text-white border border-[#2dd4bf] rounded-md p-2 text-sm w-full pl-[70px]"
                    value={studentClass}
                    readOnly
                  />
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
                    Class :
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    className="bg-gray-900 text-white border border-[#2dd4bf] rounded-md p-2 text-sm w-full pl-[100px]"
                    value={selectedPeriod}
                    readOnly
                  />
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
                    Examination :
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    className="bg-gray-900 text-white border border-[#2dd4bf] rounded-md p-2 text-sm w-full pl-[70px]"
                    value={examDate}
                    readOnly
                  />
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">
                    Date :
                  </span>
                </div>
              </div>

              <div className="mx-4 mb-4">
                <div className="grid grid-cols-2 text-white text-sm py-3 bg-gray-800 border-b border-gray-700">
                  <div className="font-medium pl-4">Subject</div>
                  <div className="font-medium text-right pr-4">Marks</div>
                </div>
                {subjects.length > 0 ? (
                  subjects.map((item, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-2 text-white text-sm border-b border-gray-700 py-3 bg-gray-800/50"
                    >
                      <div className="pl-4">{item.subject}</div>
                      <div className="text-right pr-4">
                        {item.marks}/{item.total}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-gray-400 py-4">No subjects found for {selectedPeriod} exam</div>
                )}
              </div>

              <div className="grid grid-cols-2 text-white text-sm py-3 border-t border-[#2dd4bf] mx-4">
                <div className="text-gray-400 pl-4">
                  Total : {totalMarks}/{maxTotalMarks}
                </div>
                <div className="text-gray-400 text-right pr-4">Percentage : {percentage}%</div>
              </div>
            </div>

            {/* Contact Teacher Button */}
            <div className="relative overflow-hidden rounded-md">
              <Button
                variant="outline"
                className="bg-gray-900 text-white border border-blue-500 rounded-md w-full h-12 flex items-center justify-start pl-6"
              >
                Contact Class Teacher
              </Button>
              <div className="absolute right-0 top-0 bottom-0 bg-green-500 w-12 flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-4">
            {/* Performance Graph */}
            <div className="rounded-xl overflow-hidden">
              {/* Graph Area */}
              <div className="bg-black border-gray-700 border rounded-xl">
                <div className="h-64 relative">
                  {/* Black Background */}
                  <div className="absolute inset-0 bg-black"></div>

                  {/* Percentage Labels Column */}
                  <div className="absolute left-0 top-0 bottom-0 w-12 bg-black z-10">
                    {/* 100% - Yellow */}
                    <div className="absolute top-0 text-white text-xs px-2">100%</div>
                    {/* 75% - Green */}
                    <div className="absolute top-1/4 -translate-y-1/2 text-white text-xs px-2">75%</div>
                    {/* 50% - Orange */}
                    <div className="absolute top-2/4 -translate-y-1/2 text-white text-xs px-2">50%</div>
                    {/* 35% - Red */}
                    <div className="absolute top-3/4 -translate-y-1/2 text-white text-xs px-2">35%</div>
                  </div>

                  {/* Colored Layers */}
                  <div className="absolute left-12 right-0 top-0 bottom-0">
                    {/* Yellow Layer (100%-75%) */}
                    <div className="absolute top-0 left-0 right-0 h-1/4 bg-yellow-500/20"></div>

                    {/* Teal Layer (75%-50%) */}
                    <div className="absolute top-1/4 left-0 right-0 h-1/4 bg-teal-500/20"></div>

                    {/* Amber Layer (50%-35%) */}
                    <div className="absolute top-2/4 left-0 right-0 h-1/4 bg-amber-600/20"></div>

                    {/* Red Layer (35%-0%) */}
                    <div className="absolute top-3/4 left-0 right-0 h-1/4 bg-red-700/20"></div>

                    {/* Horizontal Lines */}
                    <div className="absolute top-0 left-0 right-0 h-px bg-yellow-400"></div>
                    <div className="absolute top-1/4 left-0 right-0 h-px bg-teal-400"></div>
                    <div className="absolute top-2/4 left-0 right-0 h-px bg-amber-600"></div>
                    <div className="absolute top-3/4 left-0 right-0 h-px bg-red-500"></div>
                    <div className="absolute bottom-0 left-0 right-0 h-px bg-white"></div>

                    {/* Subject Lines */}
                    <div className="absolute inset-x-0 bottom-0 top-0 flex justify-around">
                      {subjects.map((subject, index) => {
                        // Calculate percentage for display (0-100)
                        const displayPercentage = (subject.marks / subject.total) * 100

                        return (
                          <div key={index} className="flex flex-col items-center relative h-full">
                            <div
                              className="absolute bottom-0 w-px bg-white h-full"
                              style={{ height: `${displayPercentage}%` }}
                            ></div>
                            <div className="absolute" style={{ bottom: `calc(${displayPercentage}% - 3px)` }}>
                              <div className="w-3 h-3 bg-white rounded-full -ml-1.5"></div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>

                {/* Subject Labels */}
                <div className="bg-black text-center py-3">
                  <div className="flex justify-around pl-12 pr-2">
                    {subjects.map((subject, index) => (
                      <div key={index} className="text-white text-xs">
                        {subject.subject.substring(0, 3)}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Performance Indicators */}
                <div className="bg-black py-4 border-t border-gray-800">
                  <div className="flex justify-between px-8">
                    <div className="flex flex-col items-center">
                      <div className="w-16 h-1 bg-red-500 mb-1"></div>
                      <span className="text-white text-xs">Fail</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="w-16 h-1 bg-amber-500 mb-1"></div>
                      <span className="text-white text-xs">Need To Improve</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="w-16 h-1 bg-teal-400 mb-1"></div>
                      <span className="text-white text-xs">Good</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="w-16 h-1 bg-yellow-400 mb-1"></div>
                      <span className="text-white text-xs">Excellent</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Stats Boxes */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Left Column - Star and Focus Subjects */}
              <div className="space-y-4 max-w-full sm:max-w-[210px] col-span-1">
                {/* Star Subjects */}
                <div className="border-yellow-500 border-2 rounded-xl overflow-hidden h-[140px] flex flex-col">
                  <div className="bg-gradient-to-br from-yellow-900/40 to-yellow-800/20 p-5 text-center flex-grow flex flex-col justify-center">
                    <div className="flex items-center justify-center gap-2 mb-5">
                      <h3 className="text-white font-medium text-base">Star Subjects</h3>
                      <span className="text-yellow-400 text-2xl">★</span>
                    </div>
                    <div className="text-yellow-400 font-medium text-xl text-center">{starSubject}</div>
                  </div>
                </div>

                {/* Focus Subjects */}
                <div className="border-purple-500 border-2 rounded-xl overflow-hidden h-[140px] flex flex-col">
                  <div className="bg-gradient-to-br from-purple-900/40 to-purple-800/20 p-5 text-center flex-grow flex flex-col justify-center">
                    <div className="flex items-center justify-center gap-2 mb-5">
                      <h3 className="text-white font-medium text-base">Focus Subjects</h3>
                      <span className="text-purple-400 text-2xl">◉</span>
                    </div>
                    <div className="text-purple-400 font-medium text-xl text-center">{focusSubject}</div>
                  </div>
                </div>
              </div>

              {/* Right Column - Test Progress */}
              <div className="border-gray-700 border rounded-xl overflow-hidden col-span-1 sm:col-span-2 h-[290px]">
                <div className="bg-gradient-to-br from-gray-800 to-gray-900 p-6 h-full flex flex-col justify-center">
                  <div className="space-y-5">
                    {progressByExam.map((item, index) => (
                      <TestProgress key={index} label={item.exam} value={item.percentage} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Conditions */}
        <div className="mt-4 text-gray-300 text-xs sm:text-sm space-y-1 px-2">
          <p className="text-center">
            Star Subject Condition : Highest Of All Subjects && Subject Should Be Greater Than 50%
          </p>
          <p className="text-center">Focus Subject Condition : All Failed Subjects Or Lowest Of All Subjects</p>
        </div>
      </div>
    </div>
  )
}

function TestProgress({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-2">
      <div className="text-xs text-white font-medium">
        <span>{label}</span>
      </div>
      <div className="flex items-center gap-3">
        <Progress value={value} className="h-3 bg-gray-700 flex-grow" indicatorClassName="bg-blue-300" />
        <span className="text-sm text-white w-8 text-right font-medium">{value}%</span>
      </div>
    </div>
  )
}
