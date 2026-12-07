'use client'

import { useEffect, useRef, useState } from 'react'
import './request.css'
import { createClient } from '@/lib/supabase'
import AuthSplit from '@/app/site/AuthSplit'
import Pick from './Pick'
import Behind from './Behind'
import { BEHIND_COPY, BEHIND_ITEMS } from './behind-data'

type Edition = { slug: string; name: string; edition_date: string | null; is_open: boolean; kind?: string | null }
type Kind = 'night' | 'masterclass'

const ERRORS: Record<string, string> = {
  missing: 'Please complete all required fields.',
  edition: 'Requests for this night are currently closed.',
  duplicate: 'An Access Request has already been submitted for this night with this email address. You will be notified by email once a decision has been made.',
  mc_edition: 'Bookings for this masterclass are currently closed.',
  mc_duplicate: 'You have already booked this masterclass. You can follow your booking from your MS Account.',
  auth: 'Your session has expired. Please log in again.',
  save: 'Your request could not be sent. Please try again.',
  age: 'Admission is reserved for guests aged 21 or older.',
  exists: 'An MS Account already exists with this email. Please log in from the Members side.',
  email: 'Please enter a valid email address.',
  password: 'Please choose a password of at least 8 characters.',
  code: 'This code is not valid. Please check it and try again.',
  expired: 'This code has expired. Please request a new one.',
  locked: 'Too many attempts. Please request a new code.',
  wait: 'Please wait a few seconds before requesting a new code.',
  send: 'The code could not be sent. Please try again.',
}

const REQUIREMENTS = [
  'Each application is personally reviewed by our selection committee. Admission is not guaranteed.',
  'Invitations are personal and non-transferable. A valid government-issued photo ID will be required during the confirmation process.',
]

const EVENT_PAGES = ['aspen-winter-edition', 'new-york-spring-edition', 'rite-of-summer-saint-tropez', 'msnye-2027-rio-de-janeiro']

const MC_PAGES = ['introduction-to-mixology', 'the-architecture-of-a-night', 'scenography']

function eventPage() {
  const slug = typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('edition') || ''
  if (slug.startsWith('mc-')) {
    const page = MC_PAGES.find(p => slug.startsWith(`mc-${p}`))
    return page ? `https://maisonsanguine.com/masterclasses/${page}` : 'https://maisonsanguine.com/masterclasses'
  }
  const NIGHTS: Record<string, string> = {
    'aspen-winter-edition': 'https://maisonsanguine.com/night-collection/winter-edition/saturday-february-20-2027',
    'new-york-spring-edition': 'https://maisonsanguine.com/night-collection/spring-edition/monday-may-3-2027',
    'rite-of-summer-saint-tropez': 'https://maisonsanguine.com/night-collection/rite-of-summer/saturday-july-24-2027',
    'paris-fall-edition': 'https://maisonsanguine.com/night-collection/fall-edition/saturday-october-2-2027',
    'msnye-2027-rio-de-janeiro': 'https://maisonsanguine.com/night-collection/msnye/friday-december-31-2027',
  }
  if (NIGHTS[slug]) return NIGHTS[slug]
  return EVENT_PAGES.includes(slug) ? `https://maisonsanguine.com/event/${slug}` : 'https://maisonsanguine.com/night-collection'
}

function toTop() {
  window.scrollTo({ top: 0 })
  document.querySelector('.ms-auth__main')?.scrollTo({ top: 0 })
}

