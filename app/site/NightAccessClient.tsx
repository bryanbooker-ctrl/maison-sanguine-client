'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

function bez(x1: number, y1: number, x2: number, y2: number) {
  return (t: number) => {
    if (t <= 0 || t >= 1) return t
    let a = 0
    let b = 1
    let m = t
    for (let k = 0; k < 22; k++) {
      m = (a + b) / 2
      const x = 3 * (1 - m) * (1 - m) * m * x1 + 3 * (1 - m) * m * m * x2 + m * m * m
      if (x < t) a = m
      else b = m
    }
    return 3 * (1 - m) * (1 - m) * m * y1 + 3 * (1 - m) * m * m * y2 + m * m * m
  }
}

const ease = bez(0.4, 0, 0.2, 1)

type Row = { title: string; text: string[]; gallery: string[] }

function Strip({ list, label }: { list: (string | null)[]; label: string }) {
  const [n, setN] = useState(0)
  return (
    <div className="ms-na__m">
      <div
        className="ms-na__strip"
        onScroll={e => {
          const el = e.currentTarget
          const k = el.children[0] ? (el.children[0] as HTMLElement).offsetWidth + 12 : 1
          setN(Math.max(0, Math.min(list.length - 1, Math.round(el.scrollLeft / k))))
        }}
      >
        {list.map((src, i) => (
          <div key={i} className="ms-na__slide">
            {src && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt={label + ' ' + (i + 1)} draggable={false} />
            )}
          </div>
        ))}
      </div>
      {list.length > 1 && (
        <div className="ms-na__dots" aria-hidden="true">
          {list.map((_, i) => (
            <i key={i} className={i === n ? 'is-on' : ''} />
          ))}
        </div>
      )}
    </div>
  )
}

type Props = {
  title: string
  edition: string
  place: string
  date: string
  intro: string
  rows: Row[]
  cover: string
  href: string
  labels: { request: string; access: string; includes: string; close: string; previous: string; next: string; member: string; guest: string }
}

