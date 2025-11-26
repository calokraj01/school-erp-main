"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { DirectorSidebar } from "@/components/director/sidebar"
import AuthService from "@/lib/api/auth-service"
import { toast as sonnerToast } from "sonner"
import { Menu, X } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function DirectorLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [loading, setLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    const checkAuth = async () => {
      setLoading(true)
      const user = AuthService.getCurrentUser()

      if (!user) {
        sonnerToast.error("Please log in to access this page")
        router.push("/")
        return
      }

      if (user.role !== "director") {
        sonnerToast.error("You don't have permission to access this page")
        router.push("/")
        return
      }

      setLoading(false)
    }

    checkAuth()
  }, [router, pathname])

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-[#121212]">
      {/* Mobile Hamburger Button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <Button
          variant="outline"
          size="icon"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="bg-white/10 border-white/20 text-white hover:bg-white/20"
        >
          {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </Button>
      </div>

      {/* Sidebar Overlay for Mobile */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 bg-black/50 z-40" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <div
        className={`
        fixed lg:static inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ease-in-out
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
      `}
      >
        <DirectorSidebar setMobileMenuOpen={setSidebarOpen} />
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-x-hidden p-4 md:p-6 lg:ml-0">
        <div className="lg:hidden h-16" /> {/* Spacer for mobile hamburger */}
        {children}
      </main>
    </div>
  )
}
