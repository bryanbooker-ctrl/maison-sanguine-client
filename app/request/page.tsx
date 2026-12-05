'use client'

import { useEffect, useRef, useState } from 'react'
import './request.css'
import { createClient } from '@/lib/supabase'

type Edition = { slug: string; name: string; edition_date: string | null; is_open: boolean; kind?: string | null }
type Kind = 'night' | 'masterclass'

const ERRORS: Record<string, string> = {
  missing: 'Please complete all required fields.',
  edition: 'Requests for this night are currently closed.',
  duplicate: 'You have already requested an invitation for this night. You can follow it from your MS Account.',
  mc_edition: 'Bookings for this masterclass are currently closed.',
  mc_duplicate: 'You have already booked this masterclass. You can follow your booking from your MS Account.',
  auth: 'Your session has expired. Please log in again.',
  save: 'Your request could not be sent. Please try again.',
  age: 'Admission is reserved for guests aged 21 or older.',
  exists: 'An MS Account already exists with this email. Please log in from the Members side.',
  email: 'Please enter a valid email address.',
  password: 'Please choose a password of at least 8 characters.',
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

type Side = '' | 'member' | 'new'

const SIDES = ['member', 'new'] as const

export default function RequestPage() {
  const supabase = createClient()
  const [ready, setReady] = useState(false)
  const [editions, setEditions] = useState<Edition[]>([])
  const [kind, setKind] = useState<Kind>('night')
  const [f, setF] = useState({
    edition: '', first_name: '', last_name: '', email: '', password: '', phone: '', city: '', country: '',
    activity: '', instagram: '', website: '', places: '1', companion_name: '',
    partner_consent: false, consent: false,
  })
  const [birthYear, setBirthYear] = useState<number | null>(null)
  const [authed, setAuthed] = useState(false)
  const [side, setSide] = useState<Side>('')
  const [open, setOpen] = useState(false)
  const [img, setImg] = useState({ member: true, new: true })
  const [login, setLogin] = useState({ email: '', password: '' })
  const [loginErr, setLoginErr] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState('')
  const timer = useRef<number | null>(null)

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      const [{ data: p }, { data: eds }] = await Promise.all([
        user ? supabase.from('profiles').select('*').eq('id', user.id).single() : Promise.resolve({ data: null }),
        supabase.from('editions').select('*').eq('is_open', true).order('sort', { ascending: true }),
      ])
      const wanted = new URLSearchParams(window.location.search).get('edition') || ''
      const all = (eds || []) as Edition[]
      const k: Kind = all.find(e => e.slug === wanted)?.kind === 'masterclass' || wanted.startsWith('mc-') ? 'masterclass' : 'night'
      const list = all.filter(e => (e.kind === 'masterclass' ? 'masterclass' : 'night') === k)
      setKind(k)
      setEditions(list)
      setF(s => ({
        ...s,
        edition: list.some(e => e.slug === wanted) ? wanted : '',
        first_name: p?.first_name || user?.user_metadata?.first_name || '',
        last_name: p?.last_name || user?.user_metadata?.last_name || '',
        email: user?.email || '',
        phone: p?.phone || '',
      }))
      setAuthed(!!user)
      try {
        const y = Number(sessionStorage.getItem('ms_age'))
        if (y && new Date().getFullYear() - y >= 21) setBirthYear(y)
      } catch {}
      setReady(true)
    }
    load()
    return () => {
      if (timer.current) window.clearTimeout(timer.current)
    }
  }, [])

  const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const go = (s: Side) => {
    if (timer.current) window.clearTimeout(timer.current)
    setError('')
    setLoginErr('')
    setOpen(false)
    setSide(s)
    if (!s) { window.scrollTo({ top: 0 }); return }
    timer.current = window.setTimeout(() => {
      setOpen(true)
      window.scrollTo({ top: 0 })
    }, reduce() ? 0 : 820)
  }

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF(s => ({ ...s, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value }))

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
      phone: p?.phone || s.phone,
    }))
    setAuthed(true)
    setLoggingIn(false)
    window.scrollTo({ top: 0 })
  }

  const guest = !authed

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!f.edition || !f.first_name || !f.last_name || !f.phone || !f.city || !f.country || !f.activity || (f.places === '2' && !f.companion_name) || (guest && (!f.email || !f.password))) {
      setError(ERRORS.missing); return
    }
    if (guest && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) { setError(ERRORS.email); return }
    if (guest && f.password.length < 8) { setError(ERRORS.password); return }
    if (!f.consent) { setError('Please accept the processing of your information to send your request.'); return }
    setLoading(true)
    const { password, ...rest } = f
    const res = await fetch('/api/admissions', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...rest, birth_year: birthYear, ...(guest ? { email: f.email.trim(), password } : {}) }),
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok && guest) await supabase.auth.signInWithPassword({ email: f.email.trim(), password }).catch(() => null)
    setLoading(false)
    if (res.ok) { setDone(data.edition || ''); window.scrollTo({ top: 0 }) }
    else setError((kind === 'masterclass' && ERRORS['mc_' + data.error]) || ERRORS[data.error] || ERRORS.save)
  }

  const selected = editions.find(e => e.slug === f.edition)
  const mc = kind === 'masterclass'

  if (done) return (
    <main>
      <section className="ms-sign ms-sign--dark">
        <h1 className="ms-sign__title">
          <span>Request</span>
          <span className="ms-it">received</span>
        </h1>
        <div className="ms-sign__intro">
          {mc
            ? <>Thank you for booking {done}. Our team will confirm your booking by email, and you will then be able to complete your payment from your MS Account.</>
            : <>Thank you for your interest in {done}. Our selection committee will review your request and come back to you personally by email. You can follow your request at any time from your MS Account.</>}
        </div>
        <button className="ms-sign__btn" type="button" onClick={() => { window.location.href = '/dashboard?tab=experiences' }}>My MS Account</button>
      </section>
    </main>
  )

  if (!ready) return <main className="ms-acc" aria-busy="true" />

  const backBtn = side ? <button type="button" className="ms-split__back" onClick={() => go('')}>Back</button> : null

  const loginView = (
    <section className="ms-sign ms-sign--dark">
      {backBtn}
      <h1 className="ms-sign__title">
        <span>MS</span>
        <span className="ms-it">Members</span>
      </h1>
      <div className="ms-sign__intro">
        Log in to your MS Account to continue your request. Your details will be completed for you, and you can follow your request at any time from your account.
      </div>
      <div className="ms-sign__acc">
        <span>New to Maison Sanguine?</span>
        <button type="button" className="ms-split__link" onClick={() => go('new')}>{mc ? 'Book a masterclass' : 'Request access'}</button>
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
  )

  const formView = (
    <section className="ms-sign ms-sign--dark">
      {backBtn}
      {mc ? (
        <h1 className="ms-sign__title">
          <span>Book</span>
          <span className="ms-it">a masterclass</span>
        </h1>
      ) : (
        <h1 className="ms-sign__title">
          <span>Request</span>
          <span className="ms-it">{guest ? 'access' : 'an invitation'}</span>
        </h1>
      )}
      {mc ? (
        <div className="ms-sign__intro">
          {selected ? <>Your booking for <strong>{selected.name}</strong> will be confirmed by our team. </> : 'Each booking is confirmed by our team. '}
          You will receive our confirmation by email, then complete your payment from your MS Account.
        </div>
      ) : (
        <div className="ms-sign__intro">
          {selected ? <>Your request for <strong>{selected.name}</strong> will be reviewed personally by our selection committee. </> : 'Each request is reviewed personally by our selection committee. '}
          Admission is subject to approval and you will receive our answer by email.
          {guest ? ' Your MS Account is created with your request, so you can follow it at any time.' : ''}
        </div>
      )}
      {guest && (
        <div className="ms-sign__acc">
          <span>Already a member?</span>
          <button type="button" className="ms-split__link" onClick={() => go('member')}>Log in</button>
        </div>
      )}

      <form className="ms-sign__form" onSubmit={submit} noValidate>
        <div className="ms-sign__field">
          <label className="ms-sign__label" htmlFor="r-ed">{mc ? 'Masterclass *' : 'Night *'}</label>
          <select className={`ms-sign__input${f.edition ? '' : ' is-empty'}`} id="r-ed" value={f.edition} onChange={set('edition')}>
            <option value="">{mc ? 'Select a masterclass' : 'Select a night'}</option>
            {editions.map(e => <option key={e.slug} value={e.slug}>{e.name}</option>)}
          </select>
        </div>

        <div className="ms-sign__row ms-sign__row--2">
          <div className="ms-sign__field">
            <label className="ms-sign__label" htmlFor="r-fn">First name *</label>
            <input className="ms-sign__input" id="r-fn" autoComplete="given-name" value={f.first_name} onChange={set('first_name')} />
          </div>
          <div className="ms-sign__field">
            <label className="ms-sign__label" htmlFor="r-ln">Last name *</label>
            <input className="ms-sign__input" id="r-ln" autoComplete="family-name" value={f.last_name} onChange={set('last_name')} />
          </div>
        </div>

        <div className="ms-sign__row ms-sign__row--2">
          <div className="ms-sign__field">
            <label className="ms-sign__label" htmlFor="r-em">{guest ? 'Email *' : 'Email'}</label>
            {guest
              ? <input className="ms-sign__input" id="r-em" type="email" autoComplete="email" value={f.email} onChange={set('email')} />
              : <input className="ms-sign__input" id="r-em" type="email" value={f.email} readOnly />}
          </div>
          <div className="ms-sign__field">
            <label className="ms-sign__label" htmlFor="r-ph">Phone *</label>
            <input className="ms-sign__input" id="r-ph" type="tel" autoComplete="tel" value={f.phone} onChange={set('phone')} />
          </div>
        </div>

        {guest && (
          <div className="ms-sign__field">
            <label className="ms-sign__label" htmlFor="r-pw">Create your MS Account password *</label>
            <input className="ms-sign__input" id="r-pw" type="password" autoComplete="new-password" value={f.password} onChange={set('password')} />
          </div>
        )}

        <div className="ms-sign__row ms-sign__row--2">
          <div className="ms-sign__field">
            <label className="ms-sign__label" htmlFor="r-ci">City *</label>
            <input className="ms-sign__input" id="r-ci" autoComplete="address-level2" value={f.city} onChange={set('city')} />
          </div>
          <div className="ms-sign__field">
            <label className="ms-sign__label" htmlFor="r-co">Country *</label>
            <input className="ms-sign__input" id="r-co" autoComplete="country-name" value={f.country} onChange={set('country')} />
          </div>
        </div>

        <div className="ms-sign__field">
          <label className="ms-sign__label" htmlFor="r-ac">Field of activity *</label>
          <input className="ms-sign__input" id="r-ac" autoComplete="organization-title" value={f.activity} onChange={set('activity')} />
        </div>

        <div className="ms-sign__row ms-sign__row--2">
          <div className="ms-sign__field">
            <label className="ms-sign__label" htmlFor="r-ig">Instagram</label>
            <input className="ms-sign__input" id="r-ig" placeholder="@" value={f.instagram} onChange={set('instagram')} />
          </div>
          <div className="ms-sign__field">
            <label className="ms-sign__label" htmlFor="r-ws">Website or portfolio</label>
            <input className="ms-sign__input" id="r-ws" type="url" inputMode="url" autoComplete="url" value={f.website} onChange={set('website')} />
          </div>
        </div>

        <div className="ms-sign__row ms-sign__row--2">
          <div className="ms-sign__field">
            <label className="ms-sign__label" htmlFor="r-pl">Number of places *</label>
            <select className="ms-sign__input" id="r-pl" value={f.places} onChange={set('places')}>
              <option value="1">1 place</option>
              <option value="2">2 places</option>
            </select>
          </div>
          {f.places === '2' && (
            <div className="ms-sign__field">
              <label className="ms-sign__label" htmlFor="r-cp">Companion full name *</label>
              <input className="ms-sign__input" id="r-cp" value={f.companion_name} onChange={set('companion_name')} />
            </div>
          )}
        </div>

        <label className="ms-sign__check">
          <input type="checkbox" checked={f.partner_consent} onChange={set('partner_consent')} />
          <span>{mc
            ? 'I agree that the photos and videos taken during the masterclass, in which I may appear, can be used by Maison Sanguine and its partners.'
            : 'I agree that the photos and videos taken during the night, in which I may appear, can be used by Maison Sanguine and its partners.'}</span>
        </label>

        <label className="ms-sign__check">
          <input type="checkbox" checked={f.consent} onChange={set('consent')} />
          <span>{mc
            ? 'I agree that Maison Sanguine processes my information to manage my booking and contact me about it.'
            : 'I agree that Maison Sanguine processes my information to review my request and contact me about it.'}</span>
        </label>

        {error && <p className="ms-sign__err ms-sign__err--send" role="alert">{error}</p>}
        <button className="ms-sign__btn" type="submit" disabled={loading}>
          {loading ? 'Sending' : mc ? 'Send my booking' : 'Send my request'}
        </button>
      </form>
    </section>
  )

  if (authed && !side) return (
    <main>
      {!birthYear && <AgeGate onPass={setBirthYear} kind={kind} />}
      <div className={birthYear ? '' : 'ms-split-gated'} aria-hidden={!birthYear}>{formView}</div>
    </main>
  )

  const CAP = {
    member: {
      t: ['MS', 'Members'],
      d: 'Already a member of the House? Log in to your MS Account to request your invitation.',
      go: 'Log in',
    },
    new: {
      t: mc ? ['Book', 'a masterclass'] : ['Request', 'access'],
      d: mc ? 'New to Maison Sanguine? Book your place, our team will confirm it personally.' : 'New to Maison Sanguine? Submit your request, the House reviews each one personally.',
      go: mc ? 'Book' : 'Request access',
    },
  }

  return (
    <main>
      {!birthYear && <AgeGate onPass={setBirthYear} kind={kind} />}
      <section
        className={'ms-split' + (side ? ' is-' + side : ' is-idle') + (open ? ' is-open' : '')}
        aria-hidden={!birthYear}
      >
        {!open && (
          <a className="ms-split__x" href={eventPage()} aria-label="Close">
            <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              <path d="M2 2l10 10M12 2L2 12" />
            </svg>
          </a>
        )}
        {SIDES.map(k => {
          const on = side === k
          const c = CAP[k]
          return (
            <div key={k} className={'ms-split__p ms-split__p--' + k + (on ? ' is-on' : '')}>
              <div className="ms-split__bg">
                {img[k] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={k === 'member' ? '/request/members.jpg' : '/request/access.jpg'} alt="" draggable={false} onError={() => setImg(s => ({ ...s, [k]: false }))} />
                )}
              </div>
              <div className="ms-split__shade" />
              {open && on ? (
                <div className="ms-split__body">{k === 'member' && !authed ? loginView : formView}</div>
              ) : (
                <div className="ms-split__cap" onClick={() => !side && go(k)}>
                  <div className="ms-split__t" role="heading" aria-level={2}>
                    <div>{c.t[0]}</div>
                    <div className="ms-split__it">{c.t[1]}</div>
                  </div>
                  <p className="ms-split__d">{c.d}</p>
                  <button type="button" className="ms-split__go" tabIndex={side ? -1 : 0} onClick={e => { e.stopPropagation(); if (!side) go(k) }}>
                    {c.go}
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </section>
    </main>
  )
}
