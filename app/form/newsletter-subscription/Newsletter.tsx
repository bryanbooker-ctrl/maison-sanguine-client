'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import AuthSplit from '@/app/site/AuthSplit'
import Pick from '@/app/request/Pick'
import { createClient } from '@/lib/supabase'
import '@/app/request/request.css'

const SALUTATIONS = ['Mr.', 'Mrs.', 'Ms.', 'Mx.', 'Prefer not to say']

const COUNTRY_CODES = 'AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PS PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW'.split(' ')

function countryNames() {
  try {
    const d = new Intl.DisplayNames(['en'], { type: 'region' })
    return COUNTRY_CODES.map(c => d.of(c) || c).sort((a, b) => a.localeCompare(b))
  } catch {
    return COUNTRY_CODES
  }
}

const STEPS: { t: [string, string]; lead: string }[] = [
  { t: ['Get the', 'Latest News'], lead: 'Be the first to receive the latest news on our Maison, nights and upcoming events.' },
  { t: ['A few', 'details'], lead: 'Tell us a little more about you, so that our news reflects your interests.' },
]

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)

export default function Newsletter() {
  const [authed, setAuthed] = useState(false)
  const [f, setF] = useState({ email: '', salutation: '', first: '', last: '', country: '' })
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const countries = useMemo(() => countryNames(), [])

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return
      const { data: p } = await supabase.from('profiles').select('first_name, last_name').eq('id', user.id).maybeSingle()
      setAuthed(true)
      setF(v => ({ ...v, email: user.email || v.email, first: p?.first_name || v.first, last: p?.last_name || v.last }))
    })
  }, [])

  const set = (k: keyof typeof f, v: string) => { setF(x => ({ ...x, [k]: v })); setError('') }

  const toTop = () => {
    window.scrollTo({ top: 0 })
    document.querySelector('.ms-auth__main')?.scrollTo({ top: 0 })
  }

  const goStep = (n: number) => { setDir(n > step ? 1 : -1); setStep(n); setError(''); toTop() }

  const next = async (e: React.FormEvent) => {
    e.preventDefault()
    if (step === 0) {
      const email = f.email.trim()
      if (!isEmail(email)) { setError('Please enter a valid email address.'); return }
      set('email', email)
      goStep(1)
      return
    }
    setLoading(true)
    const res = await fetch('/api/newsletter', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: f.email.trim(), salutation: f.salutation, first: f.first.trim(), last: f.last.trim(), country: f.country }),
    }).catch(() => null)
    setLoading(false)
    if (!res || !res.ok) { setError('Your subscription could not be sent. Please try again in a moment.'); return }
    setDir(1); setDone(true); toTop()
  }

  const s = STEPS[step]
  const pad = (n: number) => String(n).padStart(2, '0')

  return (
    <main>
      <AuthSplit image="/request/newsletter.jpg">
        <section className="ms-sign ms-sign--dark ms-req">
          {done ? (
            <div key="done" className="ms-req__step is-fwd">
              <h1 className="ms-sign__title">
                <span>Thank you</span>
                <span className="ms-it">For subscribing</span>
              </h1>
              <div className="ms-sign__intro">You will soon receive the latest news from Maison Sanguine.</div>
            </div>
          ) : (
            <>
              <div className="ms-req__top">
                <span>Newsletter</span>
                <span>{pad(step + 1)} / {pad(STEPS.length)}</span>
              </div>
              <div className="ms-req__bar"><i style={{ transform: `scaleX(${(step + 1) / STEPS.length})` }} /></div>

              <div key={step} className={'ms-req__step ' + (dir > 0 ? 'is-fwd' : 'is-back')}>
                {step > 0 && (
                  <button type="button" className="ms-req__back" onClick={() => goStep(step - 1)}>Back</button>
                )}
                <h1 className="ms-sign__title">
                  <span>{s.t[0]}</span>
                  <span className="ms-it">{s.t[1]}</span>
                </h1>
                <div className="ms-sign__intro">{s.lead}</div>

                {step === 0 && !authed && (
                  <div className="ms-sign__acc">
                    <span>Already have an account?</span>{' '}
                    <Link className="ms-sign__login" href="/auth/login?next=/form/newsletter-subscription">Log in</Link>
                  </div>
                )}

                <form className="ms-sign__form" onSubmit={next} noValidate>
                  {step === 0 && (
                    <div className={`ms-sign__field${error ? ' is-err' : ''}`}>
                      <label className="ms-sign__label" htmlFor="n-em">Email</label>
                      <input className="ms-sign__input" id="n-em" type="email" inputMode="email" autoComplete="email" autoCapitalize="off" spellCheck={false}
                        placeholder="Enter your email address" value={f.email} readOnly={authed} onChange={e => set('email', e.target.value)} />
                    </div>
                  )}

                  {step === 1 && (
                    <>
                      <div className="ms-sign__field">
                        <label className="ms-sign__label" htmlFor="n-sa">Salutation</label>
                        <Pick id="n-sa" value={f.salutation} options={SALUTATIONS} placeholder="Salutation" onChange={v => set('salutation', v)} />
                      </div>
                      <div className="ms-sign__row ms-sign__row--2">
                        <div className="ms-sign__field">
                          <label className="ms-sign__label" htmlFor="n-fn">First name</label>
                          <input className="ms-sign__input" id="n-fn" autoComplete="given-name" placeholder="Fill in your first name" value={f.first} onChange={e => set('first', e.target.value)} />
                        </div>
                        <div className="ms-sign__field">
                          <label className="ms-sign__label" htmlFor="n-ln">Last name</label>
                          <input className="ms-sign__input" id="n-ln" autoComplete="family-name" placeholder="Fill in your last name" value={f.last} onChange={e => set('last', e.target.value)} />
                        </div>
                      </div>
                      <div className="ms-sign__field">
                        <label className="ms-sign__label" htmlFor="n-co">Your place of residence</label>
                        <Pick id="n-co" value={f.country} options={countries} placeholder="Select a country or region" search onChange={v => set('country', v)} />
                      </div>
                      <div className="ms-sign__consent">
                        I wish to receive the latest news on Maison Sanguine nights, experiences and upcoming events tailored to my interests, by email or via post, telephone or any other channel I might provide Maison Sanguine with and I accept that my personal information will be processed for this purpose in compliance with <Link href="/legal/privacy-notice">Maison Sanguine Privacy Notice</Link>.
                      </div>
                    </>
                  )}

                  {error && <p className="ms-sign__err ms-sign__err--send" role="alert">{error}</p>}
                  <button className="ms-sign__btn" type="submit" disabled={loading}>
                    {loading ? 'Sending' : step === 0 ? 'Continue' : 'Save and Subscribe'}
                  </button>
                </form>
              </div>
            </>
          )}
        </section>
      </AuthSplit>
    </main>
  )
}