function CodeBoxes({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([])
  useEffect(() => { refs.current[0]?.focus() }, [])
  const put = (i: number, raw: string) => {
    const digits = raw.replace(/\D/g, '')
    const arr = value.padEnd(6, ' ').split('')
    if (digits.length > 1) {
      digits.slice(0, 6 - i).split('').forEach((c, k) => { arr[i + k] = c })
      onChange(arr.join('').replace(/\s/g, '').slice(0, 6))
      refs.current[Math.min(i + digits.length, 5)]?.focus()
      return
    }
    arr[i] = digits || ' '
    onChange(arr.join('').trimEnd().replace(/ /g, ''))
    if (digits && i < 5) refs.current[i + 1]?.focus()
  }
  return (
    <div className="ms-code__boxes">
      {Array.from({ length: 6 }, (_, i) => (
        <input
          key={i}
          ref={el => { refs.current[i] = el }}
          className="ms-code__d"
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          aria-label={`Code digit ${i + 1}`}
          maxLength={6}
          disabled={disabled}
          value={value[i] || ''}
          onChange={e => put(i, e.target.value)}
          onKeyDown={e => { if (e.key === 'Backspace' && !value[i] && i > 0) refs.current[i - 1]?.focus() }}
        />
      ))}
    </div>
  )
}

function AgeGate({ onPass, kind }: { onPass: (year: number) => void; kind: Kind }) {
  const [d, setD] = useState(['', '', '', ''])
  const [err, setErr] = useState('')
  const [under, setUnder] = useState(false)
  const refs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => { refs.current[0]?.focus() }, [])

  const type = (i: number, v: string) => {
    const digits = v.replace(/\D/g, '')
    if (digits.length > 1) {
      const next = [...d]
      digits.slice(0, 4 - i).split('').forEach((c, k) => { next[i + k] = c })
      setD(next); setErr('')
      refs.current[Math.min(i + digits.length, 3)]?.focus()
      return
    }
    const next = [...d]; next[i] = digits; setD(next); setErr('')
    if (digits && i < 3) refs.current[i + 1]?.focus()
  }

  const key = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !d[i] && i > 0) refs.current[i - 1]?.focus()
  }

  const enter = (e: React.FormEvent) => {
    e.preventDefault()
    const year = Number(d.join(''))
    const now = new Date().getFullYear()
    if (d.join('').length !== 4 || year < now - 110 || year > now) { setErr('Please enter your year of birth.'); return }
    if (now - year < 21) { setErr(ERRORS.age); setUnder(true); return }
    try { sessionStorage.setItem('ms_age', String(year)) } catch {}
    onPass(year)
  }

  return (
    <div className="ms-gate" role="dialog" aria-modal="true" aria-labelledby="ms-gate-t">
      <form className="ms-gate__in" onSubmit={enter} noValidate>
        <p className="ms-gate__lead" id="ms-gate-t">
          {kind === 'masterclass'
            ? 'Maison Sanguine masterclasses are reserved for participants aged 21 or older. Please enter your year of birth to continue.'
            : 'Admission to Maison Sanguine nights is reserved for guests aged 21 or older. Please enter your year of birth to continue.'}
        </p>
        <div className="ms-gate__year">
          {d.map((v, i) => (
            <input
              key={i}
              ref={el => { refs.current[i] = el }}
              className="ms-gate__digit"
              inputMode="numeric"
              autoComplete={i === 0 ? 'bday-year' : 'off'}
              aria-label={`Year of birth, digit ${i + 1}`}
              placeholder="Y"
              value={v}
              disabled={under}
              onChange={e => type(i, e.target.value)}
              onKeyDown={e => key(i, e)}
            />
          ))}
        </div>
        <p className="ms-gate__err" role="alert">{err}</p>
        {under
          ? <button className="ms-gate__btn" type="button" onClick={() => { window.location.href = eventPage() }}>Back</button>
          : <button className="ms-gate__btn" type="submit">Enter</button>}
        {!under && <a className="ms-gate__back" href={eventPage()}>Back</a>}
        <ul className="ms-gate__req">
          {REQUIREMENTS.map(r => <li key={r}>{r}</li>)}
        </ul>
      </form>
    </div>
  )
}

type Side = 'member' | 'new'

const COUNTRY_CODES = 'AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG KP MK NO OM PK PW PS PA PG PY PE PH PL PT PR QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW'.split(' ')

