import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import { Chart, registerables, type ChartConfiguration } from "chart.js"
import type { Student } from "@/lib/api/student-service"
import type { TeacherProfile } from "@/lib/api/teacher-service"

Chart.register(...registerables)

interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDF
}

const SCHOOL_NAME = "Springfield Academy"
const SCHOOL_LOGO_URL = "/placeholder.svg?width=150&height=50"

async function addLogo(doc: jsPDF, logoUrl: string) {
  try {
    const response = await fetch(logoUrl)
    const blob = await response.blob()
    const reader = new FileReader()
    await new Promise<void>((resolve, reject) => {
      reader.onloadend = () => {
        doc.addImage(reader.result as string, "PNG", 15, 10, 50, 16)
        resolve()
      }
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
  } catch (error) {
    console.error("Error loading logo for PDF:", error)
    doc.text("School Logo", 15, 20)
  }
}

function addHeader(doc: jsPDFWithAutoTable, title: string) {
  doc.setFontSize(18)
  doc.setFont("helvetica", "bold")
  doc.text(SCHOOL_NAME, doc.internal.pageSize.getWidth() / 2, 20, { align: "center" })
  doc.setFontSize(14)
  doc.setFont("helvetica", "normal")
  doc.text(title, doc.internal.pageSize.getWidth() / 2, 30, { align: "center" })
  doc.setLineWidth(0.5)
  doc.line(15, 35, doc.internal.pageSize.getWidth() - 15, 35)
}

function addFooter(doc: jsPDFWithAutoTable) {
  const pageCount = doc.internal.pages.length - 1
  doc.setFontSize(8)
  doc.setFont("helvetica", "italic")
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.text(
      `Page ${i} of ${pageCount}`,
      doc.internal.pageSize.getWidth() / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: "center" },
    )
    doc.text(
      `Generated on: ${new Date().toLocaleDateString()}`,
      doc.internal.pageSize.getWidth() - 15,
      doc.internal.pageSize.getHeight() - 10,
      { align: "right" },
    )
  }
}

async function renderChartToImage(
  chartConfig: ChartConfiguration,
  chartIdentifier: string,
  timeoutMs = 5000, // Increased timeout slightly
): Promise<string> {
  console.log(`[${chartIdentifier}] Rendering chart. Config data:`, JSON.stringify(chartConfig.data))
  console.log(`[${chartIdentifier}] Config options:`, JSON.stringify(chartConfig.options))

  return new Promise(async (resolvePromise, rejectPromise) => {
    const timeoutId = setTimeout(() => {
      console.warn(`[${chartIdentifier}] Chart rendering timed out after ${timeoutMs}ms`)
      chart?.destroy()
      rejectPromise(new Error(`[${chartIdentifier}] Chart rendering timed out`))
    }, timeoutMs)

    let chart: Chart | null = null

    try {
      const offscreenCanvas = document.createElement("canvas")
      const canvasWidth = 600
      const canvasHeight = 400
      offscreenCanvas.width = canvasWidth
      offscreenCanvas.height = canvasHeight

      const ctx = offscreenCanvas.getContext("2d")
      if (!ctx) {
        clearTimeout(timeoutId)
        rejectPromise(new Error(`[${chartIdentifier}] Failed to get 2D context`))
        return
      }

      // Explicitly set animation to false for debugging
      if (chartConfig.options === undefined) chartConfig.options = {}
      chartConfig.options.animation = false
      chartConfig.options.responsive = true // Keep responsive true for canvas rendering
      chartConfig.options.maintainAspectRatio = false // Usually good for offscreen

      chartConfig.options.plugins = chartConfig.options.plugins || {}

      console.log(`[${chartIdentifier}] Final chart config before new Chart():`, JSON.stringify(chartConfig))
      chart = new Chart(ctx, chartConfig)

      // Short delay to allow canvas to paint, especially with animations off
      await new Promise<void>((resolve) => setTimeout(resolve, 150))

      const image = offscreenCanvas.toDataURL("image/png")
      console.log(
        `[${chartIdentifier}] Generated image data URL (length: ${image.length}, starts with: ${image.substring(0, 30)})`,
      )

      if (!image || image === "data:," || image.length < 100) {
        // Added length check
        clearTimeout(timeoutId)
        chart?.destroy()
        rejectPromise(
          new Error(
            `[${chartIdentifier}] Generated empty or invalid image data URL (data: '${image.substring(0, 30)}')`,
          ),
        )
        return
      }

      chart?.destroy()
      clearTimeout(timeoutId)
      resolvePromise(image)
    } catch (error: any) {
      // Catch specific error type
      clearTimeout(timeoutId)
      console.error(`[${chartIdentifier}] Error in renderChartToImage:`, error.message, error.stack)
      chart?.destroy()
      rejectPromise(new Error(`[${chartIdentifier}] Exception in renderChartToImage: ${error.message}`))
    }
  })
}

