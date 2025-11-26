import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")

    // Forward the request to your local backend
    const backendResponse = await fetch("http://localhost:8000/api/v1/parent/auth/me", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: token || "",
      },
    })

    const data = await backendResponse.json()

    if (!backendResponse.ok) {
      return NextResponse.json({ error: data.detail || "Failed to get user info" }, { status: backendResponse.status })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Get user API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
