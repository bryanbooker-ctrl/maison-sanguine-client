'use client'

import { useEffect, useMemo, useState } from 'react'
import { ESSENTIALS, FEATURE, NEWS, ROLES, WORKSPACE, type InsideApp } from './data'
import { createClient } from '@/lib/supabase'
import './inside.css'

type Me = { first: string; name: string; email: string; roles: string[] }
type Post = { id: string; author: string; email?: string; body: string; created_at: string; likes: number; liked: boolean; mine: boolean; news?: (typeof NEWS)[number] }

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
  heart: <><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" /></>,
  send: <><path d="M4 12 20 4l-5 16-3.5-6.5z" /><path d="m11.5 13.5 4-4" /></>,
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

const initial = (s?: string) => (s || '?').trim().slice(0, 1).toUpperCase()

function ago(iso: string) {
  const d = (Date.now() - new Date(iso).getTime()) / 1000
  if (d < 60) return "À l'instant"
  if (d < 3600) return Math.floor(d / 60) + ' min'
  if (d < 86400) return Math.floor(d / 3600) + ' h'
  if (d < 604800) return Math.floor(d / 86400) + ' j'
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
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
      <span className="ms-in__aico"><Icon name={app.icon} /></span>
      <span className="ms-in__rtxt"><b>{app.name}</b><span>{app.text}</span></span>
      {app.href ? <a className="ms-in__open" href={app.href}>Ouvrir</a> : <span className="ms-in__open is-soon">Bientôt</span>}
    </div>
  )
}

