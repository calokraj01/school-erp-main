"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

export default function RootPage() {
  const router = useRouter()

  useEffect(() => {
    // Check if user is logged in
    try {
      const isLoggedIn = localStorage.getItem("isLoggedIn") === "true"

      if (isLoggedIn) {
        router.push("/dashboard")
      } else {
        router.push("/login")
      }
    } catch (error) {
      // Handle case where localStorage is not available (SSR)
      router.push("/login")
    }
  }, [router])

  // Show a loading state while redirecting
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
    </div>
  )
}