export async function generateStudentPdfReport(student: Student, performance: any) {
  const doc = new jsPDF("p", "mm", "a4") as jsPDFWithAutoTable
  addHeader(doc, `Student Report - ${student.name}`)
  let yPos = 45

  doc.setFontSize(12)
  doc.setFont("helvetica", "bold")
  doc.text("Student Details", 15, yPos)
  yPos += 7

  const studentDetails = [
    ["Student ID", student.studentid, "Class", student.class_],
    ["Roll No", student.rollno.toString(), "Joining Year", student.joiningyear.toString()],
    ["Gender", student.gender, "Date of Birth", student.dob ? new Date(student.dob).toLocaleDateString() : "N/A"],
    ["Parent Name", student.parentname || "N/A", "Bus Facility", student.bus ? "Yes" : "No"],
    [
      "Address",
      `${student.address || ""}, ${student.city || ""}, ${student.state || ""} - ${student.pincode || ""}`.replace(
        / ,|^, |,$/g,
        "",
      ) || "N/A",
      "",
      "",
    ],
  ]
  autoTable(doc, {
    startY: yPos,
    body: studentDetails,
    theme: "grid",
    styles: { fontSize: 9, cellPadding: 1.5 },
    columnStyles: {
      0: { fontStyle: "bold", cellWidth: 30 },
      1: { cellWidth: 60 },
      2: { fontStyle: "bold", cellWidth: 30 },
      3: { cellWidth: "auto" },
    },
    didParseCell: (data) => {
      if (data.row.index === studentDetails.length - 1 && data.column.index === 1) {
        data.cell.styles.minCellWidth = 100
      }
    },
  })
  yPos = (doc as any).lastAutoTable.finalY + 10

  doc.setFontSize(12)
  doc.setFont("helvetica", "bold")
  doc.text("Academic Performance", 15, yPos)
  yPos += 7

  const academicData = [
    ["Exam", "Total Marks", "Percentage"],
    [
      "Quarterly",
      performance.academic_performance?.quarterly?.total_marks ?? "N/A",
      `${performance.academic_performance?.quarterly?.percentage ?? "N/A"}%`,
    ],
    [
      "Half-Yearly",
      performance.academic_performance?.half_yearly?.total_marks ?? "N/A",
      `${performance.academic_performance?.half_yearly?.percentage ?? "N/A"}%`,
    ],
    [
      "Annual",
      performance.academic_performance?.annual?.total_marks ?? "N/A",
      `${performance.academic_performance?.annual?.percentage ?? "N/A"}%`,
    ],
  ]
  autoTable(doc, { startY: yPos, head: [academicData[0]], body: academicData.slice(1), theme: "striped" })
  yPos = (doc as any).lastAutoTable.finalY + 10

  if (
    performance.attendance ||
    (performance.subject_performance && Object.keys(performance.subject_performance).length > 0)
  ) {
    doc.addPage()
    yPos = 20
    addHeader(doc, `Student Report - ${student.name} (Page 2)`)
    yPos = 45
  }

  let chartXPos = 15
  const chartRenderWidth = 85
  const chartRenderHeight = 60

  if (performance.attendance) {
    doc.setFontSize(12)
    doc.setFont("helvetica", "bold")
    doc.text("Attendance Overview", chartXPos, yPos)
    yPos += 7

    const attendanceChartConfig: ChartConfiguration = {
      type: "doughnut",
      data: {
        labels: ["Present Sessions", "Absent Sessions"],
        datasets: [
          {
            data: [
              (performance.attendance.morning_present || 0) + (performance.attendance.noon_present || 0),
              performance.attendance.total_days * 2 -
                ((performance.attendance.morning_present || 0) + (performance.attendance.noon_present || 0)),
            ],
            backgroundColor: ["#4CAF50", "#F44336"],
          },
        ],
      },
      options: {
        // responsive: true, // Already handled by renderChartToImage defaults
        // maintainAspectRatio: false,
        plugins: {
          legend: { position: "top" },
          title: { display: true, text: "Attendance Distribution" },
        },
      },
    }
    try {
      const chartImage = await renderChartToImage(attendanceChartConfig, "StudentAttendanceChart")
      doc.addImage(chartImage, "PNG", chartXPos, yPos, chartRenderWidth, chartRenderHeight)
      chartXPos += chartRenderWidth + 10
    } catch (e: any) {
      console.error("Error rendering student attendance chart:", e.message)
      doc.text(`Error: Student Attendance Chart (${e.message.substring(0, 30)})`, chartXPos, yPos)
      yPos += 10
    }
  }

  if (performance.subject_performance && Object.keys(performance.subject_performance).length > 0) {
    if (!performance.attendance) chartXPos = 15
    const subjectTitleY = performance.attendance ? yPos - 7 : yPos
    doc.setFontSize(12)
    doc.setFont("helvetica", "bold")
    doc.text("Average Marks by Subject", chartXPos, subjectTitleY)
    const subjectImageY = performance.attendance ? yPos : yPos + 7

    const subjectLabels = Object.keys(performance.subject_performance)
    const subjectAverages = subjectLabels.map((subject) => performance.subject_performance[subject].average || 0)

    const subjectChartConfig: ChartConfiguration = {
      type: "bar",
      data: {
        labels: subjectLabels,
        datasets: [{ label: "Average Marks", data: subjectAverages, backgroundColor: "#3B82F6" }],
      },
      options: {
        // responsive: true,
        // maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          title: { display: true, text: "Avg. Marks" },
        },
        scales: { y: { beginAtZero: true, max: 100 } },
      },
    }
    try {
      const chartImage = await renderChartToImage(subjectChartConfig, "StudentSubjectChart")
      doc.addImage(chartImage, "PNG", chartXPos, subjectImageY, chartRenderWidth, chartRenderHeight)
    } catch (e: any) {
      console.error("Error rendering student subject performance chart:", e.message)
      doc.text(`Error: Student Subject Chart (${e.message.substring(0, 30)})`, chartXPos, subjectImageY)
    }
  }

  addFooter(doc)
  doc.save(`Student_Report_${student.studentid}_${student.name.replace(/\s/g, "_")}.pdf`)
}

