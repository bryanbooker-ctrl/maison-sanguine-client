import { NextResponse } from 'next/server'
import { expireOverdue } from '@/lib/payments'

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }
  const expired = await expireOverdue()
  return NextResponse.json({ ok: true, expired })
}