function countryNames() {
  try {
    const d = new Intl.DisplayNames(['en'], { type: 'region' })
    return COUNTRY_CODES.map(c => d.of(c) || c).sort((a, b) => a.localeCompare(b))
  } catch {
    return COUNTRY_CODES
  }
}

const ACTIVITIES = [
  'Art & Culture', 'Fashion & Luxury', 'Music & Entertainment', 'Film & Media', 'Design & Architecture',
  'Business & Entrepreneurship', 'Finance & Investment', 'Technology & Innovation', 'Hospitality & Lifestyle',
  'Real Estate', 'Sports', 'Law & Consulting', 'Science & Healthcare', 'Other', 'Prefer not to say',
]

const MAX_GUESTS = 3

const TERMS = [
  {
    t: 'Admission Policy',
    p: [
      'Each Access Request is reviewed individually by the Maison. Admission depends on the capacity of each edition, the authenticity of the request and the respect of the rules of the House. It is never guaranteed and is confirmed only by email.',
      'Invitations are personal and non-transferable. A valid government-issued photo ID will be required to confirm a reservation and at the entrance.',
    ],
  },
  {
    t: 'Code of Conduct',
    p: [
      'Maison Sanguine nights rest on respect, discretion and elegance. Every guest is expected to treat other guests, artists and teams with courtesy.',
      'Any behaviour contrary to these principles may lead to the guest being asked to leave, without refund, and to the end of any future admission.',
    ],
  },
  {
    t: 'Dress Code',
    p: [
      'An elegant evening attire is expected at every night. The dress code of each edition is communicated with the admission confirmation. The Maison may refuse entry to any guest whose attire does not match it.',
    ],
  },
  {
    t: 'Booking & Cancellation Policy',
    p: [
      'A reservation is confirmed only after admission and full payment from your MS Account. The cancellation conditions of each edition are specified at the time of booking.',
    ],
    link: { label: 'Read the events terms and conditions', href: '/legal/events-terms-and-conditions' },
  },
  {
    t: 'Privacy Policy',
    p: [
      'The information you share is used only to review your request, organise your admission and contact you about it. It is never sold and is kept for the time required by this purpose.',
    ],
    link: { label: 'Read the privacy notice', href: '/legal/privacy-notice' },
  },
]

