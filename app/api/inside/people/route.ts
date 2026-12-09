import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { insideUser } from '@/lib/inside'

const DOMAIN = '@maisonsanguine.com'
const FIELDS = 'email, first_name, last_name, job_title, entity, roles, active'

const clean = (v: unknown, max = 120) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '')
const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/['’\s]+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/^-+|-+$/g, '')
const canManage = (roles: string[]) => roles.includes('direction') || roles.includes('it')

export async function GET() {
  const me = await insideUser()
  if ('error' in me) return NextResponse.json({ error: me.error }, { status: me.status })
  const db = createServiceClient()
  const { data, error } = await db.from('inside_staff').select(FIELDS).order('last_name', { ascending: true })
  if (error) return NextResponse.json({ people: [], manage: canManage(me.roles) })
  const people = (data || []).filter(p => p.active !== false).map(p => ({
    email: p.email as string,
    first: (p.first_name as string) || '',
    last: (p.last_name as string) || '',
    title: (p.job_title as string) || '',
    entity: (p.entity as string) || 'Maison Sanguine',
    roles: Array.isArray(p.roles) ? (p.roles as string[]) : [],
  }))
  return NextResponse.json({ people, manage: canManage(me.roles) })
}

export async function POST(request: Request) {
  const me = await insideUser()
  if ('error' in me) return NextResponse.json({ error: me.error }, { status: me.status })
  if (!canManage(me.roles)) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  const b = await request.json().catch(() => ({}))
  const first = clean(b.first, 60), last = clean(b.last, 60), title = clean(b.title), entity = clean(b.entity) || 'Maison Sanguine'
  if (!first || !last || !title) return NextResponse.json({ error: 'missing' }, { status: 400 })
  const email = (clean(b.email, 160).toLowerCase() || `${slug(first)}.${slug(last)}${DOMAIN}`)
  if (!/^[a-z0-9._-]+@maisonsanguine\.com$/.test(email)) return NextResponse.json({ error: 'email' }, { status: 400 })
  const roles = Array.isArray(b.roles) ? (b.roles as unknown[]).filter((r): r is string => typeof r === 'string').slice(0, 12) : []

  const db = createServiceClient()
  const { data: known } = await db.from('inside_staff').select('email').eq('email', email).maybeSingle()
  if (known) return NextResponse.json({ error: 'exists' }, { status: 409 })

  const row = { email, first_name: first, last_name: last, job_title: title, entity, roles, active: true, must_change: false }
  const { error: saved } = await db.from('inside_staff').insert(row)
  if (saved) return NextResponse.json({ error: 'storage', detail: saved.message }, { status: 500 })
  return NextResponse.json({ person: { email, first, last, title, entity, roles }, password: null, emailed: false, existing: true })
}

export async function PATCH(request: Request) {
  const me = await insideUser()
  if ('error' in me) return NextResponse.json({ error: me.error }, { status: me.status })
  if (!canManage(me.roles)) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  const b = await request.json().catch(() => ({}))
  const email = clean(b.email, 160).toLowerCase()
  if (!email) return NextResponse.json({ error: 'missing' }, { status: 400 })
  const patch: Record<string, unknown> = {}
  if ('first' in b) { const v = clean(b.first, 60); if (!v) return NextResponse.json({ error: 'missing' }, { status: 400 }); patch.first_name = v }
  if ('last' in b) { const v = clean(b.last, 60); if (!v) return NextResponse.json({ error: 'missing' }, { status: 400 }); patch.last_name = v }
  if ('title' in b) { const v = clean(b.title); if (!v) return NextResponse.json({ error: 'missing' }, { status: 400 }); patch.job_title = v }
  if ('entity' in b) patch.entity = clean(b.entity) || 'Maison Sanguine'
  if (Array.isArray(b.roles)) patch.roles = (b.roles as unknown[]).filter((r): r is string => typeof r === 'string').slice(0, 12)
  if (typeof b.active === 'boolean') patch.active = b.active
  if (!Object.keys(patch).length) return NextResponse.json({ error: 'empty' }, { status: 400 })
  const { error } = await createServiceClient().from('inside_staff').update(patch).eq('email', email)
  if (error) return NextResponse.json({ error: 'storage' }, { status: 500 })
  return NextResponse.json({ ok: true })
}
