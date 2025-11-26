"use client"

import { useRouter, usePathname } from "next/navigation"
import {
  LayoutGrid,
  CreditCard,
  Calendar,
  Settings,
  Users,
  GraduationCap,
  FileCheck,
  UserPlus,
  LogOut,
} from "lucide-react"
import { cn } from "@/lib/utils"
import AuthService from "@/lib/api/auth-service"
import { toast } from "sonner"

interface SidebarProps {
  setMobileMenuOpen?: (open: boolean) => void
}

export function DirectorSidebar({ setMobileMenuOpen }: SidebarProps) {
  const router = useRouter()
  const pathname = usePathname()

  const menuItems = [
    {
      title: "Dashboard",
      icon: LayoutGrid,
      href: "/director/dashboard",
    },
    {
      title: "Leave Management",
      icon: FileCheck,
      href: "/director/leave-management",
    },
    {
      title: "Create Manager",
      icon: UserPlus,
      href: "/director/create-manager",
    },
    {
      title: "Students",
      icon: GraduationCap,
      href: "/director/students",
    },
    {
      title: "Teachers",
      icon: Users,
      href: "/director/teachers",
    },
    {
      title: "Transactions",
      icon: CreditCard,
      href: "/director/transactions",
    },
    {
      title: "Calendar",
      icon: Calendar,
      href: "/director/calendar",
    },
    {
      title: "Settings",
      icon: Settings,
      href: "/director/settings",
    },
  ]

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

  const handleNavigation = (href: string) => {
    if (setMobileMenuOpen) {
      setMobileMenuOpen(false)
    }
    router.push(href)
  }

  return (
    <div className="h-screen flex flex-col bg-gradient-to-b from-[#6a4c93] to-[#9b59b6] text-white w-64">
      <div className="flex items-center gap-2 p-4 bg-[#6a4c93] text-white border-b border-[#8e44ad]">
        <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-full bg-white flex items-center justify-center text-[#6a4c93] text-xs font-bold">
          BPS
        </div>
        <h1 className="font-bold text-xs lg:text-sm">BORCELLE PUBLIC SCHOOL</h1>
      </div>
      <div
        className="flex-1 py-4 px-2 h-[calc(100vh-160px)] overflow-y-auto"
        style={{
          scrollbarWidth: "none",
          msOverflowStyle: "none",
        }}
      >
        <nav className="mt-6">
          {menuItems.map((item) => {
            const isActive = pathname === item.href

            return (
              <button
                key={item.title}
                onClick={() => handleNavigation(item.href)}
                className={cn(
                  "flex items-center w-full px-4 py-3 text-left text-white hover:bg-[#3d2b5d] transition-all duration-200",
                  isActive && "bg-[#8e44ad]",
                  "group",
                )}
              >
                <div className="w-6 h-6 mr-3 flex items-center justify-center">
                  <span className={cn("text-white", isActive && "bg-white text-[#8e44ad] p-1 rounded")}>
                    <item.icon className="h-4 w-4" />
                  </span>
                </div>
                <span className="text-sm">{item.title}</span>
              </button>
            )
          })}
        </nav>
      </div>
      <div className="p-4 border-t border-[#8e44ad]">
        <button
          onClick={handleSignOut}
          className="flex items-center w-full px-4 py-3 text-left text-white hover:bg-[#3d2b5d] transition-all duration-200 rounded-md"
        >
          <div className="w-6 h-6 mr-3 flex items-center justify-center">
            <span className="text-white">
              <LogOut className="h-4 w-4" />
            </span>
          </div>
          <span className="text-sm">Sign Out</span>
        </button>
      </div>
    </div>
  )
}

// Also export as Sidebar for backward compatibility
export { DirectorSidebar as Sidebar }