const STEPS: { t: [string, string]; lead: string }[] = [
  { t: ['Personal', 'information'], lead: 'Tell us who you are. Your email address will be used for every exchange with the Maison.' },
  { t: ['Nationality &', 'residence'], lead: 'Where you live helps the Maison organise its services around you.' },
  { t: ['Field of', 'activity'], lead: 'Share the field you work in.' },
  { t: ['Your', 'Instagram'], lead: 'This question is optional.' },
  { t: ['Website or', 'portfolio'], lead: 'This question is optional.' },
  { t: ['Your', 'attendance'], lead: 'Let us know if you will be joined by guests for this night.' },
  { t: ['Terms &', 'conditions'], lead: 'Please read the conditions of the Maison, then confirm each of them to submit your request.' },
]

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function RequestPage() {
  const supabase = createClient()
  const [ready, setReady] = useState(false)
  const [editions, setEditions] = useState<Edition[]>([])
  const [kind, setKind] = useState<Kind>('night')
  const [preset, setPreset] = useState(false)
  const [f, setF] = useState({
    edition: '', first_name: '', last_name: '', email: '', nationality: '', country: '', activity: '',
    instagram: '', website: '', guests: '' as '' | 'no' | 'yes', count: 1, names: ['', '', ''],
    c_admission: false, c_booking: false, c_review: false, partner_consent: false, marketing: false,
  })
  const [birthYear, setBirthYear] = useState<number | null>(null)
  const [ageAsk, setAgeAsk] = useState(false)
  const [authed, setAuthed] = useState(false)
  const [side, setSide] = useState<Side>('new')
  const [login, setLogin] = useState({ email: '', password: '' })
  const [loginErr, setLoginErr] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [verify, setVerify] = useState('')
  const [code, setCode] = useState('')
  const [codeErr, setCodeErr] = useState('')
  const [checking, setChecking] = useState(false)
  const [resent, setResent] = useState(false)
  const [vcOn, setVcOn] = useState(false)
  const [doneText, setDoneText] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [thanksOut, setThanksOut] = useState(false)
  const [behind, setBehind] = useState(false)
  const [countries] = useState(countryNames)

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      const [{ data: p }, { data: eds }] = await Promise.all([
        user ? supabase.from('profiles').select('*').eq('id', user.id).single() : Promise.resolve({ data: null }),
        supabase.from('editions').select('*').eq('is_open', true).order('sort', { ascending: true }),
      ])
      const qs = new URLSearchParams(window.location.search)
      const wanted = qs.get('edition') || ''
      setSide(qs.get('as') === 'member' ? 'member' : 'new')
      const all = (eds || []) as Edition[]
      const k: Kind = all.find(e => e.slug === wanted)?.kind === 'masterclass' || wanted.startsWith('mc-') ? 'masterclass' : 'night'
      const list = all.filter(e => (e.kind === 'masterclass' ? 'masterclass' : 'night') === k)
      const has = list.some(e => e.slug === wanted)
      setKind(k)
      setEditions(list)
      setPreset(has)
      setF(s => ({
        ...s,
        edition: has ? wanted : '',
        first_name: p?.first_name || user?.user_metadata?.first_name || '',
        last_name: p?.last_name || user?.user_metadata?.last_name || '',
        email: user?.email || '',
        country: p?.country || '',
      }))
      setAuthed(!!user)
      try {
        const y = Number(sessionStorage.getItem('ms_age'))
        if (y && new Date().getFullYear() - y >= 21) setBirthYear(y)
      } catch {}
      setReady(true)
    }
    load()
  }, [])

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setError('')
    setF(s => ({ ...s, [k]: v }))
  }

  const goStep = (n: number) => {
    setError('')
    setDir(n > step ? 1 : -1)
    setStep(n)
    toTop()
  }

  const doLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginErr('')
    if (!login.email || !login.password) { setLoginErr(ERRORS.missing); return }
    setLoggingIn(true)
    const { data, error: err } = await supabase.auth.signInWithPassword({ email: login.email.trim(), password: login.password })
    if (err || !data.user) { setLoginErr(err?.message || ERRORS.save); setLoggingIn(false); return }
    const u = data.user
    const { data: p } = await supabase.from('profiles').select('*').eq('id', u.id).single()
    setF(s => ({
      ...s,
      first_name: p?.first_name || u.user_metadata?.first_name || s.first_name,
      last_name: p?.last_name || u.user_metadata?.last_name || s.last_name,
      email: u.email || '',
      country: p?.country || s.country,
    }))
    setAuthed(true)
    setLoggingIn(false)
    toTop()
  }

  const check = (n: number) => {
    if (n === 0) {
      if (!f.edition || !f.first_name.trim() || !f.last_name.trim() || !f.email.trim()) return ERRORS.missing
      if (!EMAIL_RE.test(f.email.trim())) return ERRORS.email
    }
    if (n === 1 && !f.country) return 'Please select your country of residence.'
    if (n === 2 && !f.activity) return 'Please select your field of activity.'
    if (n === 5) {
      if (!f.guests) return 'Please let us know if you will be accompanied.'
      if (f.guests === 'yes' && f.names.slice(0, f.count).some(x => !x.trim())) return 'Please enter the full name of each guest.'
    }
    if (n === 6 && (!f.c_admission || !f.c_booking || !f.c_review)) return 'Please accept the conditions to submit your request.'
    return ''
  }

  const next = (e: React.FormEvent) => {
    e.preventDefault()
    const err = check(step)
    if (err) { setError(err); return }
    if (step < STEPS.length - 1) goStep(step + 1)
    else send(birthYear)
  }

  const send = async (year: number | null) => {
    setLoading(true)
    setError('')
    const guests = f.guests === 'yes' ? f.count : 0
    const res = await fetch('/api/admissions', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        edition: f.edition, first_name: f.first_name, last_name: f.last_name, email: f.email.trim(),
        nationality: f.nationality, country: f.country, activity: f.activity, instagram: f.instagram, website: f.website,
        places: guests + 1, guests: f.names.slice(0, guests).map(x => x.trim()),
        partner_consent: f.partner_consent, marketing_consent: f.marketing,
        consent: f.c_admission && f.c_booking && f.c_review, birth_year: year,
      }),
    })
    const data = await res.json().catch(() => ({}))
    setLoading(false)
    if (res.ok && data.verify) {
      if (!verify) { setCode(''); setCodeErr(''); setResent(false); requestAnimationFrame(() => requestAnimationFrame(() => setVcOn(true))) }
      setVerify(data.email || f.email.trim())
      return
    }
    if (res.ok) { finish(); return }
    if (data.error === 'birth') { setAgeAsk(true); return }
    setError((kind === 'masterclass' && ERRORS['mc_' + data.error]) || ERRORS[data.error] || ERRORS.save)
  }

  const finish = () => {
    setLeaving(true)
    window.setTimeout(() => {
      setDone(true)
      toTop()
      window.setTimeout(() => setDoneText(true), 2300)
      window.setTimeout(() => setThanksOut(true), 7200)
      window.setTimeout(() => setBehind(true), 8100)
    }, 800)
  }

  const confirm = async (value: string) => {
    if (value.length !== 6 || checking) return
    setChecking(true)
    setCodeErr('')
    const res = await fetch('/api/admissions/verify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: verify, code: value }),
    })
    const data = await res.json().catch(() => ({}))
    setChecking(false)
    if (res.ok) {
      setVcOn(false)
      window.setTimeout(() => { setVerify(''); finish() }, 450)
      return
    }
    setCode('')
    setCodeErr((kind === 'masterclass' && ERRORS['mc_' + data.error]) || ERRORS[data.error] || ERRORS.save)
  }

  const closeCode = () => {
    setVcOn(false)
    window.setTimeout(() => { setVerify(''); setCode(''); setCodeErr('') }, 450)
  }

  const resend = async () => {
    setCodeErr('')
    setResent(false)
    await send(birthYear)
    setResent(true)
  }

  const selected = editions.find(e => e.slug === f.edition)
  const mc = kind === 'masterclass'

  if (!ready) return <main className="ms-acc" aria-busy="true" />

  if (done) return (
    <main>
      <section className="ms-sign ms-sign--dark ms-req ms-done-page">
        {behind ? (
          <Behind items={BEHIND_ITEMS} eyebrow={BEHIND_COPY.eyebrow} title={BEHIND_COPY.title} text={BEHIND_COPY.text} />
        ) : (
        <div key="done" className={'ms-done' + (doneText ? ' is-up' : '') + (thanksOut ? ' is-out' : '')} role="status" aria-live="polite">
          <div className="ms-done__g">
            <div className="ms-done__icon" aria-label="Request received">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            </div>
            <p className="ms-done__t">Thank you for your interest in Maison Sanguine. We will be in touch by email regarding the next steps of your experience.</p>
          </div>
        </div>
        )}
      </section>
    </main>
  )

  const codeView = !verify ? null : (
    <div className={'ms-vc' + (vcOn ? ' is-on' : '')} role="dialog" aria-modal="true" aria-label="Verify your email">
      <button type="button" className="ms-vc__x" aria-label="Close" onClick={closeCode}>
        <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" /></svg>
      </button>
      <section className="ms-sign ms-sign--dark ms-req ms-vc__in">
        <h1 className="ms-sign__title">
          <span>Verify</span>
          <span className="ms-it">your email</span>
        </h1>
        <div className="ms-sign__intro">
          A six-digit code has been sent to <strong>{verify}</strong>. Enter it below to submit your Access Request. The code expires in 15 minutes.
        </div>
        <form className="ms-sign__form" onSubmit={e => { e.preventDefault(); confirm(code) }} noValidate>
          <CodeBoxes value={code} disabled={checking} onChange={v => { setCode(v); setCodeErr(''); if (v.length === 6) confirm(v) }} />
          {codeErr && <p className="ms-sign__err ms-sign__err--send" role="alert">{codeErr}</p>}
          {error && <p className="ms-sign__err ms-sign__err--send" role="alert">{error}</p>}
          <button className="ms-sign__btn" type="submit" disabled={checking || code.length !== 6}>
            {checking ? 'Verifying' : 'Confirm'}
          </button>
        </form>
        <p className="ms-code__again">
          Did not receive it?{' '}
          <button type="button" className="ms-split__link" onClick={resend} disabled={loading}>{loading ? 'Sending' : 'Send a new code'}</button>
          {resent && !error ? <span> A new code has been sent.</span> : null}
        </p>
      </section>
    </div>
  )

  const gated = !birthYear && ((side === 'new' && !authed) || ageAsk)
  const pass = (y: number) => {
    setBirthYear(y)
    if (ageAsk) {
      setAgeAsk(false)
      send(y)
    }
  }

  if (side === 'member' && !authed) return (
    <main>
      <AuthSplit image="/request/login.jpg">
      <section className="ms-sign ms-sign--dark ms-req">
        <h1 className="ms-sign__title">
          <span>Continue with</span>
          <span className="ms-it">My MS</span>
        </h1>
        <div className="ms-sign__intro">
          Log in to your MS Account to continue your request. Your details will be completed for you.
        </div>
        <form className="ms-sign__form" onSubmit={doLogin} noValidate>
          <div className="ms-sign__field">
            <label className="ms-sign__label" htmlFor="l-em">Email *</label>
            <input className="ms-sign__input" id="l-em" type="email" autoComplete="email" value={login.email} onChange={e => setLogin(s => ({ ...s, email: e.target.value }))} />
          </div>
          <div className={`ms-sign__field${loginErr ? ' is-err' : ''}`}>
            <label className="ms-sign__label" htmlFor="l-pw">Password *</label>
            <input className="ms-sign__input" id="l-pw" type="password" autoComplete="current-password" value={login.password} onChange={e => setLogin(s => ({ ...s, password: e.target.value }))} />
            {loginErr && <p className="ms-sign__err" role="alert">{loginErr}</p>}
          </div>
          <button className="ms-sign__btn" type="submit" disabled={loggingIn}>{loggingIn ? 'Signing in' : 'Continue'}</button>
        </form>
      </section>
      </AuthSplit>
    </main>
  )

  const termsDoc = (
    <div className="ms-terms">
      <div className="ms-terms__t" role="heading" aria-level={2}>
        <div>Terms &amp;</div>
        <div className="ms-terms__it">conditions</div>
      </div>
      {TERMS.map(t => (
        <div key={t.t} className="ms-terms__s">
          <div className="ms-terms__h" role="heading" aria-level={3}>{t.t}</div>
          {t.p.map(x => <p key={x}>{x}</p>)}
          {t.link && <a href={t.link.href} target="_blank" rel="noreferrer">{t.link.label}</a>}
        </div>
      ))}
    </div>
  )

  const s = STEPS[step]
  const last = step === STEPS.length - 1
  const pad = (n: number) => String(n).padStart(2, '0')

  return (
    <main>
      {gated && <AgeGate onPass={pass} kind={kind} />}
      <div className={(gated ? 'ms-split-gated' : '') + (leaving ? ' ms-leave' : '')} aria-hidden={gated || leaving}>
        <AuthSplit image="/request/form.jpg" aside={step === STEPS.length - 1 ? termsDoc : null}>
        <section className="ms-sign ms-sign--dark ms-req">
          <div className="ms-req__top">
            <span>Access Request</span>
            <span>{pad(step + 1)} / {pad(STEPS.length)}</span>
          </div>
          <div className="ms-req__bar"><i style={{ transform: `scaleX(${(step + 1) / STEPS.length})` }} /></div>

          <div key={step} className={'ms-req__step ' + (dir > 0 ? 'is-fwd' : 'is-back')}>
            {step > 0 && (
              <button type="button" className="ms-req__back" onClick={() => goStep(step - 1)}>Back</button>
            )}
            <h1 className={'ms-sign__title' + (last ? ' ms-req__mobile' : '')}>
              <span>{s.t[0]}</span>
              <span className="ms-it">{s.t[1]}</span>
            </h1>
            <div className="ms-sign__intro">
              {step === 0 && selected ? <>Your request for <strong>{selected.name}</strong> will be reviewed personally by the Maison. </> : null}
              {s.lead}
            </div>

            <form className="ms-sign__form" onSubmit={next} noValidate>
              {step === 0 && (
                <>
                  {!preset && (
                    <div className="ms-sign__field">
                      <label className="ms-sign__label" htmlFor="r-ed">{mc ? 'Masterclass *' : 'Night *'}</label>
                      <select className={`ms-sign__input${f.edition ? '' : ' is-empty'}`} id="r-ed" value={f.edition} onChange={e => set('edition', e.target.value)}>
                        <option value="">{mc ? 'Select a masterclass' : 'Select a night'}</option>
                        {editions.map(e => <option key={e.slug} value={e.slug}>{e.name}</option>)}
                      </select>
                    </div>
                  )}
                  <div className="ms-sign__row ms-sign__row--2">
                    <div className="ms-sign__field">
                      <label className="ms-sign__label" htmlFor="r-fn">First name *</label>
                      <input className="ms-sign__input" id="r-fn" autoComplete="given-name" value={f.first_name} onChange={e => set('first_name', e.target.value)} />
                    </div>
                    <div className="ms-sign__field">
                      <label className="ms-sign__label" htmlFor="r-ln">Last name *</label>
                      <input className="ms-sign__input" id="r-ln" autoComplete="family-name" value={f.last_name} onChange={e => set('last_name', e.target.value)} />
                    </div>
                  </div>
                  <div className="ms-sign__field">
                    <label className="ms-sign__label" htmlFor="r-em">Email address *</label>
                    <input className="ms-sign__input" id="r-em" type="email" autoComplete="email" value={f.email} readOnly={authed} onChange={e => set('email', e.target.value)} />
                  </div>
                </>
              )}

              {step === 1 && (
                <div className="ms-sign__row ms-sign__row--2">
                  <div className="ms-sign__field">
                    <label className="ms-sign__label" htmlFor="r-na">Nationality</label>
                    <Pick id="r-na" value={f.nationality} options={countries} search onChange={v => set('nationality', v)} />
                  </div>
                  <div className="ms-sign__field">
                    <label className="ms-sign__label" htmlFor="r-co">Country of residence *</label>
                    <Pick id="r-co" value={f.country} options={countries} search onChange={v => set('country', v)} />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="ms-sign__field">
                  <label className="ms-sign__label" htmlFor="r-ac">Field of activity *</label>
                  <Pick id="r-ac" value={f.activity} options={ACTIVITIES} onChange={v => set('activity', v)} />
                </div>
              )}

              {step === 3 && (
                <div className="ms-sign__field">
                  <label className="ms-sign__label" htmlFor="r-ig">Instagram</label>
                  <input className="ms-sign__input" id="r-ig" placeholder="@" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={f.instagram} onChange={e => set('instagram', e.target.value)} />
                </div>
              )}

              {step === 4 && (
                <div className="ms-sign__field">
                  <label className="ms-sign__label" htmlFor="r-ws">Website or portfolio</label>
                  <input className="ms-sign__input" id="r-ws" type="url" inputMode="url" autoComplete="url" autoCapitalize="none" value={f.website} onChange={e => set('website', e.target.value)} />
                </div>
              )}

              {step === 5 && (
                <>
                  <p className="ms-req__q">Will you be attending with guests?</p>
                  <div className="ms-req__choices" role="radiogroup">
                    {([['no', 'No, I will be attending alone.'], ['yes', 'Yes, I will be accompanied.']] as const).map(([v, label]) => (
                      <button key={v} type="button" role="radio" aria-checked={f.guests === v} className={'ms-req__choice' + (f.guests === v ? ' is-on' : '')} onClick={() => set('guests', v)}>
                        <i aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                  {f.guests === 'yes' && (
                    <div className="ms-req__more">
                      <p className="ms-req__q">How many guests will be accompanying you?</p>
                      <div className="ms-req__count" role="radiogroup">
                        {Array.from({ length: MAX_GUESTS }, (_, i) => i + 1).map(n => (
                          <button key={n} type="button" role="radio" aria-checked={f.count === n} className={'ms-req__num' + (f.count === n ? ' is-on' : '')} onClick={() => set('count', n)}>{n}</button>
                        ))}
                      </div>
                      {Array.from({ length: f.count }, (_, i) => (
                        <div className="ms-sign__field" key={i}>
                          <label className="ms-sign__label" htmlFor={'r-g' + i}>Guest {i + 1} full name *</label>
                          <input className="ms-sign__input" id={'r-g' + i} value={f.names[i]} onChange={e => set('names', f.names.map((x, j) => (j === i ? e.target.value : x)))} />
                        </div>
                      ))}
                      <p className="ms-req__note">Each accompanying guest is subject to individual admission confirmation.</p>
                    </div>
                  )}
                </>
              )}

              {step === 6 && (
                <>
                  <div className="ms-req__inline">{termsDoc}</div>
                  <label className="ms-sign__check">
                    <input type="checkbox" checked={f.c_admission} onChange={e => set('c_admission', e.target.checked)} />
                    <span>I have read and agree to the Admission Policy and Code of Conduct. *</span>
                  </label>
                  <label className="ms-sign__check">
                    <input type="checkbox" checked={f.c_booking} onChange={e => set('c_booking', e.target.checked)} />
                    <span>I have read and agree to the applicable booking and cancellation terms. *</span>
                  </label>
                  <label className="ms-sign__check">
                    <input type="checkbox" checked={f.c_review} onChange={e => set('c_review', e.target.checked)} />
                    <span>I acknowledge that submitting this request does not guarantee admission. *</span>
                  </label>
                  <label className="ms-sign__check">
                    <input type="checkbox" checked={f.partner_consent} onChange={e => set('partner_consent', e.target.checked)} />
                    <span>I agree that the photos and videos taken during the night, in which I may appear, can be used by Maison Sanguine and its partners.</span>
                  </label>
                  <label className="ms-sign__check">
                    <input type="checkbox" checked={f.marketing} onChange={e => set('marketing', e.target.checked)} />
                    <span>I would like to receive news and invitations from Maison Sanguine.</span>
                  </label>
                </>
              )}

              {error && <p className="ms-sign__err ms-sign__err--send" role="alert">{error}</p>}
              <button className="ms-sign__btn" type="submit" disabled={loading}>
                {loading ? 'Sending' : last ? 'Submit Access Request' : 'Continue'}
              </button>
            </form>
          </div>
        </section>
        </AuthSplit>
      </div>
      {codeView}
    </main>
  )
}
