import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase-server'
import { CODE_MAX_TRIES, guestAccount, hashCode, isEmail, openEdition, ipHash, saveAdmission, type AdmissionData } from '@/lib/admissions'

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 160) : ''
  const code = typeof body.code === 'string' ? body.code.replace(/\D/g, '') : ''
  if (!isEmail(email) || code.length !== 6) return NextResponse.json({ error: 'code' }, { status: 400 })

  const admin = createServiceClient()
  const { data: row } = await admin.from('access_codes').select('*').eq('email', email).maybeSingle()
  if (!row || new Date(row.expires_at).getTime() < Date.now()) return NextResponse.json({ error: 'expired' }, { status: 410 })
  if (row.attempts >= CODE_MAX_TRIES) return NextResponse.json({ error: 'locked' }, { status: 429 })

  if (row.code_hash !== hashCode(code, email)) {
    await admin.from('access_codes').update({ attempts: row.attempts + 1 }).eq('email', email)
    return NextResponse.json({ error: row.attempts + 1 >= CODE_MAX_TRIES ? 'locked' : 'code' }, { status: 400 })
  }

  const d = row.payload as AdmissionData
  const edition = await openEdition(admin, d.edition_slug)
  if (!edition) return NextResponse.json({ error: 'edition' }, { status: 400 })

  const account = await guestAccount(admin, email, d.first_name, d.last_name)
  if ('error' in account) return NextResponse.json({ error: account.error }, { status: account.status })

  const res = await saveAdmission(admin, account.uid, email, d, edition, ipHash(request))
  if ('error' in res && res.error !== 'duplicate') return NextResponse.json({ error: res.error }, { status: res.status })

  await admin.from('access_codes').delete().eq('email', email)
  if ('error' in res) return NextResponse.json({ error: res.error }, { status: res.status })
  return NextResponse.json({ ok: true, edition: res.edition })
}
