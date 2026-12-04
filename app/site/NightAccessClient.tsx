'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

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
  labels: { request: string; access: string; includes: string; close: string; previous: string; next: string }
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
  const lead = useRef<HTMLDivElement>(null)
  const user = useRef(false)

  const show = useCallback(() => {
    window.clearTimeout(timer.current)
    setSel(0)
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
    setShown(false)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      setVisible(false)
      from.current?.focus?.({ preventScroll: true })
    }, 420)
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
    html.style.overflow = 'hidden'
    const focus = window.setTimeout(() => root.current?.focus({ preventScroll: true }), 80)
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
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
      document.removeEventListener('keydown', key)
    }
  }, [visible, hide])

  useEffect(() => {
    if (!visible || !user.current) return
    user.current = false
    if (!window.matchMedia('(max-width:767px)').matches) return
    const panel = root.current?.querySelector<HTMLElement>('.ms-na__panel')
    if (!panel) return
    const t0 = performance.now()
    let raf = 0
    const stop = () => cancelAnimationFrame(raf)
    const tick = () => {
      const el = lead.current
      if (!el) return
      const d = el.getBoundingClientRect().top - 84
      if (Math.abs(d) > 4) panel.scrollTop += d * 0.085
      if (performance.now() - t0 < 1100) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    panel.addEventListener('touchstart', stop, { once: true })
    panel.addEventListener('wheel', stop, { once: true })
    return () => {
      stop()
      panel.removeEventListener('touchstart', stop)
      panel.removeEventListener('wheel', stop)
    }
  }, [visible, sel])

  if (!visible) return null

  const items = [{ title: p.title, text: [p.intro], gallery: [] as string[] }, ...p.rows]
  const cur = items[sel]
  const real = cur.gallery.filter(s => ok[s])
  const list: (string | null)[] = real.length ? real : cur.gallery.map(() => null)
  const g = Math.min(gi, Math.max(list.length - 1, 0))
  const step = (d: number) => setGi((g + d + list.length) % list.length)

  return createPortal(
    <div ref={root} tabIndex={-1} className={'ms-na' + (shown ? ' is-on' : '')} role="dialog" aria-modal="true" aria-label={p.title}>
      <div className="ms-na__bg" onClick={hide} />
      <section className="ms-na__panel" data-lenis-prevent>
        <header className="ms-na__head">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/ms-27.png" alt="Maison Sanguine" draggable={false} />
          <i aria-hidden="true" />
          <span>{p.labels.access}</span>
        </header>
        <div className="ms-na__scroll" data-lenis-prevent>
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
              <div key={it.title} ref={on ? lead : undefined} className={'ms-na__item' + (on ? ' is-sel' : '')}>
                <button
                  type="button"
                  className="ms-na__ih"
                  aria-expanded={on}
                  onClick={() => {
                    user.current = true
                    setSel(i)
                    setGi(0)
                  }}
                >
                  <span>{it.title}</span>
                  <svg viewBox="0 0 20 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2 2l8 8 8-8" />
                  </svg>
                </button>
                <div className="ms-na__bd">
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
        <div className="ms-na__foot">
          <a className="ms-na__cta" href={p.href}>
            {p.labels.request}
          </a>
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
          <div key={'g' + sel} className="ms-na__gal ms-na__fade" onClick={e => e.stopPropagation()}>
            <h2 className="ms-na__gt">{cur.title}</h2>
            <div className="ms-na__gm">
              {list[g] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={list[g] as string} alt={cur.title} draggable={false} />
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
