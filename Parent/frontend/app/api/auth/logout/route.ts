import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")

    // Forward the request to your local backend
    const backendResponse = await fetch("http://localhost:8000/api/v1/parent/auth/logout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: token || "",
      },
    })

    const data = await backendResponse.json()

    if (!backendResponse.ok) {
      return NextResponse.json({ error: data.detail || "Logout failed" }, { status: backendResponse.status })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Logout API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
