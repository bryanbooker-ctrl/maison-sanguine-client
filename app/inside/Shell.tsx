'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { APPS, ROLES } from './data'
import { loadPeople, fullName, type Person } from './People'
import { createClient } from '@/lib/supabase'
import './inside.css'

export type Me = { first: string; name: string; email: string; roles: string[]; photo?: string | null; mustChange?: boolean; expiresAt?: string | null; title?: string | null; entity?: string }
export type View = 'home' | 'news' | 'apps' | 'tool'
export type RailItem = { id: string; icon: string; label: string; on: boolean; run: () => void }
export type Hit = { key: string; label: string; sub: string; href?: string; run?: () => void }
type Weather = { temp: number; symbol: string }

const ICONS: Record<string, React.ReactNode> = {
  user: <><circle cx="12" cy="8" r="3.6" /><path d="M4.8 20c.9-3.6 3.7-5.6 7.2-5.6s6.3 2 7.2 5.6" /></>,
  receipt: <><path d="M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z" /><path d="M9 8.5h6M9 12h6M9 15.5h3.5" /></>,
  calendar: <><rect x="3.8" y="5.2" width="16.4" height="15" rx="2.4" /><path d="M3.8 9.8h16.4M8.3 3.2v4M15.7 3.2v4" /></>,
  wallet: <><rect x="3.5" y="6" width="17" height="13" rx="2.4" /><path d="M3.5 10h17M15.5 14.5h2" /></>,
  people: <><circle cx="9" cy="8.6" r="3" /><path d="M3.5 19.5c.7-3 2.8-4.6 5.5-4.6s4.8 1.6 5.5 4.6" /><circle cx="16.6" cy="9.4" r="2.4" /><path d="M16 14.9c2.3.1 4 1.5 4.5 4.1" /></>,
  tool: <><path d="M14.6 4.2a4.4 4.4 0 0 0-5.3 5.9L4 15.4a1.9 1.9 0 0 0 2.7 2.7L12 12.8a4.4 4.4 0 0 0 5.9-5.3l-2.6 2.6-2.4-.5-.5-2.4z" /></>,
  guests: <><path d="M12 3.6l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z" /></>,
  chart: <><path d="M4 20h16" /><path d="M7 16.5V11M12 16.5V6.5M17 16.5v-8" /></>,
  academy: <><path d="M2.8 9.2 12 4.8l9.2 4.4-9.2 4.4z" /><path d="M6.5 11v4.6c1.4 1.4 3.3 2.1 5.5 2.1s4.1-.7 5.5-2.1V11M21.2 9.2v5" /></>,
  box: <><path d="M3.8 7.6 12 3.6l8.2 4v8.8l-8.2 4-8.2-4z" /><path d="M3.8 7.6 12 11.6l8.2-4M12 11.6v8.8" /></>,
  talent: <><rect x="3.5" y="7" width="17" height="12.5" rx="2.4" /><path d="M9 7V5.4c0-.8.6-1.4 1.4-1.4h3.2c.8 0 1.4.6 1.4 1.4V7M3.5 12.5h17" /></>,
  car: <><path d="M4.5 15.5v-3.2l1.6-4.1a1.5 1.5 0 0 1 1.4-1h9a1.5 1.5 0 0 1 1.4 1l1.6 4.1v3.2z" /><path d="M4.5 12.3h15M7.5 15.5v2M16.5 15.5v2" /></>,
  key: <><circle cx="8.5" cy="12" r="3.8" /><path d="M12.3 12h8.2M17.5 12v3M20.5 12v2.2" /></>,
  shield: <><path d="M12 3.5 19 6v5.6c0 4.2-2.9 7.2-7 8.9-4.1-1.7-7-4.7-7-8.9V6z" /></>,
  pulse: <><path d="M3 12h4l2.2-5.5 4 11 2.3-5.5H21" /></>,
  cross: <><rect x="4" y="4" width="16" height="16" rx="3.5" /><path d="M12 8v8M8 12h8" /></>,
  mic: <><rect x="9" y="3.5" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></>,
  film: <><rect x="3.5" y="5" width="17" height="14" rx="2.4" /><path d="M8.5 5v14M15.5 5v14M3.5 9.5h5M3.5 14.5h5M15.5 9.5h5M15.5 14.5h5" /></>,
  badge: <><rect x="5.5" y="3.5" width="13" height="17" rx="2.4" /><circle cx="12" cy="10" r="2.4" /><path d="M8.5 16.5c.6-1.6 1.8-2.4 3.5-2.4s2.9.8 3.5 2.4" /></>,
  message: <><path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-4.5 3.5v-3.5a2 2 0 0 1-2-2z" /></>,
  home: <><path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z" /></>,
  news: <><rect x="3.5" y="4.5" width="17" height="15" rx="2.4" /><path d="M7.5 9h9M7.5 12.5h9M7.5 16h5" /></>,
  grid: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8" /></>,
  star: <><path d="M12 3.6l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z" /></>,
  out: <><path d="M14 4.5H6.5A1.5 1.5 0 0 0 5 6v12a1.5 1.5 0 0 0 1.5 1.5H14" /><path d="M10.5 12H20M16.5 8.5 20 12l-3.5 3.5" /></>,
  bell: <><path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5h-14z" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /></>,
  more: <><circle cx="6" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="18" cy="12" r="1.2" /></>,
  heart: <><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" /></>,
  inbox: <><path d="M4 13.5 6.4 5.6A1.5 1.5 0 0 1 7.8 4.5h8.4a1.5 1.5 0 0 1 1.4 1.1L20 13.5V18a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18z" /><path d="M4 13.5h4.5l1 2h5l1-2H20" /></>,
  arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
  sparkle: <><path d="M12 3.5c.6 3.9 2.6 5.9 6.5 6.5-3.9.6-5.9 2.6-6.5 6.5-.6-3.9-2.6-5.9-6.5-6.5 3.9-.6 5.9-2.6 6.5-6.5z" /><path d="M18.5 15.5c.3 1.6 1 2.3 2.5 2.5-1.5.3-2.2 1-2.5 2.5-.3-1.5-1-2.2-2.5-2.5 1.5-.2 2.2-.9 2.5-2.5z" /></>,
  glass: <><path d="M5 4.5h14l-7 8.5z" /><path d="M12 13v6.5M8.5 19.5h7M7.5 7.5h9" /></>,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></>,
  eyeoff: <><path d="M4 4l16 16" /><path d="M9.9 5.8A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.7 3.4M6.6 7.4A16.5 16.5 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4.2-1" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>,
  check: <><path d="m5 12.5 4.5 4.5L19 7.5" /></>,
  chevron: <><path d="m6.5 9.5 5.5 5.5 5.5-5.5" /></>,
  sun: <><circle cx="12" cy="12" r="3.8" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></>,
  moon: <><path d="M19.5 14.6A7.8 7.8 0 0 1 9.4 4.5a7.8 7.8 0 1 0 10.1 10.1z" /></>,
  partly: <><path d="M8.2 6.4a3.6 3.6 0 0 1 6.1 1.6" /><path d="M8 3v1.2M3.6 8.6h1.2M4.9 5.5l.8.8" /><path d="M7.5 19.5h9.8a3.4 3.4 0 0 0 .3-6.8 5 5 0 0 0-9.6-.9 3.9 3.9 0 0 0-.5 7.7z" /></>,
  cloud: <><path d="M7 18.5h10.3a3.7 3.7 0 0 0 .4-7.4 5.4 5.4 0 0 0-10.4-1A4.2 4.2 0 0 0 7 18.5z" /></>,
  rain: <><path d="M7 14.5h10.3a3.7 3.7 0 0 0 .4-7.4 5.4 5.4 0 0 0-10.4-1A4.2 4.2 0 0 0 7 14.5z" /><path d="M8.5 17.5 7.5 20M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5" /></>,
  snow: <><path d="M7 14.5h10.3a3.7 3.7 0 0 0 .4-7.4 5.4 5.4 0 0 0-10.4-1A4.2 4.2 0 0 0 7 14.5z" /><path d="M8 18.5v.1M12 18v.1M16 18.5v.1M10 21v.1M14 21v.1" /></>,
  storm: <><path d="M7 14.5h10.3a3.7 3.7 0 0 0 .4-7.4 5.4 5.4 0 0 0-10.4-1A4.2 4.2 0 0 0 7 14.5z" /><path d="m12.5 15.5-2 3.2h3l-2 3.3" /></>,
  fog: <><path d="M7 12.5h10.3a3.7 3.7 0 0 0 .4-7.4 5.4 5.4 0 0 0-10.4-1A4.2 4.2 0 0 0 7 12.5z" /><path d="M4.5 16h15M6.5 19.5h11" /></>,
}

