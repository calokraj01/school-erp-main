"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"
import { authAPI } from "./api-client"

// Define types
type User = {
  id: number
  username: string
  name?: string
  email?: string
}

type AuthContextType = {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
  error: string | null
}

// Create context
const AuthContext = createContext<AuthContextType | undefined>(undefined)

// Provider component
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Check if user is already logged in
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem("token")
      if (token) {
        try {
          const userData = await authAPI.getCurrentUser()
          setUser({
            id: userData.id,
            username: userData.username || "",
            name: userData.name,
            email: userData.email,
          })
        } catch (err) {
          // Token might be invalid, clear it
          localStorage.removeItem("token")
        }
      }
      setIsLoading(false)
    }

    checkAuth()
  }, [])

  // Login function
  const login = async (username: string, password: string) => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await authAPI.login(username, password)
      localStorage.setItem("token", response.access_token)
      setUser({
        id: response.user_id,
        username: response.username,
      })

      // Get additional user info
      try {
        const userData = await authAPI.getCurrentUser()
        setUser((prev) => ({
          ...prev!,
          name: userData.name,
          email: userData.email,
        }))
      } catch (err) {
        // Continue even if we can't get additional info
        console.error("Couldn't fetch user details", err)
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || "Login failed. Please check your credentials.")
      throw err
    } finally {
      setIsLoading(false)
    }
  }

  // Logout function
  const logout = async () => {
    setIsLoading(true)
    try {
      await authAPI.logout()
    } catch (err) {
      // Continue with logout even if API call fails
      console.error("Logout API call failed", err)
    } finally {
      localStorage.removeItem("token")
      setUser(null)
      setIsLoading(false)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        logout,
        error,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// Hook for using auth context
export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}

export default AuthContext
