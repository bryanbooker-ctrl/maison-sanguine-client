import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { insideUser } from '@/lib/inside'

export async function GET() {
  const me = await insideUser()
  if ('error' in me) return NextResponse.json({ error: me.error }, { status: me.status })
  const db = createServiceClient()
  const { data: posts, error } = await db.from('inside_posts').select('*').order('created_at', { ascending: false }).limit(50)
  if (error) return NextResponse.json({ posts: [] })
  const ids = (posts || []).map(p => p.id)
  const { data: likes } = ids.length ? await db.from('inside_likes').select('post_id, email').in('post_id', ids) : { data: [] }
  return NextResponse.json({
    posts: (posts || []).map(p => {
      const l = (likes || []).filter(x => x.post_id === p.id)
      return {
        id: p.id, author: p.author_name, email: p.author_email, body: p.body, created_at: p.created_at,
        likes: l.length, liked: l.some(x => x.email === me.email),
        mine: p.author_email === me.email || me.roles.includes('direction'),
      }
    }),
  })
}

export async function POST(request: Request) {
  const me = await insideUser()
  if ('error' in me) return NextResponse.json({ error: me.error }, { status: me.status })
  const body = await request.json().catch(() => ({}))
  const text = typeof body.body === 'string' ? body.body.trim().slice(0, 2000) : ''
  if (!text) return NextResponse.json({ error: 'empty' }, { status: 400 })
  const db = createServiceClient()
  const { data, error } = await db.from('inside_posts').insert({ author_email: me.email, author_name: me.name || me.first, body: text }).select('*').single()
  if (error || !data) return NextResponse.json({ error: 'save' }, { status: 500 })
  return NextResponse.json({ post: { id: data.id, author: data.author_name, email: data.author_email, body: data.body, created_at: data.created_at, likes: 0, liked: false, mine: true } })
}
