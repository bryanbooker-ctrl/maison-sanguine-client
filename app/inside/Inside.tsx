'use client'

import { useEffect, useMemo, useState } from 'react'
import { ESSENTIALS, NEWS, ROLES, WORKSPACE, type InsideApp } from './data'
import { createClient } from '@/lib/supabase'
import './inside.css'

type Me = { first: string; name: string; email: string; roles: string[]; photo?: string | null }
type Post = { id: string; author: string; email?: string; body: string; created_at: string; likes: number; liked: boolean; mine: boolean }
type Weather = { temp: number; symbol: string }
type View = 'home' | 'news' | 'apps'

const HASH: Record<View, string> = { home: '', news: 'actualite', apps: 'applications' }
const fromHash = (): View => { const h = window.location.hash.slice(1); return h === HASH.news ? 'news' : h === HASH.apps ? 'apps' : 'home' }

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
  home: <><path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z" /></>,
  news: <><rect x="3.5" y="4.5" width="17" height="15" rx="2.4" /><path d="M7.5 9h9M7.5 12.5h9M7.5 16h5" /></>,
  grid: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8" /></>,
  star: <><path d="M12 3.6l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z" /></>,
  out: <><path d="M14 4.5H6.5A1.5 1.5 0 0 0 5 6v12a1.5 1.5 0 0 0 1.5 1.5H14" /><path d="M10.5 12H20M16.5 8.5 20 12l-3.5 3.5" /></>,
  bell: <><path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5h-14z" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /></>,
  more: <><circle cx="6" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="18" cy="12" r="1.2" /></>,
  heart: <><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" /></>,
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

function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name] || ICONS.box}
    </svg>
  )
}

function Img({ src, className }: { src?: string | null; className?: string }) {
  const [ok, setOk] = useState(!!src)
  if (!src || !ok) return null
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={className} src={src} alt="" draggable={false} onError={() => setOk(false)} />
}

