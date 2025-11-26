"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Eye, EyeOff } from "lucide-react"
import ParentAuthService from "@/lib/api/parent-auth-service"
import { toast, Toaster } from "sonner"

export default function LoginPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const response = await ParentAuthService.login({
        username,
        password,
      })

      toast.success(`Welcome, ${response.parent_name || response.username}!`)

      // Redirect to ward selection instead of dashboard
      setTimeout(() => {
        router.push("/ward-selection")
      }, 500)
    } catch (error: any) {
      console.error("Login error:", error)

      let errorMessage = "Login failed. Please try again."

      if (error.code === "ERR_NETWORK") {
        errorMessage = "Cannot connect to server. Please ensure the backend is running on port 8000."
      } else if (error.response?.status === 401) {
        errorMessage = "Invalid username or password."
      } else if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail
      }

      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-black flex flex-col">
      {/* Header */}
      <header className="bg-gray-200 py-2 px-4 flex justify-between items-center">
        <div className="flex items-center">
          <div className="w-10 h-10 rounded-full bg-teal-500 flex items-center justify-center mr-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-6 h-6"
            >
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c0 2 1 3 3 3h6c2 0 3-1 3-3v-5" />
            </svg>
          </div>
          <span className="font-bold text-base sm:text-lg text-black">BORCELLE PUBLIC SCHOOL</span>
        </div>
        <a href="#" className="text-black text-sm">
          Contact Us
        </a>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">Parent Portal</CardTitle>
            <p className="text-center text-gray-600">Sign in to access your child's information</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-10"
                    required
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>
              <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700" disabled={isLoading}>
                {isLoading ? "Signing In..." : "Sign In"}
              </Button>
              <Button type="button" variant="link" className="w-full">
                Forgot Password?
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
      <Toaster />
    </div>
  )
}
