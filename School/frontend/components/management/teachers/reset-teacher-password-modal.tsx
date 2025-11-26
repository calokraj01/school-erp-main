"use client"

import type React from "react"
import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import TeacherService, { type TeacherProfile } from "@/lib/api/teacher-service"
import { useToast } from "@/components/ui/use-toast"
import { cn } from "@/lib/utils"
import { Eye, EyeOff, KeyRound } from "lucide-react"

interface ResetTeacherPasswordModalProps {
  isOpen: boolean
  onClose: () => void
  teacher: TeacherProfile | null
  onSuccess: () => void
}

export default function ResetTeacherPasswordModal({
  isOpen,
  onClose,
  teacher,
  onSuccess,
}: ResetTeacherPasswordModalProps) {
  const [newPassword, setNewPassword] = useState("")
  const [confirmNewPassword, setConfirmNewPassword] = useState("")
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const { toast } = useToast()

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}
    if (!newPassword) newErrors.newPassword = "New password is required."
    else if (newPassword.length < 6) newErrors.newPassword = "Password must be at least 6 characters."
    if (!confirmNewPassword) newErrors.confirmNewPassword = "Confirm new password is required."
    else if (newPassword !== confirmNewPassword) newErrors.confirmNewPassword = "Passwords do not match."
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!teacher || !validateForm()) {
      if (teacher)
        toast({ variant: "destructive", title: "Validation Error", description: "Please correct the errors." })
      return
    }
    setIsLoading(true)
    try {
      await TeacherService.resetTeacherPassword(teacher.teacherid, newPassword)
      toast({
        title: "Success",
        description: `Password for ${teacher.name} has been reset.`,
        className: "bg-green-500 text-white",
      })
      onSuccess()
      onClose()
    } catch (error: any) {
      console.error("Failed to reset password", error)
      const errorMsg = error.response?.data?.detail || "Could not reset password. Please try again."
      toast({ variant: "destructive", title: "Error", description: errorMsg })
    } finally {
      setIsLoading(false)
      setNewPassword("")
      setConfirmNewPassword("")
      setShowNewPassword(false)
      setShowConfirmNewPassword(false)
    }
  }

  if (!teacher) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-gray-800 border-gray-700 text-white">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <KeyRound className="mr-2 h-5 w-5 text-teal-400" />
            Reset Password for {teacher.name} (ID: {teacher.teacherid})
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="relative">
            <Label htmlFor="newPassword">
              New Password <span className="text-red-500">*</span>
            </Label>
            <Input
              id="newPassword"
              type={showNewPassword ? "text" : "password"}
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value)
                if (errors.newPassword) setErrors((prev) => ({ ...prev, newPassword: "" }))
              }}
              className={cn("mt-1 text-black pr-10", errors.newPassword && "border-red-500")}
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-1 top-7 text-black hover:bg-gray-200"
              onClick={() => setShowNewPassword(!showNewPassword)}
            >
              {" "}
              {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}{" "}
            </Button>
            <p className="text-xs text-gray-400 mt-1">Min. 6 characters.</p>
            {errors.newPassword && <p className="text-xs text-red-400 mt-1">{errors.newPassword}</p>}
          </div>
          <div className="relative">
            <Label htmlFor="confirmNewPassword">
              Confirm New Password <span className="text-red-500">*</span>
            </Label>
            <Input
              id="confirmNewPassword"
              type={showConfirmNewPassword ? "text" : "password"}
              value={confirmNewPassword}
              onChange={(e) => {
                setConfirmNewPassword(e.target.value)
                if (errors.confirmNewPassword) setErrors((prev) => ({ ...prev, confirmNewPassword: "" }))
              }}
              className={cn("mt-1 text-black pr-10", errors.confirmNewPassword && "border-red-500")}
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-1 top-7 text-black hover:bg-gray-200"
              onClick={() => setShowConfirmNewPassword(!showConfirmNewPassword)}
            >
              {" "}
              {showConfirmNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}{" "}
            </Button>
            {errors.confirmNewPassword && <p className="text-xs text-red-400 mt-1">{errors.confirmNewPassword}</p>}
          </div>
          <DialogFooter className="mt-6">
            <DialogClose asChild>
              <Button type="button" variant="destructive" onClick={onClose}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isLoading} className="bg-teal-600 hover:bg-teal-700">
              {isLoading ? "Resetting..." : "Reset Password"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
