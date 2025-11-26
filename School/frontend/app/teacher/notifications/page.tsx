"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Star, Search, Trash } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import NotificationService from "@/lib/api/notification-service"
import { format } from "date-fns"

// Sample data for slides
const slides = [
  { id: 1, text: "Happy Birthday Shankar Reddy" },
  { id: 2, text: "Welcome to the New Academic Year" },
  { id: 3, text: "Annual Sports Day - February 15" },
  { id: 4, text: "Parent-Teacher Meeting - Next Week" },
]

export default function NotificationsPage() {
  const router = useRouter()
  const [notifications, setNotifications] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedMonth, setSelectedMonth] = useState("all")
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString())
  const [starredFilter, setStarredFilter] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [activeCategory, setActiveCategory] = useState("all")
  const [currentSlide, setCurrentSlide] = useState(0)
  const [notificationTypes, setNotificationTypes] = useState<{ id: string; name: string; count: number }[]>([
    { id: "all", name: "All", count: 0 },
  ])
  const [starredNotifications, setStarredNotifications] = useState<Set<number>>(new Set())

  // Fetch notifications from backend
  useEffect(() => {
    fetchNotifications()
  }, [])

  const fetchNotifications = async () => {
    setIsLoading(true)
    try {
      const data = await NotificationService.getNotifications()
      setNotifications(data)

      // Extract unique notification types and count
      const types = new Map<string, number>()
      types.set("all", data.length)

      data.forEach((notification) => {
        const type = notification.type.toLowerCase()
        types.set(type, (types.get(type) || 0) + 1)
      })

      const typeArray = Array.from(types).map(([id, count]) => ({
        id,
        name: id.charAt(0).toUpperCase() + id.slice(1),
        count,
      }))

      setNotificationTypes(typeArray)
    } catch (error) {
      console.error("Error fetching notifications:", error)
      toast.error("Failed to load notifications")
    } finally {
      setIsLoading(false)
    }
  }

  // Toggle starred status
  const toggleStarred = (id: number) => {
    const newStarred = new Set(starredNotifications)
    if (newStarred.has(id)) {
      newStarred.delete(id)
    } else {
      newStarred.add(id)
    }
    setStarredNotifications(newStarred)
  }

  // Delete notification
  const deleteNotification = async (id: number) => {
    try {
      await NotificationService.deleteNotification(id)
      setNotifications(notifications.filter((n) => n.notificationid !== id))
      toast.success("Notification deleted successfully")

      // Update counts
      setNotificationTypes((prevTypes) => {
        const deletedNotification = notifications.find((n) => n.notificationid === id)
        if (!deletedNotification) return prevTypes

        return prevTypes.map((type) => {
          if (type.id === "all" || type.id === deletedNotification.type.toLowerCase()) {
            return { ...type, count: type.count - 1 }
          }
          return type
        })
      })
    } catch (error) {
      console.error("Error deleting notification:", error)
      toast.error("Failed to delete notification")
    }
  }

  // Filter notifications
  const filteredNotifications = notifications.filter((notification) => {
    // Filter by category
    if (activeCategory !== "all" && notification.type.toLowerCase() !== activeCategory) {
      return false
    }

    // Filter by month
    if (selectedMonth !== "all") {
      const notificationDate = new Date(notification.createddate)
      const notificationMonth = notificationDate.getMonth() + 1
      if (notificationMonth !== Number.parseInt(selectedMonth)) {
        return false
      }
    }

    // Filter by year
    if (selectedYear) {
      const notificationDate = new Date(notification.createddate)
      const notificationYear = notificationDate.getFullYear().toString()
      if (notificationYear !== selectedYear) {
        return false
      }
    }

    // Filter by starred
    if (starredFilter && !starredNotifications.has(notification.notificationid)) {
      return false
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      return notification.title.toLowerCase().includes(query) || notification.description.toLowerCase().includes(query)
    }

    return true
  })

  // Format date for display
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return format(date, "dd/MM/yyyy")
    } catch (error) {
      return dateString
    }
  }

  // Get background color based on banner type
  const getBannerTypeColor = (bannerType: string) => {
    switch (bannerType.toLowerCase()) {
      case "critical":
        return "bg-[#1a3a5a]"
      case "warning":
        return "bg-[#3a2a1a]"
      case "info":
      default:
        return ""
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <div className="flex">
        {/* Main Content */}
        <main className="flex-1 p-4 bg-[#1a1a1a] w-full min-h-screen">
          <div className="flex flex-col">
            {/* Banner Carousel */}
            <Card className="border-0 rounded-lg overflow-hidden bg-[#1a1a1a] border-[#c33a62] border mb-4">
              <CardContent className="p-0 relative">
                <div className="h-24 bg-gradient-to-r from-[#3a1a2a] to-[#2a1a3a] flex items-center justify-center">
                  <h2 className="text-3xl font-bold text-white">{slides[currentSlide].text}</h2>
                </div>
                <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-2">
                  {slides.map((slide, index) => (
                    <button
                      key={slide.id}
                      className={`w-2 h-2 rounded-full ${index === currentSlide ? "bg-white" : "bg-gray-500"}`}
                      onClick={() => setCurrentSlide(index)}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Filter Controls */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              <div className="flex gap-2">
                <Select defaultValue={selectedMonth} onValueChange={setSelectedMonth}>
                  <SelectTrigger className="w-full bg-[#c33a62] border-[#c33a62] text-white">
                    <SelectValue placeholder="Month" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Months</SelectItem>
                    <SelectItem value="1">January</SelectItem>
                    <SelectItem value="2">February</SelectItem>
                    <SelectItem value="3">March</SelectItem>
                    <SelectItem value="4">April</SelectItem>
                    <SelectItem value="5">May</SelectItem>
                    <SelectItem value="6">June</SelectItem>
                    <SelectItem value="7">July</SelectItem>
                    <SelectItem value="8">August</SelectItem>
                    <SelectItem value="9">September</SelectItem>
                    <SelectItem value="10">October</SelectItem>
                    <SelectItem value="11">November</SelectItem>
                    <SelectItem value="12">December</SelectItem>
                  </SelectContent>
                </Select>

                <Select defaultValue={selectedYear} onValueChange={setSelectedYear}>
                  <SelectTrigger className="w-full bg-[#c33a62] border-[#c33a62] text-white">
                    <SelectValue placeholder="Year" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2025">2025</SelectItem>
                    <SelectItem value="2024">2024</SelectItem>
                    <SelectItem value="2023">2023</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Checkbox id="starred" checked={starredFilter} onCheckedChange={setStarredFilter} />
                  <label htmlFor="starred" className="text-white text-sm cursor-pointer">
                    <Star className="h-4 w-4 text-yellow-400" />
                  </label>
                </div>
              </div>

              <div className="md:col-span-2 relative">
                <Input
                  type="text"
                  placeholder="Search"
                  className="w-full bg-[#1a1a1a] border-[#c33a62] text-white pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              </div>
            </div>

            {/* Category Filters */}
            <div className="flex overflow-x-auto mb-4 scrollbar-thin scrollbar-thumb-[#c33a62] scrollbar-track-[#2a2a2a]">
              {notificationTypes.map((category) => (
                <button
                  key={category.id}
                  className={`px-4 py-2 flex items-center whitespace-nowrap ${
                    activeCategory === category.id
                      ? "bg-[#c33a62] text-white"
                      : "bg-[#2a2a2a] text-gray-300 hover:bg-[#3a3a3a]"
                  } rounded-md mr-2`}
                  onClick={() => setActiveCategory(category.id)}
                >
                  {category.name}
                  <span className="ml-2 bg-white bg-opacity-20 px-2 py-0.5 rounded-full text-xs">{category.count}</span>
                </button>
              ))}
            </div>

            {/* Notifications List */}
            <Card className="border-0 rounded-lg overflow-hidden bg-[#1a1a1a] border-[#c33a62] border flex-1">
              <div className="h-full flex flex-col">
                <div className="overflow-y-auto flex-1 scrollbar-thin scrollbar-thumb-[#c33a62] scrollbar-track-[#2a2a2a]">
                  {isLoading ? (
                    <div className="flex justify-center items-center h-64">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#c33a62]"></div>
                    </div>
                  ) : filteredNotifications.length > 0 ? (
                    <table className="w-full">
                      <tbody>
                        {filteredNotifications.map((notification, index) => (
                          <tr
                            key={notification.notificationid}
                            className={`${index % 2 === 0 ? "bg-[#1a1a1a]" : "bg-[#252525]"} ${getBannerTypeColor(
                              notification.bannertype,
                            )} border-b border-[#333] hover:bg-[#2a2a2a]`}
                          >
                            <td className="py-3 px-2 text-center w-10">
                              <button
                                className="text-yellow-400 hover:text-yellow-300"
                                onClick={() => toggleStarred(notification.notificationid)}
                              >
                                <Star
                                  className="h-4 w-4"
                                  fill={starredNotifications.has(notification.notificationid) ? "currentColor" : "none"}
                                />
                              </button>
                            </td>
                            <td className="py-3 px-4 text-white w-32">{formatDate(notification.createddate)}</td>
                            <td className="py-3 px-4 text-white w-40">{notification.title}</td>
                            <td className="py-3 px-4 text-white">{notification.description}</td>
                            <td className="py-3 px-2 text-center w-10">
                              <button
                                className="text-red-500 hover:text-red-400"
                                onClick={() => deleteNotification(notification.notificationid)}
                              >
                                <Trash className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="flex justify-center items-center h-64 text-gray-400">No notifications found</div>
                  )}
                </div>
              </div>
            </Card>

            {/* Contact Admin */}
            <div className="mt-4 flex">
              <div className="flex-1 bg-[#2a2a2a] rounded-lg p-3 text-white flex justify-between items-center">
                <span>For Any Quires Contact Admin</span>
                <Button className="bg-green-600 hover:bg-green-700">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5"
                  >
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                  </svg>
                </Button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
