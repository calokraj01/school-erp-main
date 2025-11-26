"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Edit, Trash2, Loader2, Search } from "lucide-react"
import { format } from "date-fns"
import type { Expenditure } from "@/schemas/expenditure-types"

interface ExpenditureTableProps {
  expenditures: Expenditure[]
  onEdit: (expenditure: Expenditure) => void
  onDelete: (id: number) => Promise<void>
  isLoading?: boolean
  isDeletingId: number | null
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

export function ExpenditureTable({
  expenditures,
  onEdit,
  onDelete,
  isLoading = false,
  isDeletingId,
}: ExpenditureTableProps) {
  const [searchTerm, setSearchTerm] = useState("")

  // Filter expenditures based on search term
  const filteredExpenditures = expenditures.filter(
    (exp) =>
      exp.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exp.amount.toString().includes(searchTerm) ||
      (exp.date && exp.date.includes(searchTerm)) ||
      (exp.createdby && exp.createdby.toLowerCase().includes(searchTerm.toLowerCase())),
  )

  // Extract creator name from createdby field
  const getCreatorName = (createdby: string | null | undefined): string => {
    console.log("Processing createdby:", createdby, "Type:", typeof createdby)

    if (!createdby || createdby === "null" || createdby === null) {
      return "Unknown"
    }

    // Handle different formats
    // Format 1: "M00001TestUser" -> "Test User"
    const match1 = createdby.match(/^M\d{5}(.+)$/)
    if (match1 && match1[1]) {
      // Insert spaces before capital letters
      return match1[1].replace(/([A-Z])/g, " $1").trim()
    }

    // Format 2: "M00001 Test User" -> "Test User"
    const match2 = createdby.match(/^M\d{5}\s+(.+)$/)
    if (match2 && match2[1]) {
      return match2[1]
    }

    // If no pattern matches, return as is
    return createdby
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search expenditures..."
          className="pl-8"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {filteredExpenditures.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          {searchTerm ? "No matching expenditures found." : "No expenditures recorded yet."}
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Created By</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredExpenditures.map((expenditure) => (
                <TableRow key={expenditure.id}>
                  <TableCell>{format(new Date(expenditure.date), "dd MMM yyyy")}</TableCell>
                  <TableCell className="font-medium">{expenditure.reason}</TableCell>
                  <TableCell className="text-right">₹{expenditure.amount.toFixed(2)}</TableCell>
                  <TableCell>
                    <span title={`Raw value: ${expenditure.createdby}`}>{getCreatorName(expenditure.createdby)}</span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="icon" onClick={() => onEdit(expenditure)} title="Edit">
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => onDelete(expenditure.id)}
                        disabled={isDeletingId === expenditure.id}
                        title="Delete"
                      >
                        {isDeletingId === expenditure.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4 text-destructive" />
                        )}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