export default function Inside() {
  const [me, setMe] = useState<Me | null>(null)
  const [state, setState] = useState<'loading' | 'ok' | 'forbidden'>('loading')
  const [q, setQ] = useState('')
  const [nav, setNav] = useState('home')
  const [open, setOpen] = useState(true)
  const [menu, setMenu] = useState('')
  const [posts, setPosts] = useState<Post[]>([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [err, setErr] = useState('')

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
    if (!menu) return
    const close = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('.ms-in__pop')) setMenu('') }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menu])

  const mine = useMemo(() => {
    const roles = me?.roles || []
    return WORKSPACE.filter(a => !a.roles || roles.includes('direction') || a.roles.some(r => roles.includes(r)))
  }, [me])

  const feed = useMemo<Post[]>(() => {
    const house: Post[] = NEWS.slice(1).map(n => ({ id: 'n-' + n.id, author: 'Maison Sanguine', body: n.body, created_at: n.at, likes: 0, liked: false, mine: false, news: n }))
    return [...posts, ...house].sort((a, b) => b.created_at.localeCompare(a.created_at))
  }, [posts])

  const results = useMemo(() => {
    const n = q.trim().toLowerCase()
    if (!n) return []
    const apps = [...ESSENTIALS, ...mine].filter(a => (a.name + ' ' + a.text).toLowerCase().includes(n))
      .map(a => ({ key: 'a' + a.id, label: a.name, sub: a.href ? a.text : 'Bientôt disponible', href: a.href }))
    const news = feed.filter(p => (p.body + ' ' + (p.news?.title || '') + ' ' + p.author).toLowerCase().includes(n))
      .map(p => ({ key: 'p' + p.id, label: p.news?.title || p.author, sub: 'Actualité', href: '#post-' + p.id }))
    return [...apps, ...news].slice(0, 8)
  }, [q, mine, feed])

  const go = (id: string) => {
    setNav(id)
    if (id === 'essentials') setOpen(true)
    const el = document.getElementById('in-' + id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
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
    if (p.news) return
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

  const top = NEWS[0]
  const role = me?.roles.includes('direction') ? 'Direction' : me?.roles[0] ? ROLES[me.roles[0]] || 'Équipe' : 'Équipe'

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
        <nav className="ms-in__rail" aria-label="Navigation">
          {[['home', 'home', 'Accueil'], ['feed', 'news', 'Actualité'], ['essentials', 'grid', 'Essentiels'], ['workspace', 'star', 'Mon périmètre']].map(([id, icon, label]) => (
            <button key={id} type="button" className={nav === id ? 'is-on' : ''} aria-label={label} title={label} onClick={() => go(id)}><Icon name={icon} /></button>
          ))}
          <i />
          <button type="button" aria-label="Se déconnecter" title="Se déconnecter" onClick={signOut}><Icon name="out" /></button>
        </nav>

        <div className="ms-in__win" id="in-home">
          <aside className="ms-in__left" data-lenis-prevent>
            <div className="ms-in__hello">
              <h1 className="ms-in__h"><span>Bonjour</span><span className="ms-it">{me?.first}</span></h1>
              <p className="ms-in__kick">{role} · Maison Sanguine</p>
            </div>

            <div className="ms-in__search">
              <Icon name="search" />
              <input type="search" placeholder="Rechercher" aria-label="Rechercher une application ou une actualité"
                value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setQ('') }} />
              {q.trim() && (
                <ul className="ms-in__results" role="listbox">
                  {results.length ? results.map(r => (
                    <li key={r.key}>
                      {r.href ? <a href={r.href} onClick={() => setQ('')}><b>{r.label}</b><span>{r.sub}</span></a>
                        : <span className="is-soon"><b>{r.label}</b><span>{r.sub}</span></span>}
                    </li>
                  )) : <li className="is-none">Aucun résultat</li>}
                </ul>
              )}
            </div>

            <section className={'ms-in__grp' + (open ? ' is-open' : '')} id="in-essentials">
              <button type="button" className="ms-in__ghead" aria-expanded={open} onClick={() => setOpen(o => !o)}>
                <span className="ms-in__label">Essentiels <em>{ESSENTIALS.length}</em></span>
                <Icon name="chevron" />
              </button>
              <div className="ms-in__gbody"><div>{ESSENTIALS.map(a => <Row key={a.id} app={a} />)}</div></div>
            </section>
          </aside>

          <section className="ms-in__feed" id="in-feed" aria-label="Actualité de la Maison" data-lenis-prevent>
            {top && (
              <article className="ms-in__une" aria-label="À la une">
                <Img src={top.image} />
                <div className="ms-in__ushade" />
                <div className="ms-in__ucopy">
                  <div className="ms-in__utags"><span className="ms-in__tag ms-in__tag--white">À la une</span><span className="ms-in__tag">{top.kicker}</span></div>
                  <h2 className="ms-in__utitle">{top.title}</h2>
                  <p>{top.body}</p>
                  <span className="ms-in__udate">{top.date}</span>
                </div>
              </article>
            )}

            <form className="ms-in__compose" onSubmit={publish}>
              <div className="ms-in__chead">
                <span className="ms-in__av">{initial(me?.first)}</span>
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

            {feed.map(p => (
              <article key={p.id} className="ms-in__post" id={'post-' + p.id}>
                <span className={'ms-in__av' + (p.news ? ' ms-in__av--house' : '')}>{p.news ? 'MS' : initial(p.author)}</span>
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
                  {p.news && (
                    <div className="ms-in__media">
                      <Img src={p.news.image} />
                      <div className="ms-in__mshade" />
                      <div className="ms-in__mcopy">
                        <span className="ms-in__tag">{p.news.kicker}</span>
                        <h2 className="ms-in__mtitle">{p.news.title}</h2>
                        <p>{p.news.text}</p>
                      </div>
                    </div>
                  )}
                  {!p.news && (
                    <div className="ms-in__acts">
                      <button type="button" className={p.liked ? 'is-on' : ''} aria-pressed={p.liked} aria-label="J'aime" onClick={() => like(p)}><Icon name="heart" /></button>
                      {p.likes > 0 && <span>{p.likes} j&apos;aime</span>}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </section>

          <aside className="ms-in__right" data-lenis-prevent>
            <section id="in-workspace">
              <div className="ms-in__shead">
                <span className="ms-in__label">Mon périmètre</span>
                <span className="ms-in__count">{mine.length}</span>
              </div>
              {mine.length
                ? <div className="ms-in__alist">{mine.map(a => <AppRow key={a.id} app={a} />)}</div>
                : <p className="ms-in__empty">Vos applications apparaîtront ici dès que votre périmètre sera défini.</p>}
            </section>

            <section className="ms-in__feat">
              <div className="ms-in__shead"><span className="ms-in__label">À venir</span></div>
              <span className="ms-in__kick">{FEATURE.kicker}</span>
              <h2 className="ms-in__ftitle"><span>{FEATURE.title}</span><span className="ms-it">{FEATURE.place}</span></h2>
              <p className="ms-in__ftext">{FEATURE.text}</p>
              <div className="ms-in__fimg"><Img src={FEATURE.image} /></div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  )
}
