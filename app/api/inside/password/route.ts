import { NextResponse } from 'next/server'
import { randomBytes, scryptSync, timingSafeEqual } from 'crypto'
import { createClient } from '@supabase/supabase-js'
import { createUserClient, createServiceClient } from '@/lib/supabase-server'

const hash = (password: string) => {
  const salt = randomBytes(16).toString('hex')
  return salt + ':' + scryptSync(password, salt, 64).toString('hex')
}
const same = (password: string, stored: string) => {
  const [salt, key] = stored.split(':')
  if (!salt || !key) return false
  const a = scryptSync(password, salt, 64)
  const b = Buffer.from(key, 'hex')
  return a.length === b.length && timingSafeEqual(a, b)
}

const rules = (p: string) => p.length >= 12 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p) && /[^A-Za-z0-9]/.test(p)

export async function POST(request: Request) {
  const supabase = await createUserClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) return NextResponse.json({ error: 'auth' }, { status: 401 })
  const email = user.email.toLowerCase()

  const body = await request.json().catch(() => ({}))
  const current = typeof body.current === 'string' ? body.current : ''
  const next = typeof body.next === 'string' ? body.next : ''
  if (!current || !next) return NextResponse.json({ error: 'missing' }, { status: 400 })
  if (!rules(next)) return NextResponse.json({ error: 'weak' }, { status: 400 })
  if (next === current) return NextResponse.json({ error: 'reused' }, { status: 400 })

  const check = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: false } })
  const { error: wrong } = await check.auth.signInWithPassword({ email, password: current })
  if (wrong) return NextResponse.json({ error: 'current' }, { status: 400 })

  const service = createServiceClient()
  const { data: past } = await service.from('inside_password_history').select('hash').eq('email', email)
  if ((past || []).some(r => same(next, r.hash as string))) return NextResponse.json({ error: 'reused' }, { status: 400 })

  const { error: upd } = await service.auth.admin.updateUserById(user.id, { password: next })
  if (upd) return NextResponse.json({ error: 'update' }, { status: 500 })

  const known = (past || []).some(r => same(current, r.hash as string))
  await service.from('inside_password_history').insert([...(known ? [] : [{ email, hash: hash(current) }]), { email, hash: hash(next) }])
  const now = new Date().toISOString()
  const { data: staff } = await service.from('inside_staff').select('email').eq('email', email).maybeSingle()
  const { error: saved } = staff
    ? await service.from('inside_staff').update({ password_changed_at: now, must_change: false }).eq('email', email)
    : await service.from('inside_staff').insert({ email, password_changed_at: now, must_change: false })
  if (saved) return NextResponse.json({ error: 'storage', detail: saved.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
