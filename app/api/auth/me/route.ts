import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const token = request.cookies.get('access_token')?.value
  if (!token) {
    return NextResponse.json(null, { status: 401 })
  }

  const res = await fetch('http://localhost:8000/api/v1/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!res.ok) {
    return NextResponse.json(null, { status: 401 })
  }

  return NextResponse.json(await res.json())
}
