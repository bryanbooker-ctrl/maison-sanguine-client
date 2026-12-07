import { createHash, randomInt } from 'crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { emails, sendEmail } from './email'

const clean = (v: unknown, max = 120) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export const MAX_PLACES = 4
export const CODE_TTL_MIN = 15
export const CODE_MAX_TRIES = 5

export type AdmissionData = {
  edition_slug: string
  first_name: string
  last_name: string
  phone: string
  city: string
  country: string
  nationality: string
  instagram: string
  activity: string
  website: string
  places: number
  companion_name: string
  birth_year: number
  partner_consent: boolean
  marketing_consent: boolean
}

type Fail = { error: string; status: number }

export function parseAdmission(body: Record<string, unknown>): { data: AdmissionData; guests: string[]; consent: boolean } {
  let website = clean(body.website, 200)
  if (website && !/^https?:\/\//i.test(website)) website = `https://${website}`
  const asked = Math.round(Number(body.places) || 1)
  const places = Math.min(Math.max(asked, 1), MAX_PLACES)
  const guests = (Array.isArray(body.guests) ? body.guests : []).map(g => clean(g, 120)).filter(Boolean).slice(0, places - 1)
  return {
    data: {
      edition_slug: clean(body.edition, 80),
      first_name: clean(body.first_name, 60),
      last_name: clean(body.last_name, 60),
      phone: clean(body.phone, 40),
      city: clean(body.city, 80),
      country: clean(body.country, 80),
      nationality: clean(body.nationality, 80),
      instagram: clean(body.instagram, 60).replace(/^@+/, ''),
      activity: clean(body.activity, 120),
      website,
      places,
      companion_name: guests.join(', '),
      birth_year: Number(body.birth_year) || 0,
      partner_consent: !!body.partner_consent,
      marketing_consent: !!body.marketing_consent,
    },
    guests,
    consent: !!body.consent,
  }
}

export function checkAdmission(d: AdmissionData, guests: string[], consent: boolean): Fail | null {
  if (!d.edition_slug || !d.first_name || !d.last_name || !d.country || !d.activity || !consent || guests.length !== d.places - 1) {
    return { error: 'missing', status: 400 }
  }
  return null
}

export function checkAge(year: number): Fail | null {
  const now = new Date().getFullYear()
  if (!Number.isInteger(year) || year < now - 110 || now - year < 21) return { error: 'age', status: 400 }
  return null
}

export async function openEdition(admin: SupabaseClient, slug: string) {
  const { data } = await admin.from('editions').select('*').eq('slug', slug).single()
  return data && data.is_open ? data : null
}

export function isEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
}

export function newCode() {
  return String(randomInt(0, 1000000)).padStart(6, '0')
}

export function hashCode(code: string, email: string) {
  return createHash('sha256').update(`${code}:${email}:${process.env.SUPABASE_SERVICE_ROLE_KEY || ''}`).digest('hex')
}

export async function guestAccount(admin: SupabaseClient, email: string, first_name: string, last_name: string): Promise<{ uid: string } | Fail> {
  const { data: known } = await admin.from('profiles').select('id').ilike('email', email).limit(1)
  if (known && known.length) return { uid: known[0].id }
  const { data: created, error } = await admin.auth.admin.createUser({
    email, email_confirm: true, user_metadata: { first_name, last_name },
  })
  if (error || !created.user) {
    console.error('guest account', error?.status, error?.message)
    const taken = /already|registered|exists/i.test(error?.message || '')
    return { error: taken ? 'exists' : 'save', status: taken ? 409 : 500 }
  }
  return { uid: created.user.id }
}

export function ipHash(request: Request) {
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || request.headers.get('x-real-ip') || ''
  if (!ip) return null
  return createHash('sha256').update(`${ip}:${process.env.SUPABASE_SERVICE_ROLE_KEY || ''}`).digest('hex').slice(0, 24)
}

export async function saveAdmission(
  admin: SupabaseClient,
  uid: string,
  email: string,
  d: AdmissionData,
  edition: { name: string; kind?: string | null },
  ip: string | null = null,
): Promise<{ ok: true; edition: string } | Fail> {
  const { data: existing } = await admin.from('admissions').select('id')
    .eq('user_id', uid).eq('edition_slug', d.edition_slug).in('status', ['pending', 'accepted', 'paid']).limit(1)
  if (existing && existing.length) return { error: 'duplicate', status: 409 }

  const base = {
    user_id: uid, edition_slug: d.edition_slug, email, first_name: d.first_name, last_name: d.last_name,
    phone: d.phone || null, city: d.city || null, country: d.country,
    instagram: d.instagram || null, places: Math.min(d.places, 2), companion_name: d.companion_name || null,
    activity: d.activity, website: d.website || null, birth_year: d.birth_year, partner_consent: d.partner_consent,
  }
  let { error } = await admin.from('admissions').insert({
    ...base, places: d.places, nationality: d.nationality || null,
    marketing_consent: d.marketing_consent, terms_accepted_at: new Date().toISOString(), ip_hash: ip,
  })
  if (error) {
    console.error('admissions insert', error.code, error.message)
    ;({ error } = await admin.from('admissions').insert(base))
    if (error) {
      console.error('admissions insert fallback', error.code, error.message)
      return { error: 'save', status: 500 }
    }
  }

  await admin.from('profiles').update({ first_name: d.first_name, last_name: d.last_name, ...(d.phone ? { phone: d.phone } : {}) }).eq('id', uid)

  if (edition.kind === 'masterclass') await sendEmail(email, 'Your booking has been received', emails.bookingReceived(edition.name, d.first_name))
  else await sendEmail(email, 'Your request has been received', emails.received(edition.name, d.first_name))
  const adminList = (process.env.ADMIN_EMAILS || '').split(',').map(e => e.trim()).filter(Boolean)
  if (adminList.length) {
    await sendEmail(adminList, `${edition.kind === 'masterclass' ? 'New masterclass booking' : 'New admission request'}: ${d.first_name} ${d.last_name}, ${edition.name}`, emails.adminNew({
      Edition: edition.name, Name: `${d.first_name} ${d.last_name}`, Email: email, Phone: d.phone || null,
      Nationality: d.nationality || null, Residence: d.country, Activity: d.activity,
      Instagram: d.instagram ? `@${d.instagram}` : null, Website: d.website || null,
      Places: d.places, Guests: d.companion_name || null,
      'Partner content': d.partner_consent ? 'Accepted' : 'Declined',
      'News and invitations': d.marketing_consent ? 'Accepted' : 'Declined', 'Birth year': d.birth_year,
    }))
  }
  return { ok: true, edition: edition.name }
}
