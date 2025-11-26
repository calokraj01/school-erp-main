"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Sidebar } from "@/components/sidebar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

// Sample data for attendance
const studentData = Array.from({ length: 15 }, (_, i) => ({
  rollNo: i % 3 === 0 ? 1 : i % 3 === 1 ? 2 : 3,
  name: "Name",
  morningPresent: true,
  noonPresent: true,
}))

export default function AttendancePage() {
  const router = useRouter()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [selectedClass, setSelectedClass] = useState("9B")
  const [selectedDate, setSelectedDate] = useState("Today")

  const handleSignOut = () => {
    router.push("/")
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Header - Fixed */}
      <header className="bg-gray-200 shadow-sm py-3 px-4 flex items-center justify-between fixed top-0 left-0 right-0 z-10">
        <div className="flex items-center gap-3">
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon" className="mr-2 hover:bg-gray-300 transition-all">
                <div className="flex flex-col gap-1.5 justify-center items-center w-6 h-6">
                  <span className="w-6 h-0.5 bg-gray-800 rounded-full transition-all"></span>
                  <span className="w-5 h-0.5 bg-gray-800 rounded-full transition-all"></span>
                  <span className="w-4 h-0.5 bg-gray-800 rounded-full transition-all"></span>
                </div>
                <span className="sr-only">Toggle menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-64 bg-[#4a0d1c]">
              <div className="absolute right-4 top-4 z-50">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 rounded-full bg-[#c33a62] hover:bg-[#a02e4f] text-white"
                >
                  <span className="sr-only">Close</span>
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 15 15"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4"
                  >
                    <path
                      d="M11.7816 4.03157C12.0062 3.80702 12.0062 3.44295 11.7816 3.2184C11.5571 2.99385 11.193 2.99385 10.9685 3.2184L7.50005 6.68682L4.03164 3.2184C3.80708 2.99385 3.44301 2.99385 3.21846 3.2184C2.99391 3.44295 2.99391 3.80702 3.21846 4.03157L6.68688 7.49999L3.21846 10.9684C2.99391 11.193 2.99391 11.557 3.21846 11.7816C3.44301 12.0061 3.80708 12.0061 4.03164 11.7816L7.50005 8.31316L10.9685 11.7816C11.193 12.0061 11.5571 12.0061 11.7816 11.7816C12.0062 11.557 12.0062 11.193 11.7816 10.9684L8.31322 7.49999L11.7816 4.03157Z"
                      fill="currentColor"
                      fillRule="evenodd"
                      clipRule="evenodd"
                    ></path>
                  </svg>
                </Button>
              </div>
              <Sidebar setMobileMenuOpen={setMobileMenuOpen} />
            </SheetContent>
          </Sheet>

          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-r from-teal-400 to-teal-500 flex items-center justify-center text-white text-xs font-bold">
              BPS
            </div>
            <h1 className="text-lg font-bold tracking-tight text-gray-800">BORCELLE PUBLIC SCHOOL</h1>
          </div>
        </div>

        <Button variant="default" className="bg-slate-800 hover:bg-slate-700 transition-all" onClick={handleSignOut}>
          <LogOut className="mr-2 h-4 w-4" />
          Sign Out
        </Button>
      </header>

      <div className="flex pt-[60px]">
        {/* Sidebar - Fixed */}
        <div className="hidden md:block w-64 bg-[#4a0d1c] fixed top-[60px] bottom-0 left-0 overflow-y-auto">
          <Sidebar />
        </div>

        {/* Main Content */}
        <main className="flex-1 p-4 bg-[#1a1a1a] md:ml-64">
          <div className="h-[calc(100vh-100px)] flex flex-col">
            {/* Top section - Dropdown selectors and student count cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {/* Dropdown selectors */}
              <div className="md:col-span-2 flex flex-col md:flex-row gap-4">
                <div className="w-full md:w-1/2">
                  <Select defaultValue={selectedClass} onValueChange={setSelectedClass}>
                    <SelectTrigger className="w-full bg-[#1a1a1a] border-[#c33a62] text-white">
                      <div className="flex justify-between items-center w-full">
                        <span>Class</span>
                        <SelectValue placeholder="Select class" />
                      </div>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="9A">9A</SelectItem>
                      <SelectItem value="9B">9B</SelectItem>
                      <SelectItem value="10A">10A</SelectItem>
                      <SelectItem value="10B">10B</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="w-full md:w-1/2">
                  <Select defaultValue={selectedDate} onValueChange={setSelectedDate}>
                    <SelectTrigger className="w-full bg-[#1a1a1a] border-[#c33a62] text-white">
                      <div className="flex justify-between items-center w-full">
                        <span>Date</span>
                        <SelectValue placeholder="Select date" />
                      </div>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Today">Today</SelectItem>
                      <SelectItem value="Yesterday">Yesterday</SelectItem>
                      <SelectItem value="2023-04-15">15 Apr 2023</SelectItem>
                      <SelectItem value="2023-04-14">14 Apr 2023</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Student count cards */}
              <div className="md:col-span-1 grid grid-cols-3 gap-2">
                <Card className="border-0 rounded-lg overflow-hidden bg-[#1a1a1a] border-[#c33a62] border">
                  <CardContent className="p-2 text-center bg-[#3d2c17]">
                    <div className="text-white text-xs">Total Students</div>
                    <div className="text-orange-500 text-3xl font-bold">22</div>
                  </CardContent>
                </Card>
                <Card className="border-0 rounded-lg overflow-hidden bg-[#1a1a1a] border-[#c33a62] border">
                  <CardContent className="p-2 text-center bg-[#1a2a1a]">
                    <div className="text-white text-xs">Present Students</div>
                    <div className="text-green-500 text-3xl font-bold">22</div>
                  </CardContent>
                </Card>
                <Card className="border-0 rounded-lg overflow-hidden bg-[#1a1a1a] border-[#c33a62] border">
                  <CardContent className="p-2 text-center bg-[#2a1a1a]">
                    <div className="text-white text-xs">Absent Students</div>
                    <div className="text-red-500 text-3xl font-bold">22</div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Main section - Attendance Table and Absentees List */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1">
              {/* Attendance Table */}
              <div className="md:col-span-2 flex flex-col h-full">
                <Card className="border-0 rounded-lg overflow-hidden bg-[#1a1a1a] border-[#c33a62] border h-full">
                  <div className="h-full flex flex-col">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-[#c33a62] text-white">
                          <th className="py-3 px-4 text-left w-1/6">Roll No.</th>
                          <th className="py-3 px-4 text-left w-2/6">Name</th>
                          <th className="py-3 px-4 text-center w-1/6">Morning</th>
                          <th className="py-3 px-4 text-center w-1/6">Noon</th>
                        </tr>
                      </thead>
                    </table>
                    <div className="overflow-y-auto flex-1 scrollbar-thin scrollbar-thumb-[#c33a62] scrollbar-track-[#2a2a2a]">
                      <table className="w-full">
                        <tbody>
                          {studentData.map((student, index) => (
                            <tr key={index} className={index % 2 === 0 ? "bg-[#1a1a1a]" : "bg-[#252525]"}>
                              <td className="py-3 px-4 text-white w-1/6">{student.rollNo}</td>
                              <td className="py-3 px-4 text-white w-2/6">{student.name}</td>
                              <td className="py-3 px-4 text-center w-1/6">
                                <div className="flex justify-center">
                                  <div className="w-5 h-5 rounded-full bg-green-500"></div>
                                </div>
                              </td>
                              <td className="py-3 px-4 text-center w-1/6">
                                <div className="flex justify-center">
                                  <div className="w-5 h-5 rounded-full bg-green-500"></div>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </Card>
              </div>

              {/* Absentees List */}
              <div className="md:col-span-1 flex flex-col h-full">
                <Card className="border-0 rounded-lg overflow-hidden bg-[#1a1a1a] border-[#c33a62] border h-full">
                  <div className="bg-[#c33a62] p-3 text-white">
                    <h2 className="text-lg font-semibold text-center">Absenties</h2>
                  </div>
                  <CardContent className="p-0 h-full">
                    <div className="h-full overflow-y-auto scrollbar-thin scrollbar-thumb-[#c33a62] scrollbar-track-[#2a2a2a]">
                      {Array.from({ length: 15 }, (_, i) => (
                        <div key={i} className={`p-3 text-white ${i % 2 === 0 ? "bg-[#1a1a1a]" : "bg-[#252525]"}`}>
                          Name
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              <Button className="bg-[#f5f5f5] hover:bg-[#e0e0e0] text-[#c33a62] border border-[#c33a62]">Edit</Button>
              <Button className="bg-green-600 hover:bg-green-700 text-white">Submit</Button>
              <Button className="bg-[#c33a62] hover:bg-[#a02e4f] text-white">Update</Button>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
