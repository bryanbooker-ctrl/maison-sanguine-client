'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ESSENTIALS, NEWS, ROLES, WORKSPACE, type InsideApp } from './data'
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
  home: <><path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z" /></>,
  news: <><rect x="3.5" y="4.5" width="17" height="15" rx="2.4" /><path d="M7.5 9h9M7.5 12.5h9M7.5 16h5" /></>,
  grid: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8" /></>,
  star: <><path d="M12 3.6l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z" /></>,
  out: <><path d="M14 4.5H6.5A1.5 1.5 0 0 0 5 6v12a1.5 1.5 0 0 0 1.5 1.5H14" /><path d="M10.5 12H20M16.5 8.5 20 12l-3.5 3.5" /></>,
  bell: <><path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5h-14z" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /></>,
  arrow: <><path d="M9 5.5 15.5 12 9 18.5" /></>,
  back: <><path d="M15 5.5 8.5 12 15 18.5" /></>,
  more: <><circle cx="6" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="18" cy="12" r="1.2" /></>,
  open: <><path d="M7 17 17 7M9 7h8v8" /></>,
  chevron: <><path d="m6.5 9.5 5.5 5.5 5.5-5.5" /></>,
  expand: <><path d="M14 4.5h5.5V10M10 19.5H4.5V14M19.5 4.5 13.5 10.5M4.5 19.5l6-6" /></>,
  help: <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M9.8 9.6a2.3 2.3 0 1 1 3.2 2.1c-.6.3-1 .8-1 1.5v.4M12 16.6v.1" /></>,
}

function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name] || ICONS.box}
    </svg>
  )
}

function Img({ src, className }: { src?: string; className?: string }) {
  const [ok, setOk] = useState(!!src)
  if (!src || !ok) return null
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={className} src={src} alt="" draggable={false} onError={() => setOk(false)} />
}

function Row({ app }: { app: InsideApp }) {
  const inner = (
    <>
      <span className="ms-in__rico"><Icon name={app.icon} /></span>
      <span className="ms-in__rtxt"><b>{app.name}</b><span>{app.href ? app.text : 'Bientôt disponible'}</span></span>
      <span className="ms-in__go"><Icon name="arrow" /></span>
    </>
  )
  return app.href
    ? <a className="ms-in__row" href={app.href}>{inner}</a>
    : <span className="ms-in__row is-soon" aria-disabled="true">{inner}</span>
}

function Card({ app }: { app: InsideApp }) {
  const role = app.roles?.find(r => r !== 'direction')
  const inner = (
    <>
      <span className="ms-in__cvis"><Icon name={app.icon} /></span>
      <span className="ms-in__ctop">
        <span className="ms-in__tag">{app.href ? (role ? ROLES[role] : 'Maison') : 'Bientôt'}</span>
        <span className="ms-in__exp"><Icon name="expand" /></span>
      </span>
      <span className="ms-in__cfoot">
        <span className="ms-in__ctxt"><b>{app.name}</b><span>{app.text}</span></span>
        <span className="ms-in__play"><Icon name={app.href ? 'open' : 'more'} /></span>
      </span>
    </>
  )
  return app.href
    ? <a className="ms-in__card" href={app.href}>{inner}</a>
    : <span className="ms-in__card is-soon" aria-disabled="true">{inner}</span>
}

function Group({ title, count, open, onToggle, children }: { title: string; count: number; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <section className={'ms-in__grp' + (open ? ' is-open' : '')}>
      <button type="button" className="ms-in__ghead" aria-expanded={open} onClick={onToggle}>
        <span>{title} <em>({count})</em></span>
        <Icon name="chevron" />
      </button>
      <div className="ms-in__gbody"><div>{children}</div></div>
    </section>
  )
}

