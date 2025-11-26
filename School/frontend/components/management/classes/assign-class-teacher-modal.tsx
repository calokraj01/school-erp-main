// New file: components/management/classes/assign-class-teacher-modal.tsx
"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import ClassService from "@/lib/api/class-service"
import type { TeacherBasicInfo, AssignClassTeacherPayload } from "@/schemas/class-management-types"
import type { ClassManagementSummary } from "@/schemas/class-timetable-types"

interface AssignClassTeacherModalProps {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  onClassTeacherAssigned: () => void
  targetClass: ClassManagementSummary | null
}

export default function AssignClassTeacherModal({
  isOpen,
  onOpenChange,
  onClassTeacherAssigned,
  targetClass,
}: AssignClassTeacherModalProps) {
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | undefined>(undefined)
  const [availableTeachers, setAvailableTeachers] = useState<TeacherBasicInfo[]>([])
  const [isLoadingTeachers, setIsLoadingTeachers] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (isOpen && targetClass) {
      const fetchTeachers = async () => {
        setIsLoadingTeachers(true)
        try {
          const teachers = await ClassService.getAvailableClassTeachers()
          const allOptions = [...teachers]

          // If the target class already has a class teacher, and that teacher is not in the "available" list
          // (meaning they are CT of THIS class), add them to the dropdown so they can be re-selected or seen.
          if (targetClass.class_teacher_id && targetClass.class_teacher_name) {
            const currentTeacherInList = teachers.find((t) => t.teacherid === targetClass.class_teacher_id)
            if (!currentTeacherInList) {
              allOptions.unshift({
                teacherid: targetClass.class_teacher_id,
                name: targetClass.class_teacher_name,
              })
            }
          }
          setAvailableTeachers(allOptions)
          setSelectedTeacherId(targetClass.class_teacher_id || "none")
        } catch (error) {
          toast.error("Failed to load available teachers.")
        } finally {
          setIsLoadingTeachers(false)
        }
      }
      fetchTeachers()
    } else {
      // Reset when modal closes or no target class
      setSelectedTeacherId(undefined)
      setAvailableTeachers([])
    }
  }, [isOpen, targetClass])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!targetClass) return
    if (!selectedTeacherId || selectedTeacherId === "none") {
      toast.error("Please select a teacher to assign.")
      return
    }

    setIsSubmitting(true)
    const payload: AssignClassTeacherPayload = {
      teacher_id: selectedTeacherId,
    }

    try {
      const response = await ClassService.assignClassTeacher(targetClass.class_name, payload)
      toast.success(response.message || `Class teacher updated for '${targetClass.class_name}'!`)
      onClassTeacherAssigned()
      onOpenChange(false)
    } catch (error: any) {
      toast.error(error.response?.data?.detail || "Failed to assign class teacher.")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!targetClass) return null

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] bg-gray-800 border-gray-700 text-white">
        <DialogHeader>
          <DialogTitle className="text-teal-400">
            Assign/Change Class Teacher for <span className="font-bold">{targetClass.class_name}</span>
          </DialogTitle>
          <DialogDescription>
            Select a teacher to be the class teacher for {targetClass.class_name}.
            {targetClass.class_teacher_name &&
              ` Currently: ${targetClass.class_teacher_name} (${targetClass.class_teacher_id})`}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <Select value={selectedTeacherId} onValueChange={setSelectedTeacherId}>
              <SelectTrigger className="w-full bg-gray-700 border-gray-600 focus:ring-teal-500">
                <SelectValue placeholder={isLoadingTeachers ? "Loading..." : "Select a teacher"} />
              </SelectTrigger>
              <SelectContent className="bg-gray-700 text-white border-gray-600">
                <SelectItem value="none">-- Select Teacher --</SelectItem>
                {availableTeachers.map((teacher) => (
                  <SelectItem key={teacher.teacherid} value={teacher.teacherid}>
                    {teacher.name} ({teacher.teacherid}) {/* Display name and ID */}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" className="text-gray-300 hover:bg-gray-700">
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="submit"
              className="bg-teal-500 hover:bg-teal-600"
              disabled={isSubmitting || !selectedTeacherId || selectedTeacherId === "none"}
            >
              {isSubmitting ? "Assigning..." : "Assign Teacher"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
