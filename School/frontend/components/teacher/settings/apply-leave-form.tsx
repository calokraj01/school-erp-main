"use client"

import type React from "react"

import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import LeaveService, { type LeaveApplicationPayload } from "@/lib/api/leave-service"
import { toast } from "sonner"
import { AlertCircle } from "lucide-react"
import { format, differenceInDays, addDays, isValid, parseISO } from "date-fns"
// Removed Popover, Calendar, CalendarIcon, cn imports

interface ApplyLeaveFormProps {
  onLeaveApplied?: () => void
}

export default function ApplyLeaveForm({ onLeaveApplied }: ApplyLeaveFormProps) {
  const [formData, setFormData] = useState<LeaveApplicationPayload>({
    numberofdays: 1,
    detaileddescription: "",
    fromdate: "", // Expects "yyyy-MM-dd"
    todate: "", // Expects "yyyy-MM-dd"
  })
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<keyof LeaveApplicationPayload | "general", string>>>({})

  const handleDateInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target // value will be "yyyy-MM-dd"
    const newFormData = { ...formData, [name]: value }

    if (name === "fromdate" && newFormData.todate) {
      const from = parseISO(value)
      const to = parseISO(newFormData.todate)
      if (isValid(from) && isValid(to) && from <= to) {
        newFormData.numberofdays = differenceInDays(to, from) + 1
      } else {
        newFormData.numberofdays = 1
      }
    } else if (name === "todate" && newFormData.fromdate) {
      const to = parseISO(value)
      const from = parseISO(newFormData.fromdate)
      if (isValid(from) && isValid(to) && from <= to) {
        newFormData.numberofdays = differenceInDays(to, from) + 1
      } else {
        newFormData.numberofdays = 1
      }
    } else if (name === "fromdate" && newFormData.numberofdays > 0) {
      const from = parseISO(value)
      if (isValid(from)) {
        const toDate = addDays(from, newFormData.numberofdays - 1)
        newFormData.todate = format(toDate, "yyyy-MM-dd")
      }
    }

    setFormData(newFormData)
    setErrors((prev) => ({ ...prev, [name]: undefined, general: undefined }))
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    const newFormData = { ...formData, [name]: name === "numberofdays" ? Number.parseInt(value, 10) || 1 : value }

    if (name === "numberofdays") {
      const days = Number.parseInt(value, 10) || 1
      if (days > 0 && formData.fromdate) {
        const from = parseISO(formData.fromdate)
        if (isValid(from)) {
          const toDate = addDays(from, days - 1)
          newFormData.todate = format(toDate, "yyyy-MM-dd")
        }
      }
    }

    setFormData(newFormData)
    setErrors((prev) => ({ ...prev, [name]: undefined, general: undefined }))
  }

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof LeaveApplicationPayload | "general", string>> = {}
    if (!formData.fromdate) newErrors.fromdate = "From date is required."
    if (!formData.todate) newErrors.todate = "To date is required."
    if (formData.numberofdays <= 0) newErrors.numberofdays = "Number of days must be at least 1."
    if (!formData.detaileddescription.trim()) newErrors.detaileddescription = "Detailed description is required."

    if (formData.fromdate && formData.todate) {
      const from = parseISO(formData.fromdate)
      const to = parseISO(formData.todate)
      if (!isValid(from)) newErrors.fromdate = "Invalid from date format."
      if (!isValid(to)) newErrors.todate = "Invalid to date format."
      if (isValid(from) && isValid(to)) {
        if (from > to) {
          newErrors.general = "From date cannot be after to date."
        } else {
          const calculatedDays = differenceInDays(to, from) + 1
          if (calculatedDays !== formData.numberofdays) {
            newErrors.numberofdays = `Number of days does not match the selected date range (${calculatedDays} days). Adjust dates or number of days.`
          }
        }
      }
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!validateForm()) {
      toast.error("Please correct the errors in the form.")
      return
    }
    setIsLoading(true)
    try {
      await LeaveService.applyForLeave(formData)
      toast.success("Leave application submitted successfully!")
      setFormData({
        numberofdays: 1,
        detaileddescription: "",
        fromdate: "",
        todate: "",
      })
      setErrors({})
      if (onLeaveApplied) {
        onLeaveApplied()
      }
    } catch (error: any) {
      console.error("Failed to submit leave application:", error)
      const errorMessage = error?.detail || error?.message || "Failed to submit leave application. Please try again."
      setErrors((prev) => ({ ...prev, general: errorMessage }))
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-lg mx-auto p-4 sm:p-6 bg-[#1e1e1e] rounded-lg shadow-md">
      {errors.general && (
        <div className="p-3 bg-red-500/20 border border-red-500/50 text-red-300 rounded-md flex items-center">
          <AlertCircle className="h-5 w-5 mr-2 text-red-400" />
          <span>{errors.general}</span>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="fromdate" className="text-gray-300">
            From Date
          </Label>
          <Input
            type="date"
            id="fromdate"
            name="fromdate"
            value={formData.fromdate}
            onChange={handleDateInputChange}
            className="bg-[#252525] border-[#444] text-white placeholder:text-gray-500 focus:ring-[#c33a62] focus:border-[#c33a62] [&::-webkit-calendar-picker-indicator]:invert"
          />
          {errors.fromdate && <p className="text-sm text-red-400">{errors.fromdate}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="todate" className="text-gray-300">
            To Date
          </Label>
          <Input
            type="date"
            id="todate"
            name="todate"
            value={formData.todate}
            onChange={handleDateInputChange}
            min={formData.fromdate} // Prevent selecting to-date before from-date
            className="bg-[#252525] border-[#444] text-white placeholder:text-gray-500 focus:ring-[#c33a62] focus:border-[#c33a62] [&::-webkit-calendar-picker-indicator]:invert"
          />
          {errors.todate && <p className="text-sm text-red-400">{errors.todate}</p>}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="numberofdays" className="text-gray-300">
          Number of Days
        </Label>
        <Input
          id="numberofdays"
          name="numberofdays"
          type="number"
          value={formData.numberofdays}
          onChange={handleInputChange}
          min="1"
          className="bg-[#252525] border-[#444] text-white placeholder:text-gray-500"
          placeholder="e.g., 5"
        />
        {errors.numberofdays && <p className="text-sm text-red-400">{errors.numberofdays}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="detaileddescription" className="text-gray-300">
          Detailed Description (Reason for Leave)
        </Label>
        <Textarea
          id="detaileddescription"
          name="detaileddescription"
          value={formData.detaileddescription}
          onChange={handleInputChange}
          rows={4}
          className="bg-[#252525] border-[#444] text-white placeholder:text-gray-500"
          placeholder="Please provide a detailed reason for your leave request..."
        />
        {errors.detaileddescription && <p className="text-sm text-red-400">{errors.detaileddescription}</p>}
      </div>

      <Button
        type="submit"
        className="w-full bg-[#c33a62] hover:bg-[#a02e4f] text-white py-3 text-base font-semibold transition-colors"
        disabled={isLoading}
      >
        {isLoading ? "Submitting..." : "Apply for Leave"}
      </Button>
    </form>
  )
}
