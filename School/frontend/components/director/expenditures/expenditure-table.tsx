"use client"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import type { Expenditure } from "@/schemas/expenditure-types"
import { format } from "date-fns"
import { Trash2, Loader2 } from "lucide-react"
import { useState } from "react"
import { expenditureService } from "@/lib/api/expenditure-service"

interface ExpenditureTableProps {
  expenditures: Expenditure[]
  onExpenditureUpdated: () => void
  isLoading: boolean
}

const formatCurrency = (amount: number) => {
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

const formatDateSafely = (dateInput: string | Date | undefined | null, fallback = "N/A"): string => {
  if (!dateInput) return fallback
  try {
    const dateObj = new Date(dateInput)
    if (isNaN(dateObj.getTime())) {
      return fallback
    }
    return format(dateObj, "MMM d, yyyy")
  } catch (error) {
    console.error("Error formatting date:", dateInput, error)
    return fallback
  }
}

// Extract name from createdby field
const extractCreatedByName = (createdby: string | null | undefined): string => {
  if (!createdby) return "Unknown"

  // Handle both management (M00001) and director (D00001) formats
  const match = createdby.match(/^[MD]\d+(.+)$/)
  if (match && match[1]) {
    // Add spaces before capital letters to make it readable
    return match[1].replace(/([A-Z])/g, " $1").trim()
  }
  return createdby
}

export function ExpenditureTable({ expenditures, onExpenditureUpdated, isLoading }: ExpenditureTableProps) {
  const [isDeletingId, setIsDeletingId] = useState<number | null>(null)

  const handleDelete = async (id: number) => {
    if (window.confirm("Are you sure you want to delete this expenditure?")) {
      setIsDeletingId(id)
      try {
        await expenditureService.deleteExpenditure(id)
        onExpenditureUpdated()
      } catch (error) {
        console.error("Error deleting expenditure:", error)
      } finally {
        setIsDeletingId(null)
      }
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-2 p-4">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    )
  }

  if (!expenditures || expenditures.length === 0) {
    return (
      <div className="flex items-center justify-center h-40 text-muted-foreground">No expenditures recorded yet.</div>
    )
  }

  return (
    <ScrollArea className="h-full w-full">
      <Table>
        <TableHeader className="sticky top-0 bg-background z-10">
          <TableRow>
            <TableHead className="min-w-[200px]">Reason</TableHead>
            <TableHead className="text-right min-w-[120px]">Amount</TableHead>
            <TableHead className="min-w-[120px]">Date</TableHead>
            <TableHead className="min-w-[120px]">Created By</TableHead>
            <TableHead className="min-w-[120px]">Recorded On</TableHead>
            <TableHead className="text-center min-w-[100px]">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {expenditures.map((exp) => (
            <TableRow key={exp.id}>
              <TableCell className="font-medium truncate max-w-[200px]" title={exp.reason}>
                {exp.reason}
              </TableCell>
              <TableCell className="text-right">{formatCurrency(exp.amount)}</TableCell>
              <TableCell>{formatDateSafely(exp.date)}</TableCell>
              <TableCell className="truncate max-w-[120px]" title={extractCreatedByName(exp.createdby)}>
                {extractCreatedByName(exp.createdby)}
              </TableCell>
              <TableCell>{formatDateSafely(exp.created_timestamp)}</TableCell>
              <TableCell className="text-center space-x-1">
                <Button
                  variant="destructive"
                  size="icon"
                  onClick={() => handleDelete(exp.id)}
                  disabled={isDeletingId === exp.id}
                  className="h-7 w-7"
                >
                  {isDeletingId === exp.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  <span className="sr-only">Delete</span>
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  )
}
