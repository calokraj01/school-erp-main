"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { toast, Toaster } from "sonner"
import { School, User, BookOpen, Bus } from "lucide-react"
import StudentService from "@/lib/api/student-service"
import ParentAuthService from "@/lib/api/parent-auth-service"

interface Student {
  studentid: string
  name: string
  class_: string // Fixed to match backend
  rollno: number // Fixed to match backend
  gender: string
  joiningyear: number // Fixed to match backend
  bus: boolean
  bloodgroup?: string
  dob?: string
  parentname?: string
}

export default function WardSelectionPage() {
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const parentUser = ParentAuthService.getCurrentUser()

        if (!parentUser) {
          router.push("/login")
          return
        }

        const fetchedStudents = await StudentService.getStudentsByParentId(parentUser.id)
        setStudents(fetchedStudents)

        // If only one student, auto-select and redirect
        if (fetchedStudents.length === 1) {
          handleSelectStudent(fetchedStudents[0])
        }
      } catch (err) {
        console.error("Error fetching students:", err)
        setError("Failed to load students. Please try again.")
      } finally {
        setLoading(false)
      }
    }

    fetchStudents()
  }, [router])

  const handleSelectStudent = (student: Student) => {
    StudentService.setSelectedStudent(student)
    toast.success(`Selected: ${student.name}`)

    // Redirect to dashboard after selection
    setTimeout(() => {
      router.push("/dashboard")
    }, 500)
  }

  // Function to get initials from name
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .substring(0, 2)
  }

  // Function to get color based on gender
  const getGenderColor = (gender: string) => {
    switch (gender.toLowerCase()) {
      case "male":
        return "bg-blue-500"
      case "female":
        return "bg-pink-500"
      default:
        return "bg-purple-500"
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 flex flex-col items-center justify-center p-4">
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-lg">Loading students...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 flex flex-col items-center justify-center p-4">
        <div className="text-white text-center">
          <div className="bg-red-500 rounded-full p-3 mx-auto mb-4 w-16 h-16 flex items-center justify-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-8 w-8"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <p className="text-xl mb-4">Error</p>
          <p className="mb-6">{error}</p>
          <Button
            onClick={() => window.location.reload()}
            variant="outline"
            className="bg-white text-gray-900 hover:bg-gray-200"
          >
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  if (students.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 flex flex-col items-center justify-center p-4">
        <div className="text-white text-center">
          <div className="bg-yellow-500 rounded-full p-3 mx-auto mb-4 w-16 h-16 flex items-center justify-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-8 w-8"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <p className="text-xl mb-4">No Students Found</p>
          <p className="mb-6">No students are associated with your account.</p>
          <Button
            onClick={() => ParentAuthService.logout().then(() => router.push("/login"))}
            variant="outline"
            className="bg-white text-gray-900 hover:bg-gray-200"
          >
            Logout
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 flex flex-col items-center p-4 pt-10">
      <div className="w-full max-w-4xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Select Your Ward</h1>
          <p className="text-gray-300">Choose which child's information you want to view</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {students.map((student) => (
            <Card
              key={student.studentid}
              className="overflow-hidden transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/20 hover:translate-y-[-5px] cursor-pointer"
              onClick={() => handleSelectStudent(student)}
            >
              <div className="bg-gradient-to-r from-blue-600 to-blue-800 p-4">
                <div className="flex items-center justify-between">
                  <div
                    className={`w-14 h-14 rounded-full ${getGenderColor(student.gender)} flex items-center justify-center text-white text-xl font-bold`}
                  >
                    {getInitials(student.name)}
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="bg-white/20 text-white text-xs px-2 py-1 rounded-full flex items-center">
                      <School className="w-3 h-3 mr-1" />
                      Class {student.class_}
                    </span>
                    {student.bus && (
                      <span className="bg-yellow-500/80 text-white text-xs px-2 py-1 rounded-full mt-1 flex items-center">
                        <Bus className="w-3 h-3 mr-1" />
                        Bus Service
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <CardContent className="p-4">
                <h3 className="font-bold text-lg mb-1 truncate">{student.name}</h3>
                <div className="flex items-center text-sm text-gray-500 mb-2">
                  <User className="w-4 h-4 mr-1" />
                  <span>ID: {student.studentid}</span>
                </div>
                <div className="flex items-center text-sm text-gray-500 mb-2">
                  <BookOpen className="w-4 h-4 mr-1" />
                  <span>Roll No: {student.rollno}</span>
                </div>
                <div className="flex items-center text-sm text-gray-500">
                  <School className="w-4 h-4 mr-1" />
                  <span>Joined: {student.joiningyear}</span>
                </div>
                <Button className="w-full mt-4 bg-blue-600 hover:bg-blue-700">Select</Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      <Toaster />
    </div>
  )
}
