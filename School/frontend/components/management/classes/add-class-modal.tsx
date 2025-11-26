// New file: components/management/classes/add-class-modal.tsx
"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose, // Added for explicit close
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import ClassService from "@/lib/api/class-service"
import type { TeacherBasicInfo, ClassCreatePayload } from "@/schemas/class-management-types"

interface AddClassModalProps {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  onClassAdded: () => void // Callback to refresh class list
}

export default function AddClassModal({ isOpen, onOpenChange, onClassAdded }: AddClassModalProps) {
  const [className, setClassName] = useState("")
  const [studentCount, setStudentCount] = useState<string>("")
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | undefined>(undefined)
  const [availableTeachers, setAvailableTeachers] = useState<TeacherBasicInfo[]>([])
  const [isLoadingTeachers, setIsLoadingTeachers] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (isOpen) {
      const fetchTeachers = async () => {
        setIsLoadingTeachers(true)
        try {
          const teachers = await ClassService.getAvailableClassTeachers()
          setAvailableTeachers(teachers)
        } catch (error) {
          toast.error("Failed to load available teachers.")
        } finally {
          setIsLoadingTeachers(false)
        }
      }
      fetchTeachers()
      // Reset form fields when modal opens
      setClassName("")
      setStudentCount("")
      setSelectedTeacherId(undefined)
    }
  }, [isOpen])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!className.trim()) {
      toast.error("Class Name is required.")
      return
    }
    setIsSubmitting(true)
    const payload: ClassCreatePayload = {
      class_name: className.trim(),
      student_count: studentCount ? Number.parseInt(studentCount, 10) : null,
      class_teacher_id: selectedTeacherId || null,
    }

    try {
      const response = await ClassService.createClass(payload)
      toast.success(response.message || `Class '${response.class_name}' created successfully!`)
      onClassAdded()
      onOpenChange(false) // Close modal on success
    } catch (error: any) {
      toast.error(error.response?.data?.detail || "Failed to create class.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] bg-gray-800 border-gray-700 text-white">
        <DialogHeader>
          <DialogTitle className="text-teal-400">Add New Class</DialogTitle>
          <DialogDescription>Enter the details for the new class.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="className" className="text-right col-span-1">
                Class Name
              </Label>
              <Input
                id="className"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="col-span-3 bg-gray-700 border-gray-600 focus:ring-teal-500"
                required
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="studentCount" className="text-right col-span-1">
                Student Count
              </Label>
              <Input
                id="studentCount"
                type="number"
                value={studentCount}
                onChange={(e) => setStudentCount(e.target.value)}
                className="col-span-3 bg-gray-700 border-gray-600 focus:ring-teal-500"
                min="0"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="classTeacher" className="text-right col-span-1">
                Class Teacher
              </Label>
              <Select value={selectedTeacherId} onValueChange={setSelectedTeacherId}>
                <SelectTrigger className="col-span-3 bg-gray-700 border-gray-600 focus:ring-teal-500">
                  <SelectValue placeholder={isLoadingTeachers ? "Loading..." : "Select a teacher (Optional)"} />
                </SelectTrigger>
                <SelectContent className="bg-gray-700 text-white border-gray-600">
                  <SelectItem value="none">-- No Class Teacher --</SelectItem>
                  {availableTeachers.map((teacher) => (
                    <SelectItem key={teacher.teacherid} value={teacher.teacherid}>
                      {teacher.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" className="text-gray-300 hover:bg-gray-700">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" className="bg-teal-500 hover:bg-teal-600" disabled={isSubmitting}>
              {isSubmitting ? "Adding..." : "Add Class"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