const initial = (s?: string) => (s || '?').trim().slice(0, 1).toUpperCase()
const initials = (s?: string) => (s || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('')

function ago(iso: string) {
  const d = (Date.now() - new Date(iso).getTime()) / 1000
  if (d < 60) return "À l'instant"
  if (d < 3600) return Math.floor(d / 60) + ' min'
  if (d < 86400) return Math.floor(d / 3600) + ' h'
  if (d < 604800) return Math.floor(d / 86400) + ' j'
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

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

function Row({ app }: { app: InsideApp }) {
  const inner = (
    <>
      <span className="ms-in__rico"><Icon name={app.icon} /></span>
      <span className="ms-in__rtxt"><b>{app.name}</b><span>{app.href ? app.text : 'Bientôt disponible'}</span></span>
    </>
  )
  return app.href
    ? <a className="ms-in__row" href={app.href}>{inner}</a>
    : <span className="ms-in__row is-soon" aria-disabled="true">{inner}</span>
}

function AppRow({ app }: { app: InsideApp }) {
  return (
    <div className={'ms-in__arow' + (app.href ? '' : ' is-soon')}>
      <span className="ms-in__rico"><Icon name={app.icon} /></span>
      <span className="ms-in__rtxt"><b>{app.name}</b><span>{app.text}</span></span>
      {app.href ? <a className="ms-in__open" href={app.href}>Ouvrir</a> : <span className="ms-in__open is-soon">Bientôt</span>}
    </div>
  )
}

function AppTile({ app }: { app: InsideApp }) {
  const inner = (
    <>
      <span className="ms-in__rico"><Icon name={app.icon} /></span>
      <span className="ms-in__ttxt"><b>{app.name}</b><span>{app.text}</span></span>
      <span className={'ms-in__open' + (app.href ? '' : ' is-soon')}>{app.href ? 'Ouvrir' : 'Bientôt'}</span>
    </>
  )
  return app.href
    ? <a className="ms-in__tile" href={app.href}>{inner}</a>
    : <div className="ms-in__tile is-soon" aria-disabled="true">{inner}</div>
}

export default function Inside() {
  const [me, setMe] = useState<Me | null>(null)
  const [state, setState] = useState<'loading' | 'ok' | 'forbidden'>('loading')
  const [q, setQ] = useState('')
  const [view, setView] = useState<View>('home')
  const [open, setOpen] = useState(true)
  const [menu, setMenu] = useState('')
  const [posts, setPosts] = useState<Post[]>([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [err, setErr] = useState('')
  const [wx, setWx] = useState<Weather | null>(null)
  const [slide, setSlide] = useState(0)
  const [hold, setHold] = useState(false)

  useEffect(() => {
    fetch('/api/inside/me', { cache: 'no-store' }).then(async r => {
      if (r.status === 401) { window.location.href = '/auth/login?next=/'; return }
      if (!r.ok) { setState('forbidden'); return }
      setMe(await r.json()); setState('ok')
      const p = await fetch('/api/inside/posts', { cache: 'no-store' }).then(x => x.ok ? x.json() : { posts: [] }).catch(() => ({ posts: [] }))
      setPosts(p.posts || [])
    }).catch(() => setState('forbidden'))
  }, [])

  useEffect(() => {
    if (state !== 'ok') return
    const load = (lat: number, lon: number) => fetch(`/api/inside/weather?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`)
      .then(r => r.ok ? r.json() : null).then(d => { if (d && typeof d.temp === 'number') setWx(d) }).catch(() => {})
    const paris = () => load(48.86, 2.35)
    if (!('geolocation' in navigator)) { paris(); return }
    navigator.geolocation.getCurrentPosition(p => load(p.coords.latitude, p.coords.longitude), paris, { timeout: 8000, maximumAge: 1800000 })
  }, [state])

  useEffect(() => {
    if (hold || NEWS.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = window.setTimeout(() => setSlide(s => (s + 1) % NEWS.length), 7000)
    return () => window.clearTimeout(t)
  }, [slide, hold])

  useEffect(() => {
    if (!menu) return
    const close = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('.ms-in__pop')) setMenu('') }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menu])

  const mine = useMemo(() => {
    const roles = me?.roles || []
    return WORKSPACE.filter(a => !a.roles || roles.includes('direction') || a.roles.some(r => roles.includes(r)))
  }, [me])

  const feed = useMemo(() => [...posts].sort((a, b) => b.created_at.localeCompare(a.created_at)), [posts])

  const results = useMemo(() => {
    const n = q.trim().toLowerCase()
    if (!n) return []
    const apps = [...ESSENTIALS, ...mine].filter(a => (a.name + ' ' + a.text).toLowerCase().includes(n))
      .map(a => ({ key: 'a' + a.id, label: a.name, sub: a.href ? a.text : 'Bientôt disponible', href: a.href, news: -1 }))
    const news = NEWS.map((x, i) => ({ x, i })).filter(({ x }) => (x.title + ' ' + x.body + ' ' + x.kicker).toLowerCase().includes(n))
      .map(({ x, i }) => ({ key: 'n' + x.id, label: x.title, sub: 'Actualité', href: undefined as string | undefined, news: i }))
    const pub = feed.filter(p => (p.body + ' ' + p.author).toLowerCase().includes(n))
      .map(p => ({ key: 'p' + p.id, label: p.author, sub: 'Publication', href: '#post-' + p.id, news: -1 }))
    return [...apps, ...news, ...pub].slice(0, 8)
  }, [q, mine, feed])

  useEffect(() => {
    const sync = () => setView(fromHash())
    const raf = window.requestAnimationFrame(sync)
    window.addEventListener('hashchange', sync)
    window.addEventListener('popstate', sync)
    return () => { window.cancelAnimationFrame(raf); window.removeEventListener('hashchange', sync); window.removeEventListener('popstate', sync) }
  }, [])

  const go = (v: View) => {
    setMenu('')
    if (v === 'home') window.history.pushState(null, '', window.location.pathname + window.location.search)
    else window.history.pushState(null, '', '#' + HASH[v])
    setView(v)
  }

  const showNews = (i: number) => {
    setQ('')
    go('news')
    window.setTimeout(() => document.getElementById('news-' + NEWS[i]?.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120)
  }

  const publish = async (e: React.FormEvent) => {
    e.preventDefault()
    const body = draft.trim()
    if (!body || sending) return
    setSending(true); setErr('')
    const r = await fetch('/api/inside/posts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ body }) }).catch(() => null)
    setSending(false)
    if (!r || !r.ok) { setErr("Votre publication n'a pas pu être envoyée. Merci de réessayer."); return }
    const { post } = await r.json()
    setPosts(p => [post, ...p]); setDraft('')
  }

  const like = async (p: Post) => {
    setPosts(list => list.map(x => x.id === p.id ? { ...x, liked: !x.liked, likes: x.likes + (x.liked ? -1 : 1) } : x))
    const r = await fetch(`/api/inside/posts/${p.id}/like`, { method: 'POST' }).catch(() => null)
    if (r && r.ok) { const d = await r.json(); setPosts(list => list.map(x => x.id === p.id ? { ...x, liked: d.liked, likes: d.likes } : x)) }
  }

  const remove = async (p: Post) => {
    setMenu('')
    const r = await fetch(`/api/inside/posts/${p.id}`, { method: 'DELETE' }).catch(() => null)
    if (r && r.ok) setPosts(list => list.filter(x => x.id !== p.id))
  }

  const signOut = async () => {
    await createClient().auth.signOut()
    window.location.href = '/auth/login?next=/'
  }

  const role = me?.roles.includes('direction') ? 'Direction' : me?.roles[0] ? ROLES[me.roles[0]] || 'Équipe' : 'Équipe'
  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  const [wxIcon, wxLabel] = wx ? sky(wx.symbol) : ['cloud', 'Météo']

  if (state === 'loading') return <main className="ms-in" aria-busy="true" />

  if (state === 'forbidden') return (
    <main className="ms-in">
      <section className="ms-in__deny">
        <h1 className="ms-in__h"><span>Accès</span><span className="ms-it">réservé</span></h1>
        <p>Inside est réservé aux équipes de Maison Sanguine. Connectez-vous avec votre adresse professionnelle.</p>
        <button type="button" className="ms-in__cta" onClick={signOut}>Changer de compte</button>
      </section>
    </main>
  )

  return (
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
                <h1>Bonjour {me?.first}</h1>
                <p>{today}</p>
              </div>
            </div>

            <div className="ms-in__tc">
              <div className="ms-in__search">
                <Icon name="search" />
                <input type="search" placeholder="Rechercher" aria-label="Rechercher"
                  value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setQ('') }} />
                {q.trim() && (
                  <ul className="ms-in__results" role="listbox">
                    {results.length ? results.map(r => (
                      <li key={r.key}>
                        {r.news >= 0 ? <button type="button" onClick={() => showNews(r.news)}><b>{r.label}</b><span>{r.sub}</span></button>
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
                    <Img src={me?.photo} />
                    <span>{initials(me?.name || me?.first)}</span>
                  </button>
                  {menu === 'account' && (
                    <div className="ms-in__menu ms-in__drop">
                      <b className="ms-in__dname">{me?.name || me?.first}</b>
                      <span className="ms-in__dsub">{role} · Maison Sanguine</span>
                      <span className="ms-in__dsub">{me?.email}</span>
                      <button type="button" className="ms-in__dout" onClick={signOut}><Icon name="out" />Se déconnecter</button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </header>

          <div className="ms-in__main">
            <nav className="ms-in__rail" aria-label="Navigation">
              {([['home', 'home', 'Accueil'], ['news', 'news', 'Actualité'], ['apps', 'grid', 'Applications']] as [View, string, string][]).map(([id, icon, label]) => (
                <button key={id} type="button" className={view === id ? 'is-on' : ''} aria-label={label} aria-current={view === id ? 'page' : undefined} title={label} onClick={() => go(id)}><Icon name={icon} /></button>
              ))}
              <i />
              <button type="button" aria-label="Se déconnecter" title="Se déconnecter" onClick={signOut}><Icon name="out" /></button>
            </nav>

            {view === 'home' && <div className="ms-in__win" id="in-home">
              <aside className="ms-in__left" data-lenis-prevent>
                <section className={'ms-in__grp' + (open ? ' is-open' : '')} id="in-essentials">
                  <button type="button" className="ms-in__ghead" aria-expanded={open} onClick={() => setOpen(o => !o)}>
                    <span className="ms-in__label">Essentiels <em>{ESSENTIALS.length}</em></span>
                    <Icon name="chevron" />
                  </button>
                  <div className="ms-in__gbody"><div>{ESSENTIALS.map(a => <Row key={a.id} app={a} />)}</div></div>
                </section>
              </aside>

              <section className="ms-in__feed" id="in-feed" aria-label="Publications" data-lenis-prevent>
                <form className="ms-in__compose" onSubmit={publish}>
                  <div className="ms-in__chead">
                    <span className="ms-in__av"><Img src={me?.photo} /><span>{initial(me?.first)}</span></span>
                    <b>{me?.name || me?.first}</b>
                    <button type="submit" className="ms-in__pub" disabled={!draft.trim() || sending}>{sending ? 'Envoi' : 'Publier'}</button>
                  </div>
                  <textarea rows={2} placeholder="Partager une actualité avec la Maison" value={draft} maxLength={2000}
                    onChange={e => { setDraft(e.target.value); setErr('') }}
                    onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) publish(e as unknown as React.FormEvent) }} />
                  <div className="ms-in__cfoot">
                    <span className="ms-in__chip">Toute la Maison</span>
                    {err && <span className="ms-in__err" role="alert">{err}</span>}
                  </div>
                </form>

                {feed.length ? feed.map(p => (
                  <article key={p.id} className="ms-in__post" id={'post-' + p.id}>
                    <span className="ms-in__av">{initial(p.author)}</span>
                    <div className="ms-in__pbody">
                      <div className="ms-in__phead">
                        <b>{p.author}</b>
                        <span>{ago(p.created_at)}</span>
                        {p.mine && (
                          <div className="ms-in__pop">
                            <button type="button" className="ms-in__dots" aria-label="Options" onClick={() => setMenu(m => m === p.id ? '' : p.id)}><Icon name="more" /></button>
                            {menu === p.id && <div className="ms-in__menu"><button type="button" onClick={() => remove(p)}>Supprimer</button></div>}
                          </div>
                        )}
                      </div>
                      <p className="ms-in__ptext">{p.body}</p>
                      <div className="ms-in__acts">
                        <button type="button" className={p.liked ? 'is-on' : ''} aria-pressed={p.liked} aria-label="J'aime" onClick={() => like(p)}><Icon name="heart" /></button>
                        {p.likes > 0 && <span>{p.likes} j&apos;aime</span>}
                      </div>
                    </div>
                  </article>
                )) : <p className="ms-in__none">Aucune publication pour le moment. Partagez la première actualité de votre équipe.</p>}
              </section>

              <aside className="ms-in__right" data-lenis-prevent>
                <section className="ms-in__news" id="in-news" aria-label="Actualité" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
                  <div className="ms-in__shead">
                    <span className="ms-in__label">Actualité</span>
                    <span className="ms-in__count">{NEWS.length}</span>
                  </div>
                  <div className="ms-in__ncard" role="button" tabIndex={0} aria-label="Voir l’actualité" onClick={() => showNews(slide)} onKeyDown={e => { if (e.key === 'Enter') showNews(slide) }}>
                    {NEWS.map((n, i) => (
                      <article key={n.id} className={'ms-in__nslide' + (i === slide ? ' is-on' : '')} aria-hidden={i !== slide}>
                        <Img src={n.image} />
                        <div className="ms-in__nshade" />
                        <div className="ms-in__ncopy">
                          <span className="ms-in__tag">{n.kicker}</span>
                          <h2 className="ms-in__ntitle">{n.title}</h2>
                          <p>{n.body}</p>
                          <span className="ms-in__ndate">{n.date}</span>
                        </div>
                      </article>
                    ))}
                  </div>
                  <div className="ms-in__ndots" role="tablist" aria-label="Actualités">
                    {NEWS.map((n, i) => <button key={n.id} type="button" role="tab" aria-selected={i === slide} aria-label={n.title} className={i === slide ? 'is-on' : ''} onClick={() => setSlide(i)} />)}
                  </div>
                </section>

                <section className="ms-in__ws" id="in-workspace">
                  <div className="ms-in__shead">
                    <span className="ms-in__label">Mon périmètre</span>
                    <span className="ms-in__count">{mine.length}</span>
                  </div>
                  {mine.length
                    ? <div className="ms-in__alist">{mine.map(a => <AppRow key={a.id} app={a} />)}</div>
                    : <p className="ms-in__empty">Vos applications apparaîtront ici dès que votre périmètre sera défini.</p>}
                </section>
              </aside>
            </div>}

            {view === 'news' && (
              <div className="ms-in__win ms-in__win--page">
                <section className="ms-in__page" aria-label="Actualité" data-lenis-prevent>
                  <div className="ms-in__phd">
                    <h2 className="ms-in__ptitle">Actualité</h2>
                    <span className="ms-in__count">{NEWS.length}</span>
                  </div>
                  {NEWS[0] && (
                    <article className="ms-in__hero" id={'news-' + NEWS[0].id}>
                      <Img src={NEWS[0].image} />
                      <div className="ms-in__hshade" />
                      <div className="ms-in__hcopy">
                        <div className="ms-in__htags"><span className="ms-in__tag ms-in__tag--white">À la une</span><span className="ms-in__tag">{NEWS[0].kicker}</span></div>
                        <h3 className="ms-in__htitle">{NEWS[0].title}</h3>
                        <p>{NEWS[0].body}</p>
                        <span className="ms-in__ndate">{NEWS[0].date}</span>
                      </div>
                    </article>
                  )}
                  {NEWS.length > 1 && <>
                    <div className="ms-in__shead ms-in__shead--page"><span className="ms-in__label">Dernières actualités</span></div>
                    <div className="ms-in__ngrid">
                      {NEWS.slice(1).map(n => (
                        <article key={n.id} className="ms-in__ncell" id={'news-' + n.id}>
                          <div className="ms-in__nimg"><Img src={n.image} /><span className="ms-in__tag">{n.kicker}</span></div>
                          <h3>{n.title}</h3>
                          <p>{n.body}</p>
                          <span className="ms-in__ndate">{n.date}</span>
                        </article>
                      ))}
                    </div>
                  </>}
                </section>
              </div>
            )}

            {view === 'apps' && (
              <div className="ms-in__win ms-in__win--page">
                <section className="ms-in__page" aria-label="Applications" data-lenis-prevent>
                  <div className="ms-in__phd">
                    <h2 className="ms-in__ptitle">Applications</h2>
                    <span className="ms-in__count">{ESSENTIALS.length + mine.length}</span>
                  </div>
                  {([['Essentiels', ESSENTIALS], ['Mon périmètre', mine]] as [string, InsideApp[]][]).filter(([, list]) => list.length).map(([title, list]) => (
                    <div key={title} className="ms-in__agroup">
                      <div className="ms-in__shead ms-in__shead--page"><span className="ms-in__label">{title}</span><span className="ms-in__count">{list.length}</span></div>
                      <div className="ms-in__agrid">{list.map(a => <AppTile key={a.id} app={a} />)}</div>
                    </div>
                  ))}
                </section>
              </div>
            )}
          </div>
        </div>

      </div>
    </main>
  )
}
