"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { LogOut, Edit, Plus, Trash } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Sidebar } from "@/components/sidebar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"

// Sample data for students
const studentData = Array.from({ length: 15 }, (_, i) => ({
  rollNo: i % 2 === 0 ? 1 : 2,
  name: "Name",
}))

// Sample data for teams
const teamData = [
  {
    id: 1,
    name: "Team Name",
    count: 8,
    totalCredits: 45,
    members: [
      { id: 26, name: "Ballala Deva", status: "add" },
      { id: 31, name: "Bijjala Deva", status: "add" },
      { id: 16, name: "Mahismathi", status: "member" },
      { id: 16, name: "Mahismathi", status: "member" },
      { id: 23, name: "Kattapa", status: "member" },
      { id: 42, name: "Shiva Gami", status: "member" },
    ],
  },
  {
    id: 2,
    name: "Team Name",
    count: 8,
    totalCredits: 45,
  },
]

// Sample data for activities
const activityData = [
  {
    id: 1,
    date: "Date",
    name: "Activity Name",
    assignedTo: "Group Name",
    description: "Activity Description",
    status: "Pending",
    credits: 25,
  },
  { id: 2, date: "Date", name: "Activity Name", assignedTo: "Group Name", credits: 25 },
  { id: 3, date: "Date", name: "Activity Name", assignedTo: "Group Name", credits: 25 },
  { id: 4, date: "Date", name: "Activity Name", assignedTo: "Group Name", credits: 25 },
]

// Sample data for history
const historyData = [
  { date: "Date", activity: "Activity", teamName: "Team Name", completed: "Completed" },
  { date: "Date", activity: "Activity", teamName: "Team Name", completed: "Completed" },
  { date: "Date", activity: "Activity", teamName: "Team Name", completed: "Completed" },
  { date: "Date", activity: "Activity", teamName: "Team Name", completed: "Completed" },
  { date: "Date", activity: "Activity", teamName: "Team Name", completed: "Completed" },
  { date: "Date", activity: "Activity", teamName: "Team Name", completed: "Completed" },
]