export default function Inside() {
  const [me, setMe] = useState<Me | null>(null)
  const [state, setState] = useState<'loading' | 'ok' | 'forbidden'>('loading')
  const [q, setQ] = useState('')
  const [slide, setSlide] = useState(0)
  const [paused, setPaused] = useState(false)
  const [menu, setMenu] = useState(false)
  const [nav, setNav] = useState('home')
  const [open, setOpen] = useState<Record<string, boolean>>({ essentials: true, news: false })
  const toggle = (k: string) => setOpen(o => ({ ...o, [k]: !o[k] }))
  const win = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch('/api/inside/me', { cache: 'no-store' }).then(async r => {
      if (r.status === 401) { window.location.href = '/auth/login?next=/'; return }
      if (!r.ok) { setState('forbidden'); return }
      setMe(await r.json()); setState('ok')
    }).catch(() => setState('forbidden'))
  }, [])

  useEffect(() => {
    if (paused || NEWS.length < 2) return
    const t = setTimeout(() => setSlide(s => (s + 1) % NEWS.length), 8000)
    return () => clearTimeout(t)
  }, [slide, paused])

  useEffect(() => {
    if (!menu) return
    const close = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('.ms-in__me')) setMenu(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menu])

  const mine = useMemo(() => {
    const roles = me?.roles || []
    return WORKSPACE.filter(a => !a.roles || roles.includes('direction') || a.roles.some(r => roles.includes(r)))
  }, [me])

  const results = useMemo(() => {
    const n = q.trim().toLowerCase()
    if (!n) return []
    const apps = [...ESSENTIALS, ...mine].filter(a => (a.name + ' ' + a.text).toLowerCase().includes(n))
      .map(a => ({ key: 'a' + a.id, label: a.name, sub: a.href ? a.text : 'Bientôt disponible', href: a.href, news: -1 }))
    const news = NEWS.map((x, i) => ({ x, i })).filter(({ x }) => (x.title + ' ' + x.text + ' ' + x.tags.join(' ')).toLowerCase().includes(n))
      .map(({ x, i }) => ({ key: 'n' + x.id, label: x.title, sub: 'Actualité', href: undefined, news: i }))
    return [...apps, ...news].slice(0, 8)
  }, [q, mine])

  const go = (id: string) => {
    setNav(id)
    if (id === 'essentials' || id === 'help') {
      setOpen(o => ({ ...o, essentials: true }))
      document.getElementById('in-essentials')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      return
    }
    const el = id === 'home' ? null : document.getElementById('in-' + id)
    const box = win.current
    if (!box) return
    const scroller = box.scrollHeight > box.clientHeight ? box : null
    if (!el) { scroller?.scrollTo({ top: 0, behavior: 'smooth' }); window.scrollTo({ top: 0, behavior: 'smooth' }); return }
    if (scroller) scroller.scrollTo({ top: el.offsetTop - box.offsetTop - 20, behavior: 'smooth' })
    else el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const signOut = async () => {
    await createClient().auth.signOut()
    window.location.href = '/auth/login?next=/'
  }

  const n = NEWS[slide]
  const role = me?.roles.includes('direction') ? 'Direction' : me?.roles[0] ? ROLES[me.roles[0]] || 'Équipe' : 'Équipe'
  const initials = (me?.first || me?.email || '?').slice(0, 1).toUpperCase()

  const bg = (
    <div className="ms-in__bg" aria-hidden="true">
      <Img src="/inside/background.jpg" />
    </div>
  )

  if (state === 'loading') return <main className="ms-in" aria-busy="true">{bg}</main>

  if (state === 'forbidden') return (
    <main className="ms-in">
      {bg}
      <section className="ms-in__deny">
        <h1>Accès réservé</h1>
        <p>Inside est réservé aux équipes de Maison Sanguine. Connectez-vous avec votre adresse professionnelle.</p>
        <button type="button" className="ms-in__btn" onClick={signOut}>Changer de compte</button>
      </section>
    </main>
  )

  return (
    <main className="ms-in">
      {bg}

      <nav className="ms-in__rail" aria-label="Navigation">
        {[['home', 'home', 'Accueil'], ['news', 'news', 'Actualité'], ['essentials', 'grid', 'Essentiels'], ['workspace', 'star', 'Mon périmètre'], ['help', 'help', 'Aide']].map(([id, icon, label]) => (
          <button key={id} type="button" className={nav === id ? 'is-on' : ''} aria-label={label} title={label} onClick={() => go(id)}><Icon name={icon} /></button>
        ))}
        <i />
        <button type="button" aria-label="Se déconnecter" title="Se déconnecter" onClick={signOut}><Icon name="out" /></button>
      </nav>

      <div className="ms-in__win">
        <aside className="ms-in__side" data-lenis-prevent>
          <div className="ms-in__shello">
            <div>
              <h1>Bonjour {me?.first}</h1>
              <p>{role} · Maison Sanguine</p>
            </div>
            <div className="ms-in__me">
              <button type="button" className="ms-in__round" aria-label="Mon compte" aria-expanded={menu} onClick={() => setMenu(m => !m)}><Icon name="more" /></button>
              {menu && (
                <div className="ms-in__menu" role="menu">
                  <span className="ms-in__mail">{me?.email}</span>
                  <button type="button" role="menuitem" onClick={signOut}><Icon name="out" />Se déconnecter</button>
                </div>
              )}
            </div>
          </div>

          <div className="ms-in__search">
            <Icon name="search" />
            <input type="search" placeholder="Rechercher" aria-label="Rechercher une application ou une actualité"
              value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setQ('') }} />
            {q.trim() && (
              <ul className="ms-in__results" role="listbox">
                {results.length ? results.map(r => (
                  <li key={r.key}>
                    {r.news >= 0 ? (
                      <button type="button" onClick={() => { setSlide(r.news); setQ(''); go('news') }}><b>{r.label}</b><span>{r.sub}</span></button>
                    ) : r.href ? (
                      <a href={r.href}><b>{r.label}</b><span>{r.sub}</span></a>
                    ) : (
                      <span className="is-soon"><b>{r.label}</b><span>{r.sub}</span></span>
                    )}
                  </li>
                )) : <li className="is-none">Aucun résultat</li>}
              </ul>
            )}
          </div>

          <div id="in-essentials">
            <Group title="Essentiels" count={ESSENTIALS.length} open={!!open.essentials} onToggle={() => toggle('essentials')}>
              {ESSENTIALS.map(a => <Row key={a.id} app={a} />)}
            </Group>
          </div>
          <Group title="Actualité" count={NEWS.length} open={!!open.news} onToggle={() => toggle('news')}>
            {NEWS.map((x, i) => (
              <button key={x.id} type="button" className={'ms-in__row' + (i === slide ? ' is-on' : '')} onClick={() => { setSlide(i); go('news') }}>
                <span className="ms-in__thumb"><Img src={x.image} /></span>
                <span className="ms-in__rtxt"><b>{x.title}</b><span>{x.kicker} · {x.date}</span></span>
              </button>
            ))}
          </Group>
          <Group title="Mon périmètre" count={mine.length} open={!!open.mine} onToggle={() => toggle('mine')}>
            {mine.map(a => <Row key={a.id} app={a} />)}
          </Group>
        </aside>

        <div className="ms-in__main" ref={win} data-lenis-prevent>
          <p className="ms-in__mhello">Bonjour <b>{me?.first}</b></p>
          <header className="ms-in__bar">
            <nav className="ms-in__tabs" aria-label="Sections">
              {[['home', 'Accueil'], ['news', 'Actualité'], ['workspace', 'Mon périmètre']].map(([id, label]) => (
                <button key={id} type="button" className={nav === id ? 'is-on' : ''} onClick={() => go(id)}>{label}</button>
              ))}
            </nav>
            <div className="ms-in__tools">
              <button type="button" className="ms-in__round" aria-label="Notifications"><Icon name="bell" /><i className="ms-in__dot" /></button>
              <span className="ms-in__av" title={me?.email}>{initials}</span>
            </div>
          </header>

          <section className="ms-in__hero" id="in-news" aria-label="Actualité de la Maison" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            {NEWS.map((x, i) => (
              <div key={x.id} className={'ms-in__slide' + (i === slide ? ' is-on' : '')} aria-hidden={i !== slide}>
                <Img src={x.image} />
              </div>
            ))}
            <div className="ms-in__shade" />
            <div className="ms-in__tags" key={'t' + n.id}>{[n.kicker, ...n.tags].map(t => <span key={t}>{t}</span>)}</div>
            <div className="ms-in__copy" key={n.id}>
              <h2 className="ms-in__title">{n.title}</h2>
              <p className="ms-in__text">{n.text}</p>
              <div className="ms-in__acts">
                {n.href
                  ? <a className="ms-in__btn ms-in__btn--white" href={n.href}><Icon name="news" />Lire l&apos;article</a>
                  : <span className="ms-in__btn ms-in__btn--white is-soon"><Icon name="news" />Lire l&apos;article</span>}
                <span className="ms-in__btn ms-in__btn--glass">{n.date}</span>
                <span className="ms-in__btn ms-in__btn--icon" aria-hidden="true"><Icon name="more" /></span>
              </div>
            </div>
            <div className="ms-in__arrows">
              <button type="button" aria-label="Actualité précédente" onClick={() => setSlide(s => (s - 1 + NEWS.length) % NEWS.length)}><Icon name="back" /></button>
              <button type="button" aria-label="Actualité suivante" onClick={() => setSlide(s => (s + 1) % NEWS.length)}><Icon name="arrow" /></button>
            </div>
            <div className="ms-in__dots" aria-hidden="true">
              {NEWS.map((x, i) => <i key={x.id} className={i === slide ? 'is-on' : ''} />)}
            </div>
          </section>

          <section className="ms-in__ws" id="in-workspace" aria-label="Mon périmètre">
            <div className="ms-in__shead">
              <h2>Mon périmètre</h2>
              <span className="ms-in__pill">{mine.length} application{mine.length > 1 ? 's' : ''}</span>
            </div>
            {mine.length
              ? <div className="ms-in__cards">{mine.map(a => <Card key={a.id} app={a} />)}</div>
              : <p className="ms-in__empty">Vos applications apparaîtront ici dès que votre périmètre sera défini.</p>}
          </section>
        </div>
      </div>
    </main>
  )
}
