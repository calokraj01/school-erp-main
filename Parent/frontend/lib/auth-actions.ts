"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"

// Mock authentication for v0.dev environment
// In production, this would connect to your real backend
export async function loginAction(formData: FormData) {
  const username = formData.get("username") as string
  const password = formData.get("password") as string

  // Basic validation
  if (!username || !password) {
    return { error: "Please enter both username and password" }
  }

  // Simulate backend authentication
  // In production, this would make actual API calls to your FastAPI backend
  try {
    // Mock successful authentication
    const mockResponse = {
      access_token: `jwt_token_${Date.now()}`,
      token_type: "bearer",
      user_id: 1,
      username: username,
    }

    // Set secure HTTP-only cookies
    cookies().set("parentToken", mockResponse.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    })

    cookies().set("parentUserId", mockResponse.user_id.toString(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
    })

    cookies().set("parentUsername", mockResponse.username, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
    })

    cookies().set("isLoggedIn", "true", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
    })

    return { success: true }
  } catch (error) {
    console.error("Login error:", error)
    return { error: "Login failed. Please try again." }
  }
}

export async function logoutAction() {
  // Clear all authentication cookies
  cookies().delete("parentToken")
  cookies().delete("parentUserId")
  cookies().delete("parentUsername")
  cookies().delete("isLoggedIn")

  redirect("/login")
}

export async function getCurrentUser() {
  const isLoggedIn = cookies().get("isLoggedIn")?.value === "true"

  if (!isLoggedIn) {
    return null
  }

  const userId = cookies().get("parentUserId")?.value
  const username = cookies().get("parentUsername")?.value

  return {
    id: userId ? Number.parseInt(userId) : null,
    username: username || null,
  }
}
