"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { Menu } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { TeacherSidebar } from "@/components/teacher/sidebar"
import AuthService from "@/lib/api/auth-service"
import { Toaster } from "sonner"

export default function TeacherLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)

    // Check if user is authenticated and has the correct role
    const user = AuthService.getCurrentUser()
    if (!user || user.role !== "teacher") {
      router.push("/")
      return
    }
  }, [router])

  if (!isMounted) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      {/* Sidebar - Fixed for desktop */}
      <div className="hidden md:block w-64 bg-[#c33a62] fixed top-0 bottom-0 left-0 overflow-hidden z-10">
        <div className="flex items-center gap-2 p-4 bg-[#c33a62] text-white border-b border-[#a02e4f]">
          <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#c33a62] text-xs font-bold">
            BPS
          </div>
          <h1 className="font-bold text-sm">BORCELLE PUBLIC SCHOOL</h1>
        </div>
        <div className="flex flex-col h-[calc(100vh-72px)]">
          <TeacherSidebar />
        </div>
      </div>

      {/* Header - Fixed */}
      <header className="bg-gray-800 shadow-sm py-3 px-4 flex items-center justify-between fixed top-0 left-0 right-0 z-20 md:pl-64">
        <div className="flex items-center gap-3">
          {/* Mobile menu button - only visible on mobile */}
          <div className="md:hidden">
            <Button
              variant="ghost"
              size="icon"
              className="hover:bg-gray-700 text-white transition-all"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="h-6 w-6" />
              <span className="sr-only">Toggle menu</span>
            </Button>

            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetContent side="left" className="p-0 w-64 bg-[#c33a62] border-0" forceMount>
                <div className="h-full flex flex-col">
                  <div className="flex items-center gap-2 p-4 bg-[#c33a62] text-white border-b border-[#a02e4f]">
                    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#c33a62] text-xs font-bold">
                      BPS
                    </div>
                    <h1 className="font-bold text-sm">BORCELLE PUBLIC SCHOOL</h1>
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <TeacherSidebar setMobileMenuOpen={setMobileMenuOpen} />
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {/* Logo in header - visible on all screens */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-[#c33a62] flex items-center justify-center text-white text-xs font-bold">
              BPS
            </div>
            <h1 className="text-lg font-bold tracking-tight text-white hidden md:block">BORCELLE PUBLIC SCHOOL</h1>
            <h1 className="text-lg font-bold tracking-tight text-white md:hidden">BPS</h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 bg-[#1a1a1a] md:ml-64 pt-16 min-h-[calc(100vh-60px)]">
        <div className="container mx-auto max-w-7xl">{children}</div>
      </main>

      {/* Toast notifications */}
      <Toaster />
    </div>
  )
}
