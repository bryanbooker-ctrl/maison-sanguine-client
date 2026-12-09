'use client'

import { Who } from './People'
import { useEffect, useMemo, useState } from 'react'
import { ESSENTIALS, NEWS, type InsideApp } from './data'
import Link from 'next/link'
import { Icon, Img, initial, insideHref, mineOf, useInside, type Hit } from './Shell'

type Post = { id: string; author: string; email?: string; body: string; created_at: string; likes: number; liked: boolean; mine: boolean }
type View = 'home' | 'news' | 'apps'

const HASH: Record<View, string> = { home: '', news: 'actualite', apps: 'applications' }
const fromHash = (): View => { const h = window.location.hash.slice(1); return h === HASH.news ? 'news' : h === HASH.apps ? 'apps' : 'home' }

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
    ? <Link className="ms-in__row" href={insideHref(app.href)}>{inner}</Link>
    : <span className="ms-in__row is-soon" aria-disabled="true">{inner}</span>
}

function AppRow({ app }: { app: InsideApp }) {
  return (
    <div className={'ms-in__arow' + (app.href ? '' : ' is-soon')}>
      <span className="ms-in__rico"><Icon name={app.icon} /></span>
      <span className="ms-in__rtxt"><b>{app.name}</b><span>{app.text}</span></span>
      {app.href ? <Link className="ms-in__open" href={insideHref(app.href)}>Ouvrir</Link> : <span className="ms-in__open is-soon">Bientôt</span>}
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
    ? <Link className="ms-in__tile" href={insideHref(app.href)}>{inner}</Link>
    : <div className="ms-in__tile is-soon" aria-disabled="true">{inner}</div>
}

export default function Inside() {
  const [view, setView] = useState<View>('home')
  const [open, setOpen] = useState(true)
  const [menu, setMenu] = useState('')
  const [posts, setPosts] = useState<Post[]>([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [err, setErr] = useState('')
  const [slide, setSlide] = useState(0)
  const [hold, setHold] = useState(false)

  useEffect(() => {
    fetch('/api/inside/posts', { cache: 'no-store' }).then(x => x.ok ? x.json() : { posts: [] }).then(p => setPosts(p.posts || [])).catch(() => {})
  }, [])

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

  useEffect(() => {
    const sync = () => setView(fromHash())
    const raf = window.requestAnimationFrame(sync)
    window.addEventListener('hashchange', sync)
    window.addEventListener('popstate', sync)
    return () => { window.cancelAnimationFrame(raf); window.removeEventListener('hashchange', sync); window.removeEventListener('popstate', sync) }
  }, [])

  const feed = useMemo(() => [...posts].sort((a, b) => b.created_at.localeCompare(a.created_at)), [posts])

  const go = (v: View) => {
    setMenu('')
    if (v === 'home') window.history.pushState(null, '', window.location.pathname + window.location.search)
    else window.history.pushState(null, '', '#' + HASH[v])
    setView(v)
  }

  const jump = (id: string) => window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120)

  const showNews = (i: number) => { go('news'); jump('news-' + NEWS[i]?.id) }

  const hits = (n: string): Hit[] => feed.filter(p => (p.body + ' ' + p.author).toLowerCase().includes(n))
    .map(p => ({ key: 'p' + p.id, label: p.author, sub: 'Publication', run: () => { go('home'); jump('post-' + p.id) } }))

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

  const { me } = useInside({ view, onNav: go, hits })
  const mine = mineOf(me)

  return (
        <>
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
                    <span className="ms-in__av"><Img src={me.photo} /><span>{initial(me.first)}</span></span>
                    <b>{me.name || me.first}</b>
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
                    <Who email={p.email} name={p.author}><span className="ms-in__av">{initial(p.author)}</span></Who>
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
        </>
  )
}