export default function ClassManagementPage() {
  const router = useRouter()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [selectedClass, setSelectedClass] = useState("9B")
  const [activeTeam, setActiveTeam] = useState(1)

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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Left Column - Class and Student List */}
            <div className="md:col-span-1 flex flex-col h-[calc(100vh-100px)]">
              {/* Class Selector */}
              <div className="mb-4">
                <Select defaultValue={selectedClass} onValueChange={setSelectedClass}>
                  <SelectTrigger className="w-full bg-[#1a1a1a] border-[#c33a62] text-white rounded-md">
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

              {/* Student Count Cards */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="bg-[#1a2a3a] rounded-md p-3 text-center">
                  <div className="text-white text-xs">Total</div>
                  <div className="text-blue-500 text-3xl font-bold">41</div>
                </div>
                <div className="bg-[#2a1a3a] rounded-md p-3 text-center">
                  <div className="text-white text-xs">Boys</div>
                  <div className="text-purple-500 text-3xl font-bold">22</div>
                </div>
                <div className="bg-[#3a1a2a] rounded-md p-3 text-center">
                  <div className="text-white text-xs">Girls</div>
                  <div className="text-pink-500 text-3xl font-bold">19</div>
                </div>
              </div>

              {/* Student List */}
              <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-md overflow-hidden flex-1">
                <div className="max-h-[calc(100vh-280px)] overflow-y-auto scrollbar-thin scrollbar-thumb-[#c33a62] scrollbar-track-[#2a2a2a]">
                  <table className="w-full">
                    <tbody>
                      {studentData.map((student, index) => (
                        <tr key={index} className={index % 2 === 0 ? "bg-[#1a1a1a]" : "bg-[#252525]"}>
                          <td className="py-3 px-4 text-white text-center w-1/6">{student.rollNo}</td>
                          <td className="py-3 px-4 text-white w-3/6">{student.name}</td>
                          <td className="py-3 px-4 text-[#c33a62] text-xs w-2/6 text-right">
                            <button className="hover:underline">View Performance</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Middle Column - Team Management */}
            <div className="md:col-span-1 flex flex-col h-[calc(100vh-100px)]">
              <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-md overflow-hidden flex-1 mb-4">
                <div className="flex justify-between items-center p-2">
                  <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-600 hover:bg-transparent">
                    <Trash className="h-5 w-5" />
                  </Button>
                  <Button className="bg-transparent hover:bg-transparent text-white hover:text-[#c33a62] border-none shadow-none">
                    <Plus className="h-4 w-4 mr-1" /> Create Team
                  </Button>
                </div>

                {/* Team Card 1 - Expanded with details */}
                <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-md overflow-hidden m-3">
                  <div className="bg-[#2a2a2a] p-3 flex justify-between items-center">
                    <div className="text-white font-medium">Team Name</div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-white hover:text-[#c33a62] hover:bg-transparent"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="p-3 flex justify-between items-center text-sm">
                    <div className="text-[#c33a62]">Team Count: 8</div>
                    <div className="flex items-center">
                      <span className="text-yellow-500 mr-1">TotalCredits</span>
                      <span className="bg-yellow-500 text-black rounded-full w-5 h-5 flex items-center justify-center text-xs">
                        45
                      </span>
                    </div>
                  </div>
                </div>

                {/* Team Card 2 - Expanded with details */}
                <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-md overflow-hidden m-3">
                  <div className="bg-[#2a2a2a] p-3 flex justify-between items-center">
                    <div className="text-white font-medium">Team Name</div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-white hover:text-[#c33a62] hover:bg-transparent"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="p-3">
                    <div className="relative mb-2">
                      <div className="flex items-center bg-[#f5f5f5] rounded-md">
                        <Input
                          placeholder="Search By Name / Roll Number"
                          className="bg-transparent border-none text-black pl-3 pr-10 py-1 h-8 text-sm"
                        />
                        <div className="absolute right-2">
                          <svg
                            width="15"
                            height="15"
                            viewBox="0 0 15 15"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4 text-gray-500"
                          >
                            <path
                              d="M10 6.5C10 8.433 8.433 10 6.5 10C4.567 10 3 8.433 3 6.5C3 4.567 4.567 3 6.5 3C8.433 3 10 4.567 10 6.5ZM9.30884 10.0159C8.53901 10.6318 7.56251 11 6.5 11C4.01472 11 2 8.98528 2 6.5C2 4.01472 4.01472 2 6.5 2C8.98528 2 11 4.01472 11 6.5C11 7.56251 10.6318 8.53901 10.0159 9.30884L12.8536 12.1464C13.0488 12.3417 13.0488 12.6583 12.8536 12.8536C12.6583 13.0488 12.3417 13.0488 12.1464 12.8536L9.30884 10.0159Z"
                              fill="currentColor"
                              fillRule="evenodd"
                              clipRule="evenodd"
                            ></path>
                          </svg>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center border-b border-[#333] py-1">
                        <span className="text-white text-sm">26 Ballala Deva</span>
                        <span className="text-green-500 text-xs">+ Add</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-[#333] py-1">
                        <span className="text-white text-sm">31 Bijjala Deva</span>
                        <span className="text-green-500 text-xs">+ Add</span>
                      </div>
                      <div className="flex justify-between items-center py-1">
                        <div className="flex items-center gap-2 w-full">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-red-500 hover:text-red-600 hover:bg-transparent"
                          >
                            <Trash className="h-4 w-4" />
                          </Button>
                          <div className="bg-[#2a2a2a] rounded-full px-3 py-1 flex-1 text-center">
                            <span className="text-white text-sm">16 Mahismathi</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex justify-between items-center py-1">
                        <div className="flex items-center gap-2 w-full">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-red-500 hover:text-red-600 hover:bg-transparent"
                          >
                            <Trash className="h-4 w-4" />
                          </Button>
                          <div className="bg-[#2a2a2a] rounded-full px-3 py-1 flex-1 text-center">
                            <span className="text-white text-sm">16 Mahismathi</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex justify-between items-center py-1">
                        <div className="flex items-center gap-2 w-full">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-red-500 hover:text-red-600 hover:bg-transparent"
                          >
                            <Trash className="h-4 w-4" />
                          </Button>
                          <div className="bg-[#2a2a2a] rounded-full px-3 py-1 flex-1 text-center">
                            <span className="text-white text-sm">23 Kattapa</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex justify-between items-center py-1">
                        <div className="flex items-center gap-2 w-full">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-red-500 hover:text-red-600 hover:bg-transparent"
                          >
                            <Trash className="h-4 w-4" />
                          </Button>
                          <div className="bg-[#2a2a2a] rounded-full px-3 py-1 flex-1 text-center">
                            <span className="text-white text-sm">42 Shiva Gami</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-between items-center mt-3 text-sm">
                      <div className="text-[#c33a62]">Team Count: 8</div>
                      <div className="flex items-center">
                        <span className="text-yellow-500 mr-1">TotalCredits</span>
                        <span className="bg-yellow-500 text-black rounded-full w-5 h-5 flex items-center justify-center text-xs">
                          45
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* History Section - Below Team Management */}
              <div className="bg-[#c33a62] rounded-md overflow-hidden h-[250px]">
                <div className="p-3 text-white">
                  <h2 className="text-lg font-semibold text-center">History</h2>
                </div>
                <div className="bg-[#1a1a1a]">
                  <div className="max-h-[200px] overflow-y-auto scrollbar-thin scrollbar-thumb-[#c33a62] scrollbar-track-[#2a2a2a]">
                    <table className="w-full">
                      <thead className="bg-[#2a2a2a] text-white text-xs">
                        <tr>
                          <th className="py-2 px-2 text-left">Date</th>
                          <th className="py-2 px-2 text-left">Activity</th>
                          <th className="py-2 px-2 text-left">Team Name</th>
                          <th className="py-2 px-2 text-left">Completed</th>
                        </tr>
                      </thead>
                      <tbody>
                        {historyData.map((item, index) => (
                          <tr key={index} className={index % 2 === 0 ? "bg-[#1a1a1a]" : "bg-[#252525]"}>
                            <td className="py-2 px-2 text-white text-xs">{item.date}</td>
                            <td className="py-2 px-2 text-white text-xs">{item.activity}</td>
                            <td className="py-2 px-2 text-white text-xs">{item.teamName}</td>
                            <td className="py-2 px-2 text-white text-xs">{item.completed}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Activity Management */}
            <div className="md:col-span-1 flex flex-col h-[calc(100vh-100px)]">
              <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-md overflow-hidden h-full">
                <div className="flex justify-between items-center p-2">
                  <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-600 hover:bg-transparent">
                    <Trash className="h-5 w-5" />
                  </Button>
                  <Button className="bg-transparent hover:bg-transparent text-white hover:text-[#c33a62] border-none shadow-none">
                    <Plus className="h-4 w-4 mr-1" /> Create Activity
                  </Button>
                </div>

                <div className="p-3 space-y-4 max-h-[calc(100vh-160px)] overflow-y-auto scrollbar-thin scrollbar-thumb-[#c33a62] scrollbar-track-[#2a2a2a]">
                  {/* First Activity with Details */}
                  <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-md overflow-hidden mb-3">
                    <div className="bg-[#2a2a2a] p-3 flex justify-between items-center">
                      <div className="text-white">Date</div>
                      <div className="text-white">Activity Name</div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-white hover:text-[#c33a62] hover:bg-transparent"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="p-3">
                      <div className="flex justify-between items-center text-sm mb-2">
                        <div className="text-[#c33a62]">Assigned To : Group Name</div>
                        <div className="bg-yellow-500 text-black rounded-full w-5 h-5 flex items-center justify-center text-xs">
                          25
                        </div>
                      </div>

                      <div className="text-white mb-2">Activity Description</div>
                      <div className="relative mb-2">
                        <div className="flex items-center bg-[#f5f5f5] rounded-md">
                          <Input
                            placeholder="Search By Group Name"
                            className="bg-transparent border-none text-black pl-3 pr-10 py-1 h-8 text-sm"
                          />
                          <div className="absolute right-2">
                            <svg
                              width="15"
                              height="15"
                              viewBox="0 0 15 15"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-4 w-4 text-gray-500"
                            >
                              <path
                                d="M10 6.5C10 8.433 8.433 10 6.5 10C4.567 10 3 8.433 3 6.5C3 4.567 4.567 3 6.5 3C8.433 3 10 4.567 10 6.5ZM9.30884 10.0159C8.53901 10.6318 7.56251 11 6.5 11C4.01472 11 2 8.98528 2 6.5C2 4.01472 4.01472 2 6.5 2C8.98528 2 11 4.01472 11 6.5C11 7.56251 10.6318 8.53901 10.0159 9.30884L12.8536 12.1464C13.0488 12.3417 13.0488 12.6583 12.8536 12.8536C12.6583 13.0488 12.3417 13.0488 12.1464 12.8536L9.30884 10.0159Z"
                                fill="currentColor"
                                fillRule="evenodd"
                                clipRule="evenodd"
                              ></path>
                            </svg>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1 mb-2">
                        <div className="flex justify-between items-center bg-[#2a2a2a] p-2 rounded">
                          <span className="text-white text-sm">Group Name</span>
                          <span className="text-green-500 text-xs">+ Assign</span>
                        </div>
                        <div className="flex justify-between items-center bg-[#2a2a2a] p-2 rounded">
                          <span className="text-white text-sm">Group Name</span>
                          <span className="text-green-500 text-xs">+ Assign</span>
                        </div>
                      </div>

                      <div className="flex justify-between items-center bg-[#c33a62] p-2 rounded">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-white hover:text-white hover:bg-transparent"
                        >
                          <Trash className="h-4 w-4" />
                        </Button>
                        <span className="text-white text-sm">Team Name</span>
                      </div>

                      <div className="flex justify-between items-center mt-2">
                        <div className="text-[#c33a62]">Pending</div>
                        <div className="flex items-center">
                          <span className="text-white mr-1">Credits</span>
                          <span className="bg-yellow-500 text-black rounded-full w-5 h-5 flex items-center justify-center text-xs">
                            25
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Other Activities - Only show 3 to match the layout in the image */}
                  {activityData.slice(1, 4).map((activity, index) => (
                    <div key={index} className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-md overflow-hidden mb-3">
                      <div className="bg-[#2a2a2a] p-3 flex justify-between items-center">
                        <div className="text-white">{activity.date}</div>
                        <div className="text-white">{activity.name}</div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-white hover:text-[#c33a62] hover:bg-transparent"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="p-3">
                        <div className="flex justify-between items-center text-sm">
                          <div className="text-[#c33a62]">Assigned To : {activity.assignedTo}</div>
                          <div className="bg-yellow-500 text-black rounded-full w-5 h-5 flex items-center justify-center text-xs">
                            {activity.credits}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