interface TeacherClassPerformance {
  className: string
  subject: string
  passPercentage: number
  totalStudents: number
  studentsPassed: number
}

export async function generateTeacherPdfReport(teacher: TeacherProfile, analyticsData?: TeacherClassPerformance[]) {
  const doc = new jsPDF("p", "mm", "a4") as jsPDFWithAutoTable
  addHeader(doc, `Teacher Report - ${teacher.name}`)
  let yPos = 45

  doc.setFontSize(12)
  doc.setFont("helvetica", "bold")
  doc.text("Teacher Details", 15, yPos)
  yPos += 7

  const teacherDetailsData = [
    ["Teacher ID", teacher.teacherid, "Main Subject", teacher.subject],
    ["Email", teacher.email, "Phone", teacher.phone],
    ["Gender", teacher.gender, "Joining Year", teacher.joiningyear.toString()],
    ["Class Teacher Of", teacher.classteacherofsection || "N/A", "Blood Group", teacher.bloodgroup || "N/A"],
    [
      "Address",
      `${teacher.address || ""}, ${teacher.city || ""}, ${teacher.state || ""} - ${teacher.pincode || ""}`.replace(
        / ,|^, |,$/g,
        "",
      ) || "N/A",
      "",
      "",
    ],
  ]
  autoTable(doc, {
    startY: yPos,
    body: teacherDetailsData,
    theme: "grid",
    styles: { fontSize: 9, cellPadding: 1.5 },
    columnStyles: {
      0: { fontStyle: "bold", cellWidth: 35 },
      1: { cellWidth: 55 },
      2: { fontStyle: "bold", cellWidth: 35 },
      3: { cellWidth: "auto" },
    },
  })
  yPos = (doc as any).lastAutoTable.finalY + 10

  doc.setFontSize(12)
  doc.setFont("helvetica", "bold")
  doc.text("Class Performance Analytics (Sample)", 15, yPos)
  yPos += 7
  doc.setFontSize(9)
  doc.setFont("helvetica", "italic")
  doc.text("Note: Backend endpoint required for actual pass percentage data.", 15, yPos)
  yPos += 7

  // const displayAnalyticsData = analyticsData || [
  //   { className: "10A", subject: "Maths", passPercentage: 75, totalStudents: 40, studentsPassed: 30 },
  //   { className: "10B", subject: "Maths", passPercentage: 82, totalStudents: 38, studentsPassed: 31 },
  //   { className: "9A", subject: "Science", passPercentage: 60, totalStudents: 42, studentsPassed: 25 },
  // ]

  // if (displayAnalyticsData.length > 0) { // Keep this check for when you use real data
  const pdfChartImageWidth = 180
  const pdfChartImageHeight = 100 // Adjusted for a potentially taller chart

  // ULTRA-SIMPLIFIED CHART CONFIG FOR DEBUGGING
  const performanceChartConfig: ChartConfiguration = {
    type: "bar", // Simplest bar chart
    data: {
      labels: ["Test A", "Test B", "Test C"], // Hardcoded simple labels
      datasets: [
        {
          label: "Sample Data",
          data: [10, 20, 15], // Hardcoded simple data
          backgroundColor: "rgba(75, 192, 192, 0.6)", // Simple color
        },
      ],
    },
    options: {
      // Minimal options
      scales: {
        y: {
          beginAtZero: true,
        },
      },
      plugins: {
        title: {
          display: true,
          text: "Simplified Teacher Chart",
        },
      },
    },
  }
  try {
    console.log("Attempting to render ULTRA-SIMPLIFIED teacher performance chart...")
    const chartImage = await renderChartToImage(performanceChartConfig, "TeacherPerformanceChartSimplified")
    doc.addImage(chartImage, "PNG", 15, yPos, pdfChartImageWidth, pdfChartImageHeight)
    yPos += pdfChartImageHeight + 10
    console.log("ULTRA-SIMPLIFIED Teacher performance chart added to PDF.")
  } catch (e: any) {
    console.error("Error rendering ULTRA-SIMPLIFIED teacher performance chart for PDF:", e.message, e.stack)
    doc.setFontSize(10)
    doc.setTextColor(255, 0, 0)
    doc.text(`Error (Simplified Chart): ${e.message ? e.message.substring(0, 100) : "Unknown chart error"}`, 15, yPos)
    doc.setTextColor(0, 0, 0)
    yPos += 10
  }

  // The original autoTable for teacher analytics data can remain,
  // it will just use the sample data if the chart fails.
  const displayAnalyticsDataForTable = analyticsData || [
    { className: "10A", subject: "Maths", passPercentage: 75, totalStudents: 40, studentsPassed: 30 },
    { className: "10B", subject: "Maths", passPercentage: 82, totalStudents: 38, studentsPassed: 31 },
    { className: "9A", subject: "Science", passPercentage: 60, totalStudents: 42, studentsPassed: 25 },
  ]
  if (displayAnalyticsDataForTable.length > 0) {
    autoTable(doc, {
      startY: yPos,
      head: [["Class", "Subject", "Total Students", "Students Passed", "Pass Percentage"]],
      body: displayAnalyticsDataForTable.map((d) => [
        d.className,
        d.subject,
        d.totalStudents,
        d.studentsPassed,
        `${d.passPercentage}%`,
      ]),
      theme: "striped",
      styles: { fontSize: 9 },
    })
    yPos = (doc as any).lastAutoTable.finalY + 10
  }
  //   } else { // From original if (displayAnalyticsData.length > 0)
  //     doc.setFontSize(10)
  //     doc.text("No class performance data available to display.", 15, yPos)
  //     yPos += 10
  //   }

  addFooter(doc)
  doc.save(`Teacher_Report_${teacher.teacherid}_${teacher.name.replace(/\s/g, "_")}.pdf`)
}
