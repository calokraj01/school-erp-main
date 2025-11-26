"use client"

import { useRouter, usePathname } from "next/navigation"
import { LayoutDashboard, Users, ClipboardList, Bell, Settings, BookOpen, LogOut } from "lucide-react"
import { cn } from "@/lib/utils"
import AuthService from "@/lib/api/auth-service"
import { toast } from "sonner"

interface TeacherSidebarProps {
  setMobileMenuOpen?: (open: boolean) => void
}

export function TeacherSidebar({ setMobileMenuOpen }: TeacherSidebarProps) {
  const router = useRouter()
  const pathname = usePathname()

  const menuItems = [
    {
      title: "Dash Board",
      icon: LayoutDashboard,
      href: "/teacher/dashboard",
    },
    {
      title: "Student Attendance",
      icon: Users,
      href: "/teacher/attendance",
    },
    {
      title: "Class Management",
      icon: BookOpen,
      href: "/teacher/class",
    },
    {
      title: "Mark Sheet",
      icon: ClipboardList,
      href: "/teacher/marks",
    },
    {
      title: "Notifications",
      icon: Bell,
      href: "/teacher/notifications",
    },
    {
      title: "Settings",
      icon: Settings,
      href: "/teacher/settings",
    },
  ]

  const handleNavigation = (href: string) => {
    if (setMobileMenuOpen) {
      setMobileMenuOpen(false)
    }
    router.push(href)
  }

  const handleSignOut = async () => {
    try {
      await AuthService.logout()
      toast.success("Signed out successfully")
      router.push("/")
    } catch (error) {
      console.error("Error signing out:", error)
      toast.error("Failed to sign out")
    }
  }

  return (
    <div className="h-screen flex flex-col">
      <nav
        className="flex-1 space-y-1 py-4 px-2 overflow-y-auto max-h-[calc(100vh-120px)]"
        style={{
          scrollbarWidth: "none",
          msOverflowStyle: "none",
        }}
      >
        {menuItems.map((item) => {
          const isActive = pathname === item.href

          return (
            <button
              key={item.title}
              onClick={() => handleNavigation(item.href)}
              className={cn(
                "flex items-center w-full px-4 py-3 text-left text-white hover:bg-[#4a0d1c] transition-all duration-200 rounded-md",
                isActive && "bg-[#4a0d1c]",
                "group",
              )}
            >
              <item.icon className="h-5 w-5 mr-3 transition-transform group-hover:scale-110" />
              <span className="text-sm font-medium">{item.title}</span>
            </button>
          )
        })}
      </nav>

      {/* Sign out button at bottom - with proper spacing */}
      <div className="mt-auto p-2 border-t border-[#4a0d1c]">
        <button
          onClick={handleSignOut}
          className="flex items-center w-full px-4 py-3 text-left text-white hover:bg-[#4a0d1c] transition-all duration-200 rounded-md group"
        >
          <LogOut className="h-5 w-5 mr-3 transition-transform group-hover:scale-110" />
          <span className="text-sm font-medium">Sign Out</span>
        </button>
      </div>
    </div>
  )
}
