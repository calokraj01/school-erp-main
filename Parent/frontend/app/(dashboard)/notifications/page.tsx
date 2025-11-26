"use client"
import { useState, useEffect } from "react"
import { Search, MessageCircle } from "lucide-react"
import apiClient from "@/lib/api/api-client"

interface Notification {
  id: number
  type: string
  title: string
  description: string
  created_date: string
  end_date: string
  send_date: string
  banner_type: string
  category: string
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")

  // Fetch notifications from backend
  useEffect(() => {
    fetchNotifications()
  }, [])

  const fetchNotifications = async () => {
    try {
      setLoading(true)
      const response = await apiClient.get("/api/v1/parent/notifications/")
      if (response.data.success) {
        setNotifications(response.data.notifications)
      } else {
        setError("Failed to load notifications")
      }
    } catch (err) {
      console.error("Error fetching notifications:", err)
      setError("Failed to load notifications")
    } finally {
      setLoading(false)
    }
  }

  // Filter notifications based on search query (frontend search)
  const filteredNotifications = notifications.filter((notification) => {
    if (!searchQuery) return true
    const searchLower = searchQuery.toLowerCase()
    return (
      notification.title.toLowerCase().includes(searchLower) ||
      notification.description.toLowerCase().includes(searchLower) ||
      notification.category.toLowerCase().includes(searchLower)
    )
  })

  // Get category counts
  const getCategoryCount = (category: string) => {
    if (category === "All") return notifications.length
    return notifications.filter((n) => n.category.toLowerCase() === category.toLowerCase()).length
  }

  // Get unique categories from notifications
  const categories = ["All", ...Array.from(new Set(notifications.map((n) => n.category)))]

  const [selectedCategory, setSelectedCategory] = useState("All")

  // Filter by category as well
  const finalFilteredNotifications = filteredNotifications.filter((notification) => {
    if (selectedCategory === "All") return true
    return notification.category.toLowerCase() === selectedCategory.toLowerCase()
  })

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-white text-xl">Loading notifications...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-red-500 text-xl">{error}</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black">
      <div className="p-5 flex flex-col h-full">
        {/* Banner */}
        <div className="rounded-xl mb-4 overflow-hidden border border-[#BBE1FA] relative">
          <div className="relative h-20 bg-gradient-to-r from-[#000000] to-[#222222] flex items-center justify-center">
            <div
              className="absolute top-0 left-0 w-full h-full opacity-20"
              style={{ backgroundImage: "url('/festive-celebration.png')", backgroundSize: "cover" }}
            ></div>
            <h2 className="text-3xl font-serif text-white z-10">School Notifications</h2>

            <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 flex gap-1">
              <span className="w-2 h-2 rounded-full bg-white opacity-70"></span>
              <span className="w-2 h-2 rounded-full bg-white"></span>
              <span className="w-2 h-2 rounded-full bg-white opacity-70"></span>
              <span className="w-2 h-2 rounded-full bg-white opacity-70"></span>
              <span className="w-2 h-2 rounded-full bg-white opacity-70"></span>
            </div>
          </div>
        </div>

        {/* Search Controls */}
        <div className="flex items-center justify-end mb-4">
          <div className="relative h-8">
            <input
              type="text"
              placeholder="Search notifications..."
              className="bg-[#1A2A36] text-white pl-3 pr-8 py-1 h-8 rounded-md w-[250px] placeholder:text-gray-400 text-sm"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <Search className="absolute top-1/2 transform -translate-y-1/2 right-2 h-3.5 w-3.5 text-gray-400" />
          </div>
        </div>

        {/* Notification Container */}
        <div className="rounded-xl overflow-hidden border border-[#BBE1FA] flex-1 flex flex-col">
          {/* Category Tabs */}
          <div className="bg-[#1A2A36] border-b border-gray-700 overflow-x-auto">
            <div className="flex justify-between w-full min-w-[700px]">
              {categories.map((category) => (
                <button
                  key={category}
                  className={`px-4 py-2 text-sm relative flex items-center justify-center flex-1 ${
                    selectedCategory === category ? "text-white" : "text-gray-400"
                  }`}
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                  <span className="ml-1 w-4 h-4 bg-white rounded-full flex items-center justify-center text-[10px] text-gray-800">
                    {getCategoryCount(category)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Notifications Table */}
          <div className="flex-1 overflow-y-auto">
            <table className="w-full text-white text-sm">
              <tbody>
                {finalFilteredNotifications.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-gray-400">
                      {searchQuery ? "No notifications found matching your search" : "No notifications available"}
                    </td>
                  </tr>
                ) : (
                  finalFilteredNotifications.map((notification) => (
                    <tr key={notification.id} className="border-b border-gray-700/30 hover:bg-gray-800/30">
                      <td className="w-10 py-3 px-2">
                        <div
                          className={`w-3 h-3 rounded-full mx-auto ${
                            notification.banner_type === "critical"
                              ? "bg-red-500"
                              : notification.banner_type === "warning"
                                ? "bg-yellow-500"
                                : "bg-blue-500"
                          }`}
                        ></div>
                      </td>
                      <td className="w-32 py-3 px-3">{notification.created_date}</td>
                      <td className="w-40 py-3 px-3">{notification.category}</td>
                      <td className="py-3 px-3">
                        <div>
                          <div className="font-medium mb-1">{notification.title}</div>
                          {notification.description && (
                            <div className="text-gray-400 text-xs">{notification.description}</div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-3 flex justify-end">
          <div className="bg-gray-800 rounded-full overflow-hidden flex items-center">
            <span className="px-6 py-2 text-white text-sm">For Any Queries Contact Admin</span>
            <button className="bg-green-500 p-2 rounded-full">
              <MessageCircle className="text-white w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
