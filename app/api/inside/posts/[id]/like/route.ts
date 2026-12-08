import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { insideUser } from '@/lib/inside'

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const me = await insideUser()
  if ('error' in me) return NextResponse.json({ error: me.error }, { status: me.status })
  const db = createServiceClient()
  const { data: had } = await db.from('inside_likes').select('post_id').eq('post_id', id).eq('email', me.email).maybeSingle()
  if (had) await db.from('inside_likes').delete().eq('post_id', id).eq('email', me.email)
  else await db.from('inside_likes').insert({ post_id: id, email: me.email })
  const { count } = await db.from('inside_likes').select('post_id', { count: 'exact', head: true }).eq('post_id', id)
  return NextResponse.json({ liked: !had, likes: count || 0 })
}
