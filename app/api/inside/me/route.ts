import { NextResponse } from 'next/server'
import { insideUser } from '@/lib/inside'

export async function GET() {
  const me = await insideUser()
  if ('error' in me) return NextResponse.json({ error: me.error }, { status: me.status })
  return NextResponse.json(me)
}
