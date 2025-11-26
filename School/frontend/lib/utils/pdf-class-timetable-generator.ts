import jsPDF from "jspdf"
// Import autoTable from jspdf-autotable
import autoTable from "jspdf-autotable" // Changed this line
import type { ClassManagementSummary, FullClassTimetable, DayTimetableForPdf } from "./path-to-your-types" // Added import statements

// The declare module block is fine as is for TypeScript type awareness
declare module "jspdf" {
  interface jsPDF {
    autoTable: (options: any) => jsPDF
  }
}

const DAYS_OF_WEEK_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const MAX_PERIODS_FOR_PDF = 6

export async function generateClassTimetablePdf(
  classInfo: ClassManagementSummary,
  fullTimetable: FullClassTimetable,
): Promise<void> {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "pt",
    format: "a4",
  })

  const title = `Class Timetable: ${classInfo.class_name}`
  const classTeacherText = `Class Teacher: ${fullTimetable.class_teacher_name || "N/A"}`

  doc.setFontSize(18)
  doc.text(title, doc.internal.pageSize.getWidth() / 2, 40, { align: "center" })

  doc.setFontSize(12)
  doc.text(classTeacherText, doc.internal.pageSize.getWidth() / 2, 60, { align: "center" })

  const tableColumn = ["Day/Period"]
  for (let i = 1; i <= MAX_PERIODS_FOR_PDF; i++) {
    tableColumn.push(`Period ${i}`)
  }

  const tableRows: (string | { content: string; styles: any })[][] = []

  const timetableByDayMap = new Map<string, DayTimetableForPdf>()
  fullTimetable.timetable_by_day.forEach((dayData) => {
    timetableByDayMap.set(dayData.day_of_week, dayData)
  })

  DAYS_OF_WEEK_ORDER.forEach((day) => {
    const dayRow: (string | { content: string; styles: any })[] = [
      { content: day, styles: { fontStyle: "bold", fillColor: "#f0f0f0" } },
    ]
    const dayData = timetableByDayMap.get(day)

    for (let i = 1; i <= MAX_PERIODS_FOR_PDF; i++) {
      const periodSlot = dayData?.periods.find((p) => p.period_number === i)
      if (periodSlot) {
        let cellContent = periodSlot.subject_activity || "FREE"
        if (
          periodSlot.teacher_name &&
          periodSlot.subject_activity &&
          periodSlot.subject_activity.toUpperCase() !== "FREE"
        ) {
          cellContent += `\n(${periodSlot.teacher_name})`
        }
        dayRow.push(cellContent)
      } else {
        dayRow.push("N/A")
      }
    }
    tableRows.push(dayRow)
  })

  // Use the imported autoTable function directly, passing the doc instance
  autoTable(doc, {
    // Changed this line
    head: [tableColumn],
    body: tableRows,
    startY: 80,
    theme: "grid",
    headStyles: {
      fillColor: [41, 128, 185],
      textColor: 255,
      fontStyle: "bold",
      halign: "center",
    },
    columnStyles: {
      0: { fontStyle: "bold", halign: "center", cellWidth: 80 },
    },
    didParseCell: (data: any) => {
      if (data.column.index > 0) {
        data.cell.styles.halign = "center"
      }
      data.cell.styles.valign = "middle"
      if (typeof data.cell.raw === "string" && data.cell.raw.toUpperCase().includes("FREE")) {
        data.cell.styles.textColor = [150, 150, 150]
        data.cell.styles.fontStyle = "italic"
      }
    },
    rowPageBreak: "auto",
    bodyStyles: {
      minCellHeight: 30,
      fontSize: 9,
    },
  })

  doc.save(`${classInfo.class_name.replace(/\s+/g, "_")}_Timetable.pdf`)
}
