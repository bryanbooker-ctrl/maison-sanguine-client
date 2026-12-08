import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { insideUser } from '@/lib/inside'

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const me = await insideUser()
  if ('error' in me) return NextResponse.json({ error: me.error }, { status: me.status })
  const db = createServiceClient()
  const { data: post } = await db.from('inside_posts').select('author_email').eq('id', id).maybeSingle()
  if (!post) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  if (post.author_email !== me.email && !me.roles.includes('direction')) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  await db.from('inside_posts').delete().eq('id', id)
  return NextResponse.json({ ok: true })
}
