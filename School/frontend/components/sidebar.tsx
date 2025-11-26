"use client"

import { useRouter, usePathname } from "next/navigation"
import { LayoutDashboard, Users, ClipboardList, Bell, FileText, MessageSquare, Settings, BookOpen } from "lucide-react"
import { cn } from "@/lib/utils"

interface SidebarProps {
  setMobileMenuOpen?: (open: boolean) => void
}

export function Sidebar({ setMobileMenuOpen }: SidebarProps) {
  const router = useRouter()
  const pathname = usePathname()

  const menuItems = [
    {
      title: "Dash Board",
      icon: LayoutDashboard,
      href: "/dashboard",
    },
    {
      title: "Student Attendance",
      icon: Users,
      href: "/attendance",
    },
    {
      title: "Class Management",
      icon: BookOpen,
      href: "/class",
    },
    {
      title: "Mark Sheet",
      icon: ClipboardList,
      href: "/marks",
    },
    {
      title: "Notifications",
      icon: Bell,
      href: "/notifications",
    },
    {
      title: "Assignments",
      icon: FileText,
      href: "/assignments",
    },
    {
      title: "Chat",
      icon: MessageSquare,
      href: "/chat",
    },
    {
      title: "Settings",
      icon: Settings,
      href: "/settings",
    },
  ]

  const handleNavigation = (href: string) => {
    if (setMobileMenuOpen) {
      setMobileMenuOpen(false)
    }
    router.push(href)
  }

  return (
    <div className="h-full">
      <nav className="space-y-1 py-4">
        {menuItems.map((item) => {
          const isActive = pathname === item.href

          return (
            <button
              key={item.title}
              onClick={() => handleNavigation(item.href)}
              className={cn(
                "flex items-center w-full px-4 py-3 text-left text-white hover:bg-[#4a0d1c] transition-all duration-200",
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
    </div>
  )
}
