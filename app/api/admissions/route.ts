import { NextResponse } from 'next/server'
import { createUserClient, createServiceClient } from '@/lib/supabase-server'
import { emails, sendEmail } from '@/lib/email'
import { CODE_TTL_MIN, checkAdmission, checkAge, hashCode, isEmail, newCode, openEdition, ipHash, parseAdmission, saveAdmission } from '@/lib/admissions'

export async function POST(request: Request) {
  const supabase = await createUserClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user && !user.email) return NextResponse.json({ error: 'auth' }, { status: 401 })

  const body = await request.json().catch(() => ({}))
  const { data: d, guests, consent } = parseAdmission(body)
  const email = user?.email || (typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 160) : '')

  if (!user && !isEmail(email)) return NextResponse.json({ error: 'email' }, { status: 400 })
  const bad = checkAdmission(d, guests, consent)
  if (bad) return NextResponse.json({ error: bad.error }, { status: bad.status })

  const admin = createServiceClient()

  if (user && !d.birth_year) {
    const { data: prev } = await admin.from('admissions').select('birth_year')
      .eq('user_id', user.id).not('birth_year', 'is', null).order('created_at', { ascending: false }).limit(1)
    d.birth_year = Number(prev?.[0]?.birth_year) || 0
    if (!d.birth_year) return NextResponse.json({ error: 'birth' }, { status: 400 })
  }

  const age = checkAge(d.birth_year)
  if (age) return NextResponse.json({ error: age.error }, { status: age.status })

  const edition = await openEdition(admin, d.edition_slug)
  if (!edition) return NextResponse.json({ error: 'edition' }, { status: 400 })

  if (user) {
    const res = await saveAdmission(admin, user.id, email, d, edition, ipHash(request))
    if ('error' in res) return NextResponse.json({ error: res.error }, { status: res.status })
    return NextResponse.json({ ok: true, edition: res.edition })
  }

  const { data: known } = await admin.from('profiles').select('id').ilike('email', email).limit(1)
  if (known && known.length) {
    const { data: existing } = await admin.from('admissions').select('id')
      .eq('user_id', known[0].id).eq('edition_slug', d.edition_slug).in('status', ['pending', 'accepted', 'paid']).limit(1)
    if (existing && existing.length) return NextResponse.json({ error: 'duplicate' }, { status: 409 })
  }

  const { data: last } = await admin.from('access_codes').select('created_at').eq('email', email).maybeSingle()
  if (last && Date.now() - new Date(last.created_at).getTime() < 30000) return NextResponse.json({ error: 'wait' }, { status: 429 })

  const code = newCode()
  const { error } = await admin.from('access_codes').upsert({
    email, code_hash: hashCode(code, email), payload: d, attempts: 0,
    expires_at: new Date(Date.now() + CODE_TTL_MIN * 60000).toISOString(), created_at: new Date().toISOString(),
  })
  if (error) return NextResponse.json({ error: 'save' }, { status: 500 })

  const sent = await sendEmail(email, `${code} is your Maison Sanguine code`, emails.accessCode(code, d.first_name))
  if ('ok' in sent && !sent.ok) return NextResponse.json({ error: 'send' }, { status: 502 })

  return NextResponse.json({ verify: true, email })
}