export function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name] || ICONS.box}
    </svg>
  )
}

export function Img({ src, className }: { src?: string | null; className?: string }) {
  const [ok, setOk] = useState(!!src)
  if (!src || !ok) return null
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={className} src={src} alt="" draggable={false} onError={() => setOk(false)} />
}

export const initial = (s?: string) => (s || '?').trim().slice(0, 1).toUpperCase()
export const initials = (s?: string) => (s || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('')

function sky(symbol: string): [string, string] {
  const night = symbol.endsWith('_night')
  if (symbol.includes('thunder')) return ['storm', 'Orageux']
  if (symbol.includes('snow') || symbol.includes('sleet')) return ['snow', 'Neige']
  if (symbol.includes('rain')) return ['rain', 'Pluie']
  if (symbol.startsWith('fog')) return ['fog', 'Brouillard']
  if (symbol.startsWith('cloudy')) return ['cloud', 'Nuageux']
  if (symbol.startsWith('partlycloudy') || symbol.startsWith('fair')) return [night ? 'moon' : 'partly', 'Éclaircies']
  return [night ? 'moon' : 'sun', night ? 'Nuit claire' : 'Ensoleillé']
}

export const mineOf = (me: Me | null) => {
  const roles = me?.roles || []
  return APPS.filter(a => !a.roles || roles.includes('direction') || a.roles.some(r => roles.includes(r)))
}

const NAV: [Exclude<View, 'tool'>, string, string, string][] = [['home', 'home', 'Accueil', '/']]

export type Page = { view: View; rail?: RailItem[]; onNav?: (v: Exclude<View, 'tool'>) => void; hits?: (q: string) => Hit[] }
type Ctx = { me: Me; setPage: (p: Page) => void; href: (p: string) => string; open: (p: string) => void }
const InsideCtx = createContext<Ctx | null>(null)

const INSIDE_ROUTES = ['/guest-relations', '/collaborateurs']
export const insideHref = (p: string) => {
  if (typeof window === 'undefined' || window.location.hostname.startsWith('inside.')) return p
  if (p === '/login' || p.startsWith('/login?')) return '/inside-login' + p.slice(6)
  if (p === '/' || p.startsWith('/#')) return '/inside' + p.slice(1)
  return INSIDE_ROUTES.some(r => p === r || p.startsWith(r + '/') || p.startsWith(r + '#')) ? '/inside' + p : p
}

export function useInside(page: Page) {
  const c = useContext(InsideCtx)
  if (!c) throw new Error('useInside outside InsideFrame')
  const { setPage } = c
  useEffect(() => { setPage(page) })
  return c
}

export default function InsideFrame({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [me, setMe] = useState<Me | null>(null)
  const [state, setState] = useState<'loading' | 'ok' | 'forbidden'>('loading')
  const [q, setQ] = useState('')
  const [menu, setMenu] = useState('')
  const [crew, setCrew] = useState<Person[]>([])
  const [wx, setWx] = useState<Weather | null>(null)
  const pageRef = useRef<Page>({ view: 'home' })
  const [meta, setMeta] = useState<{ sig: string; view: View; rail?: Omit<RailItem, 'run'>[] }>({ sig: '', view: 'home' })
  const [found, setFound] = useState<Hit[]>([])

  useEffect(() => {
    fetch('/api/inside/me', { cache: 'no-store' }).then(async r => {
      if (r.status === 401) { window.location.assign(insideHref('/login')); return }
      if (!r.ok) { setState('forbidden'); return }
      const m = await r.json()
      if (m.mustChange) { window.location.assign(insideHref('/login?renouveler=1')); return }
      setMe(m); setState('ok')
    }).catch(() => setState('forbidden'))
  }, [])

  useEffect(() => {
    if (state !== 'ok') return
    loadPeople().then(d => setCrew(d.people))
    const load = (lat: number, lon: number) => fetch(`/api/inside/weather?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`)
      .then(r => r.ok ? r.json() : null).then(d => { if (d && typeof d.temp === 'number') setWx(d) }).catch(() => {})
    const paris = () => load(48.86, 2.35)
    if (!('geolocation' in navigator)) { paris(); return }
    navigator.geolocation.getCurrentPosition(p => load(p.coords.latitude, p.coords.longitude), paris, { timeout: 8000, maximumAge: 1800000 })
  }, [state])

  useEffect(() => {
    if (!menu) return
    const close = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('.ms-in__pop')) setMenu('') }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menu])

  const setPage = useCallback((p: Page) => {
    pageRef.current = p
    const sig = p.view + '|' + (p.rail || []).map(r => r.id + (r.on ? '*' : '')).join(',')
    setMeta(m => m.sig === sig ? m : { sig, view: p.view, rail: p.rail?.map(({ id, icon, label, on }) => ({ id, icon, label, on })) })
  }, [])

  const open = useCallback((p: string) => { setQ(''); setMenu(''); router.push(insideHref(p)) }, [router])

  const ctx = useMemo<Ctx | null>(() => me ? { me, setPage, href: insideHref, open } : null, [me, setPage, open])

  const signOut = async () => {
    await createClient().auth.signOut()
    window.location.assign(insideHref('/login?deconnecte=1'))
  }

  const view = meta.view
  const rail = meta.rail

  const nav = (v: Exclude<View, 'tool'>, href: string) => {
    setQ(''); setMenu('')
    const go = pageRef.current.onNav
    if (go) go(v)
    else open(href)
  }

  const runRail = (id: string) => { setMenu(''); pageRef.current.rail?.find(r => r.id === id)?.run() }

  const search = (value: string) => {
    setQ(value)
    const n = value.trim().toLowerCase()
    const hits = pageRef.current.hits
    setFound(n ? [
    ...crew.filter(p => (fullName(p) + ' ' + p.title + ' ' + p.entity + ' ' + p.email).toLowerCase().includes(n)).slice(0, 4)
      .map(p => ({ key: 'c' + p.email, label: fullName(p) || p.email, sub: (p.title || 'Poste non renseigné') + ' · ' + p.entity, ...(me && (me.roles.includes('direction') || me.roles.includes('it')) ? { run: () => open('/collaborateurs#' + p.email) } : { href: 'mailto:' + p.email }) })),
    ...mineOf(me).filter(a => (a.name + ' ' + a.text).toLowerCase().includes(n))
      .map(a => ({ key: 'a' + a.id, label: a.name, sub: a.href ? a.text : 'Bientôt disponible', run: a.href ? () => open(a.href as string) : undefined })),
    ...(hits ? hits(n) : []),
  ].slice(0, 8) : [])
  }
  const n = q.trim()
  const results = found

  const role = me?.title || (me?.roles.includes('direction') ? 'Direction' : me?.roles[0] ? ROLES[me.roles[0]] || 'Équipe' : 'Équipe')
  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  const [wxIcon, wxLabel] = wx ? sky(wx.symbol) : ['cloud', 'Météo']
  const on = view === 'tool' ? 'apps' : view

  if (state === 'loading') return <main className="ms-in" aria-busy="true" />

  if (state === 'forbidden' || !me) return (
    <main className="ms-in">
      <section className="ms-in__deny">
        <h1 className="ms-in__h"><span>Accès</span><span className="ms-it">réservé</span></h1>
        <p>Inside est réservé aux équipes de Maison Sanguine. Connectez-vous avec votre adresse professionnelle.</p>
        <button type="button" className="ms-in__cta" onClick={signOut}>Changer de compte</button>
      </section>
    </main>
  )
  return (
    <InsideCtx.Provider value={ctx}>
    <main className="ms-in">
      <div className="ms-in__stage">
        <div className="ms-in__col">
          <header className="ms-in__top">
                        <div className="ms-in__tl">
              <span className={'ms-in__wx' + (wx ? ' is-on' : '')} title={wx ? `${wxLabel}, ${Math.round(wx.temp)}°` : 'Météo'}>
                <Icon name={wxIcon} />
                <em>{wx ? Math.round(wx.temp) + '°' : ''}</em>
              </span>
              <div className="ms-in__greet">
                <h1>Bonjour {me.first}</h1>
                <p>{today}</p>
              </div>
            </div>

            <div className="ms-in__tc">
              <div className="ms-in__search">
                <Icon name="search" />
                <input type="search" placeholder="Rechercher" aria-label="Rechercher"
                  value={q} onChange={e => search(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setQ('') }} />
                {n && (
                  <ul className="ms-in__results" role="listbox">
                    {results.length ? results.map(r => (
                      <li key={r.key}>
                        {r.run ? <button type="button" onClick={() => { setQ(''); r.run?.() }}><b>{r.label}</b><span>{r.sub}</span></button>
                          : r.href ? <a href={r.href} onClick={() => setQ('')}><b>{r.label}</b><span>{r.sub}</span></a>
                            : <span className="is-soon"><b>{r.label}</b><span>{r.sub}</span></span>}
                      </li>
                    )) : <li className="is-none">Aucun résultat</li>}
                  </ul>
                )}
              </div>
            </div>

            <div className="ms-in__tr">
              <div className="ms-in__pill">
                <div className="ms-in__pop">
                  <button type="button" className="ms-in__tbtn" aria-label="Notifications" aria-expanded={menu === 'bell'} onClick={() => setMenu(m => m === 'bell' ? '' : 'bell')}><Icon name="bell" /></button>
                  {menu === 'bell' && (
                    <div className="ms-in__menu ms-in__drop">
                      <span className="ms-in__label">Notifications</span>
                      <p className="ms-in__dnote">Aucune notification pour le moment.</p>
                    </div>
                  )}
                </div>
                <div className="ms-in__pop">
                  <button type="button" className="ms-in__me" aria-label="Mon compte" aria-expanded={menu === 'account'} onClick={() => setMenu(m => m === 'account' ? '' : 'account')}>
                    <Img src={me.photo} />
                    <span>{initials(me.name || me.first)}</span>
                  </button>
                  {menu === 'account' && (
                    <div className="ms-in__menu ms-in__drop">
                      <b className="ms-in__dname">{me.name || me.first}</b>
                      <span className="ms-in__dsub">{role} · {me.entity || 'Maison Sanguine'}</span>
                      <span className="ms-in__dsub">{me.email}</span>
                      <button type="button" className="ms-in__dout" onClick={signOut}><Icon name="out" />Se déconnecter</button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </header>

          <div className="ms-in__main">
            <nav className={'ms-in__rail' + (rail ? ' ms-in__rail--tall' : '')} style={{ '--n': (rail || NAV).length } as React.CSSProperties} aria-label="Navigation">
              {rail ? rail.map(r => (
                <button key={r.id} type="button" className={r.on ? 'is-on' : ''} aria-label={r.label} aria-current={r.on ? 'page' : undefined} title={r.label} onClick={() => runRail(r.id)}><Icon name={r.icon} /></button>
              )) : NAV.map(([id, icon, label, href]) => (
                <button key={id} type="button" className={on === id ? 'is-on' : ''} aria-label={label} aria-current={view === id ? 'page' : undefined} title={label} onClick={() => nav(id, href)}><Icon name={icon} /></button>
              ))}
              <i />
              <button type="button" aria-label="Se déconnecter" title="Se déconnecter" onClick={signOut}><Icon name="out" /></button>
            </nav>
            {children}
          </div>
        </div>
      </div>
    </main>
    </InsideCtx.Provider>
  )
}