export default function NightAccessClient(p: Props) {
  const [visible, setVisible] = useState(false)
  const [shown, setShown] = useState(false)
  const [sel, setSel] = useState(0)
  const [gi, setGi] = useState(0)
  const [img, setImg] = useState(true)
  const [ok, setOk] = useState<Record<string, boolean>>({})
  const root = useRef<HTMLDivElement>(null)
  const from = useRef<HTMLElement | null>(null)
  const timer = useRef(0)
  const rows = useRef(p.rows)
  const panelRef = useRef<HTMLElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const bds = useRef<(HTMLDivElement | null)[]>([])
  const anim = useRef<{ finish: () => void } | null>(null)

  const [pick, setPick] = useState(false)
  const pickRef = useRef(false)
  const choose = useCallback((v: boolean) => {
    pickRef.current = v
    setPick(v)
  }, [])

  const show = useCallback(() => {
    window.clearTimeout(timer.current)
    anim.current?.finish()
    setSel(0)
    pickRef.current = false
    setPick(false)
    setGi(0)
    setImg(true)
    rows.current.forEach(r =>
      r.gallery.forEach(src => {
        const im = new window.Image()
        im.onload = () => setOk(o => ({ ...o, [src]: true }))
        im.onerror = () => setOk(o => ({ ...o, [src]: false }))
        im.src = src
      }),
    )
    setVisible(true)
    requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)))
  }, [])

  const hide = useCallback(() => {
    anim.current?.finish()
    setShown(false)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      setVisible(false)
      from.current?.focus?.({ preventScroll: true })
    }, 340)
  }, [])

  useEffect(() => {
    const on = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.('a.ms-rh__btn') as HTMLElement | null
      if (!a) return
      e.preventDefault()
      e.stopPropagation()
      from.current = a
      show()
    }
    document.addEventListener('click', on, true)
    return () => document.removeEventListener('click', on, true)
  }, [show])

  useEffect(() => {
    if (!visible) return
    const html = document.documentElement
    const prev = html.style.overflow
    const prevPad = html.style.paddingRight
    const bar = window.innerWidth - html.clientWidth
    html.style.overflow = 'hidden'
    if (bar > 0) html.style.paddingRight = bar + 'px'
    const focus = window.setTimeout(() => root.current?.focus({ preventScroll: true }), 80)
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pickRef.current) {
          pickRef.current = false
          setPick(false)
          return
        }
        hide()
        return
      }
      if (e.key !== 'Tab' || !root.current) return
      const nodes = Array.from(root.current.querySelectorAll<HTMLElement>('a[href],button'))
      if (!nodes.length) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      const cur = document.activeElement
      if (e.shiftKey && cur === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && cur === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', key)
    return () => {
      window.clearTimeout(focus)
      html.style.overflow = prev
      html.style.paddingRight = prevPad
      document.removeEventListener('keydown', key)
    }
  }, [visible, hide])

  if (!visible) return null

  const items = [{ title: p.title, text: [p.intro], gallery: [] as string[] }, ...p.rows]
  const cur = items[sel]
  const real = cur.gallery.filter(s => ok[s])
  const list: (string | null)[] = real.length ? real : cur.gallery.map(() => null)
  const g = Math.min(gi, Math.max(list.length - 1, 0))
  const step = (d: number) => setGi((g + d + list.length) % list.length)

  const select = (i: number) => {
    if (i === sel) return
    anim.current?.finish()
    const oldBd = bds.current[sel]
    const newBd = bds.current[i]
    const panel = panelRef.current
    const scroller = scrollRef.current
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!oldBd || !newBd || !panel || !scroller || still) {
      setSel(i)
      setGi(0)
      return
    }
    const mobile = window.matchMedia('(max-width:767px)').matches
    const oldH = oldBd.offsetHeight
    const newH = (newBd.firstElementChild as HTMLElement).offsetHeight
    const s0 = panel.scrollTop
    const rel = (newBd.parentElement as HTMLElement).getBoundingClientRect().top - panel.getBoundingClientRect().top
    const final = rel - (sel < i ? oldH : 0)
    const top = 84
    const bottom = panel.clientHeight - 124
    let want = final
    if (final < top) want = top
    else if (final + newH > bottom) want = Math.max(top, bottom - newH)
    const target = mobile ? Math.max(0, s0 + final - want) : s0
    if (mobile) scroller.style.minHeight = scroller.offsetHeight + 'px'
    let touched = false
    const touch = () => {
      touched = true
    }
    panel.addEventListener('touchstart', touch, { passive: true })
    panel.addEventListener('wheel', touch, { passive: true })
    oldBd.style.height = oldH + 'px'
    newBd.style.height = '0px'
    setSel(i)
    setGi(0)
    let t0 = -1
    let raf = 0
    let done = false
    const end = () => {
      if (done) return
      done = true
      cancelAnimationFrame(raf)
      oldBd.style.height = ''
      newBd.style.height = ''
      scroller.style.minHeight = ''
      if (mobile && !touched) panel.scrollTop = target
      panel.removeEventListener('touchstart', touch)
      panel.removeEventListener('wheel', touch)
      anim.current = null
    }
    const tick = (now: number) => {
      if (t0 < 0) t0 = now
      const t = Math.min(1, (now - t0) / 560)
      const e = ease(t)
      oldBd.style.height = (oldH * (1 - e)).toFixed(2) + 'px'
      newBd.style.height = (newH * e).toFixed(2) + 'px'
      if (mobile && !touched) panel.scrollTop = s0 + (target - s0) * e
      if (t < 1) raf = requestAnimationFrame(tick)
      else end()
    }
    raf = requestAnimationFrame(tick)
    anim.current = { finish: end }
  }

  return createPortal(
    <div ref={root} tabIndex={-1} className={'ms-na' + (shown ? ' is-on' : '')} role="dialog" aria-modal="true" aria-label={p.title}>
      <div className="ms-na__bg" onClick={hide} />
      <section ref={panelRef} className="ms-na__panel" data-lenis-prevent>
        <header className="ms-na__head">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/ms-27.png" alt="Maison Sanguine" draggable={false} />
          <i aria-hidden="true" />
          <span>{p.labels.access}</span>
        </header>
        <div ref={scrollRef} className="ms-na__scroll" data-lenis-prevent>
          <div className="ms-na__title" role="heading" aria-level={2}>
            <div className="ms-na__ed">{p.edition}</div>
            <div className="ms-na__it">{p.place}</div>
          </div>
          <p className="ms-na__date">{p.date}</p>
          <h3 className="ms-na__sub">{p.labels.includes}</h3>
          {items.map((it, i) => {
            const on = sel === i
            const ls = (it.gallery.filter(x => ok[x]).length ? it.gallery.filter(x => ok[x]) : it.gallery.map(() => null)) as (string | null)[]
            return (
              <div key={it.title} className={'ms-na__item' + (on ? ' is-sel' : '')}>
                <button
                  type="button"
                  className="ms-na__ih"
                  aria-expanded={on}
                  onClick={() => select(i)}
                >
                  <span>{it.title}</span>
                  <svg viewBox="0 0 20 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2 2l8 8 8-8" />
                  </svg>
                </button>
                <div className="ms-na__bd" ref={el => {
                  bds.current[i] = el
                }}>
                  <div className="ms-na__bi">
                    {it.text.map(line => (
                      <p key={line}>{line}</p>
                    ))}
                    {i === 0 ? (
                      <div className="ms-na__m">
                        <div className="ms-na__mc">
                          {img ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={p.cover} alt={p.title} draggable={false} onError={() => setImg(false)} />
                          ) : null}
                        </div>
                      </div>
                    ) : (
                      <Strip list={ls} label={it.title} />
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
        <div className={'ms-na__dim' + (pick ? ' is-on' : '')} onClick={() => choose(false)} aria-hidden="true" />
        <div className={'ms-na__foot' + (pick ? ' is-pick' : '')}>
          <div className="ms-na__ctaw">
            <div className="ms-na__opts" aria-hidden={!pick}>
              {([['member', p.labels.member], ['new', p.labels.guest]] as const).map(([k, label]) => (
                <a key={k} className="ms-na__opt" href={p.href + (p.href.includes('?') ? '&' : '?') + 'as=' + k} tabIndex={pick ? 0 : -1}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/brand/ms-27.png" alt="" draggable={false} />
                  <i />
                  <span>{label}</span>
                  <svg className="ms-na__oa" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 9l6-6M4 3h5v5" /></svg>
                </a>
              ))}
            </div>
            <button type="button" className="ms-na__cta" aria-expanded={pick} aria-label={pick ? p.labels.close : p.labels.request} onClick={() => choose(!pick)}>
              <span className="ms-na__ctl">{p.labels.request}</span>
              <svg className="ms-na__ctx" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                <path d="M2 2l10 10M12 2L2 12" />
              </svg>
            </button>
          </div>
        </div>
      </section>
      <div className="ms-na__stage" onClick={hide}>
        {sel === 0 ? (
          <div key="cover" className={'ms-na__cover ms-na__fade' + (img ? ' has-img' : '')} onClick={e => e.stopPropagation()}>
            {img ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="ms-na__cimg" src={p.cover} alt={p.title} draggable={false} onError={() => setImg(false)} />
            ) : null}
          </div>
        ) : (
          <div key={'g' + sel} className="ms-na__gal ms-na__fade" aria-label={cur.title} onClick={e => e.stopPropagation()}>
            <div className="ms-na__gm">
              {list.map((src, i) =>
                src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={src} className={'ms-na__gi' + (i === g ? ' is-on' : '')} src={src} alt={i === g ? cur.title : ''} draggable={false} />
                ) : null
              )}
            </div>
            {list.length > 1 && (
              <div className="ms-na__gr">
                <button type="button" className="ms-na__ga" aria-label={p.labels.previous} onClick={() => step(-1)}>
                  <svg viewBox="0 0 10 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M8 2L2 8l6 6" />
                  </svg>
                </button>
                <div className="ms-na__ths">
                  {list.map((s, i) => (
                    <button key={i} type="button" className={'ms-na__th' + (i === g ? ' is-on' : '')} aria-label={cur.title + ' ' + (i + 1)} onClick={() => setGi(i)}>
                      {s && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={s} alt="" draggable={false} />
                      )}
                    </button>
                  ))}
                </div>
                <button type="button" className="ms-na__ga" aria-label={p.labels.next} onClick={() => step(1)}>
                  <svg viewBox="0 0 10 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2 2l6 6-6 6" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      <button type="button" className="ms-na__x" aria-label={p.labels.close} onClick={hide}>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M3 3l10 10M13 3L3 13" />
        </svg>
      </button>
    </div>,
    document.body,
  )
}
