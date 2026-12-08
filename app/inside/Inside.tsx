'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ESSENTIALS, NEWS, WORKSPACE, type InsideApp } from './data'
import { createClient } from '@/lib/supabase'
import './inside.css'

type Me = { first: string; email: string; roles: string[] }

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
}

function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name] || ICONS.box}
    </svg>
  )
}

function Tile({ app }: { app: InsideApp }) {
  const inner = (
    <>
      <span className="ms-in__ico"><Icon name={app.icon} /></span>
      <span className="ms-in__name">{app.name}</span>
      {!app.href && <span className="ms-in__soon">Bientôt</span>}
    </>
  )
  return app.href
    ? <a className="ms-in__app" href={app.href} title={app.text}>{inner}</a>
    : <span className="ms-in__app is-soon" title={app.text} aria-disabled="true">{inner}</span>
}

export default function Inside() {
  const [me, setMe] = useState<Me | null>(null)
  const [state, setState] = useState<'loading' | 'ok' | 'forbidden'>('loading')
  const [q, setQ] = useState('')
  const [slide, setSlide] = useState(0)
  const [paused, setPaused] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch('/api/inside/me', { cache: 'no-store' }).then(async r => {
      if (r.status === 401) { window.location.href = '/auth/login?next=/'; return }
      if (!r.ok) { setState('forbidden'); return }
      setMe(await r.json()); setState('ok')
    }).catch(() => setState('forbidden'))
  }, [])

  useEffect(() => {
    if (paused || NEWS.length < 2) return
    const t = setTimeout(() => setSlide(s => (s + 1) % NEWS.length), 7000)
    return () => clearTimeout(t)
  }, [slide, paused])

  const mine = useMemo(() => {
    const roles = me?.roles || []
    return WORKSPACE.filter(a => !a.roles || roles.includes('direction') || a.roles.some(r => roles.includes(r)))
  }, [me])

  const results = useMemo(() => {
    const n = q.trim().toLowerCase()
    if (!n) return []
    const apps = [...ESSENTIALS, ...mine].filter(a => (a.name + ' ' + a.text).toLowerCase().includes(n))
      .map(a => ({ key: 'a' + a.id, label: a.name, sub: a.text, href: a.href }))
    const news = NEWS.map((x, i) => ({ x, i })).filter(({ x }) => (x.title + ' ' + x.text + ' ' + x.kicker).toLowerCase().includes(n))
      .map(({ x, i }) => ({ key: 'n' + x.id, label: x.title, sub: 'Actualité', news: i }))
    return [...apps, ...news].slice(0, 8)
  }, [q, mine])

  const signOut = async () => {
    await createClient().auth.signOut()
    window.location.href = '/auth/login?next=/'
  }

  if (state === 'loading') return <main className="ms-in" aria-busy="true" />

  if (state === 'forbidden') return (
    <main className="ms-in">
      <section className="ms-in__deny">
        <h1 className="ms-in__hello"><span>Accès</span><span className="ms-it">réservé</span></h1>
        <p>Inside est réservé aux équipes de Maison Sanguine. Connectez-vous avec votre adresse professionnelle.</p>
        <button type="button" className="ms-in__btn" onClick={signOut}>Changer de compte</button>
      </section>
    </main>
  )

  return (
    <main className="ms-in">
      <div className="ms-in__wrap">
        <h1 className="ms-in__hello"><span>Bonjour</span><span className="ms-it">{me?.first}</span></h1>

        <div className="ms-in__grid">
          <div className="ms-in__search" ref={box}>
            <input
              type="search" placeholder="Rechercher une application, une actualité" aria-label="Rechercher"
              value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setQ('') }}
            />
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /></svg>
            {q.trim() && (
              <ul className="ms-in__results" role="listbox">
                {results.length ? results.map(r => (
                  <li key={r.key}>
                    {'news' in r ? (
                      <button type="button" onClick={() => { setSlide(r.news as number); setQ('') }}><b>{r.label}</b><span>{r.sub}</span></button>
                    ) : r.href ? (
                      <a href={r.href}><b>{r.label}</b><span>{r.sub}</span></a>
                    ) : (
                      <span className="is-soon"><b>{r.label}</b><span>Bientôt disponible</span></span>
                    )}
                  </li>
                )) : <li className="is-none">Aucun résultat</li>}
              </ul>
            )}
          </div>

          <aside className="ms-in__side ms-in__side--left" aria-label="Essentiels">
            <p className="ms-in__label">Essentiels</p>
            <div className="ms-in__panel">
              <div className="ms-in__apps">{ESSENTIALS.map(a => <Tile key={a.id} app={a} />)}</div>
            </div>
          </aside>

          <section className="ms-in__news" aria-label="Actualité de la Maison" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            {NEWS.map((n, i) => (
              <article key={n.id} className={'ms-in__slide' + (i === slide ? ' is-on' : '')} aria-hidden={i !== slide}>
                {n.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={n.image} alt="" onError={e => { (e.target as HTMLImageElement).style.display = 'none' }} />
                )}
                <div className="ms-in__shade" />
                <div className="ms-in__copy">
                  <span className="ms-in__kick">{n.kicker}</span>
                  <h2 className="ms-in__title">{n.title}</h2>
                  <p className="ms-in__text">{n.text}</p>
                </div>
              </article>
            ))}
            <div className="ms-in__dots" role="tablist">
              {NEWS.map((n, i) => (
                <button key={n.id} type="button" role="tab" aria-selected={i === slide} aria-label={n.title} className={i === slide ? 'is-on' : ''} onClick={() => setSlide(i)} />
              ))}
            </div>
          </section>

          <aside className="ms-in__side ms-in__side--right" aria-label="Mon périmètre">
            <p className="ms-in__label ms-in__label--bar">Mon périmètre</p>
            <div className="ms-in__panel">
              {mine.length
                ? <div className="ms-in__apps">{mine.map(a => <Tile key={a.id} app={a} />)}</div>
                : <p className="ms-in__empty">Vos applications apparaîtront ici dès que votre périmètre sera défini.</p>}
            </div>
          </aside>
        </div>
      </div>
    </main>
  )
}
