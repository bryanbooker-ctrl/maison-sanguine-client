import { NextResponse } from 'next/server'
import { createUserClient, createServiceClient } from '@/lib/supabase-server'
import { emails, sendEmail } from '@/lib/email'

const clean = (v: unknown, max = 120) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

const MAX_PLACES = 4

export async function POST(request: Request) {
  const supabase = await createUserClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user && !user.email) return NextResponse.json({ error: 'auth' }, { status: 401 })

  const body = await request.json().catch(() => ({}))
  const edition_slug = clean(body.edition, 80)
  const first_name = clean(body.first_name, 60)
  const last_name = clean(body.last_name, 60)
  const phone = clean(body.phone, 40)
  const city = clean(body.city, 80)
  const country = clean(body.country, 80)
  const nationality = clean(body.nationality, 80)
  const instagram = clean(body.instagram, 60).replace(/^@+/, '')
  const activity = clean(body.activity, 120)
  let website = clean(body.website, 200)
  if (website && !/^https?:\/\//i.test(website)) website = `https://${website}`
  const asked = Math.round(Number(body.places) || 1)
  const places = Math.min(Math.max(asked, 1), MAX_PLACES)
  const guests = (Array.isArray(body.guests) ? body.guests : []).map((g: unknown) => clean(g, 120)).filter(Boolean).slice(0, places - 1)
  const companion_name = guests.join(', ')
  let birth_year = Number(body.birth_year) || 0
  const partner_consent = !!body.partner_consent
  const marketing_consent = !!body.marketing_consent
  const thisYear = new Date().getFullYear()
  const guestEmail = clean(body.email, 160).toLowerCase()

  if (!user && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail)) return NextResponse.json({ error: 'email' }, { status: 400 })

  if (!edition_slug || !first_name || !last_name || !country || !activity || !body.consent || guests.length !== places - 1) {
    return NextResponse.json({ error: 'missing' }, { status: 400 })
  }

  const admin = createServiceClient()

  if (user && !birth_year) {
    const { data: prev } = await admin.from('admissions').select('birth_year')
      .eq('user_id', user.id).not('birth_year', 'is', null).order('created_at', { ascending: false }).limit(1)
    birth_year = Number(prev?.[0]?.birth_year) || 0
    if (!birth_year) return NextResponse.json({ error: 'birth' }, { status: 400 })
  }

  if (!Number.isInteger(birth_year) || birth_year < thisYear - 110 || thisYear - birth_year < 21) {
    return NextResponse.json({ error: 'age' }, { status: 400 })
  }

  const { data: edition } = await admin.from('editions').select('*').eq('slug', edition_slug).single()
  if (!edition || !edition.is_open) return NextResponse.json({ error: 'edition' }, { status: 400 })

  let uid = user?.id || ''
  let email = user?.email || ''

  if (!user) {
    email = guestEmail
    const { data: known } = await admin.from('profiles').select('id').ilike('email', guestEmail).limit(1)
    if (known && known.length) {
      uid = known[0].id
    } else {
      const { data: created, error: cErr } = await admin.auth.admin.createUser({
        email: guestEmail, email_confirm: true, user_metadata: { first_name, last_name },
      })
      if (cErr || !created.user) {
        const taken = /already|registered|exists/i.test(cErr?.message || '')
        return NextResponse.json({ error: taken ? 'exists' : 'save' }, { status: taken ? 409 : 500 })
      }
      uid = created.user.id
    }
  }

  const { data: existing } = await admin.from('admissions').select('id')
    .eq('user_id', uid).eq('edition_slug', edition_slug).in('status', ['pending', 'accepted', 'paid']).limit(1)
  if (existing && existing.length) return NextResponse.json({ error: 'duplicate' }, { status: 409 })

  const { error } = await admin.from('admissions').insert({
    user_id: uid, edition_slug, email, first_name, last_name, phone: phone || null, city: city || null, country,
    nationality: nationality || null, instagram: instagram || null, places, companion_name: companion_name || null,
    activity, website: website || null, birth_year, partner_consent, marketing_consent,
    terms_accepted_at: new Date().toISOString(),
  })
  if (error) return NextResponse.json({ error: 'save' }, { status: 500 })

  await admin.from('profiles').update({ first_name, last_name, ...(phone ? { phone } : {}) }).eq('id', uid)

  if (edition.kind === 'masterclass') await sendEmail(email, 'Your booking has been received', emails.bookingReceived(edition.name, first_name))
  else await sendEmail(email, 'Your request has been received', emails.received(edition.name, first_name))
  const adminList = (process.env.ADMIN_EMAILS || '').split(',').map(e => e.trim()).filter(Boolean)
  if (adminList.length) {
    await sendEmail(adminList, `${edition.kind === 'masterclass' ? 'New masterclass booking' : 'New admission request'}: ${first_name} ${last_name}, ${edition.name}`, emails.adminNew({
      Edition: edition.name, Name: `${first_name} ${last_name}`, Email: email, Phone: phone || null,
      Nationality: nationality || null, Residence: country, Activity: activity,
      Instagram: instagram ? `@${instagram}` : null, Website: website || null,
      Places: places, Guests: companion_name || null,
      'Partner content': partner_consent ? 'Accepted' : 'Declined',
      'News and invitations': marketing_consent ? 'Accepted' : 'Declined', 'Birth year': birth_year,
    }))
  }

  return NextResponse.json({ ok: true, edition: edition.name })
}
