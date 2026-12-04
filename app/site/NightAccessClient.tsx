'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

type Row = { title: string; text: string[] }

type Props = {
  title: string
  edition: string
  place: string
  date: string
  intro: string
  rows: Row[]
  cover: string
  href: string
  labels: { request: string; access: string; includes: string; close: string }
}

export default function NightAccessClient(p: Props) {
  const [visible, setVisible] = useState(false)
  const [shown, setShown] = useState(false)
  const [open, setOpen] = useState<number | null>(null)
  const [img, setImg] = useState(true)
  const root = useRef<HTMLDivElement>(null)
  const from = useRef<HTMLElement | null>(null)
  const timer = useRef(0)

  const show = useCallback(() => {
    window.clearTimeout(timer.current)
    setOpen(null)
    setImg(true)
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

  if (!visible) return null

  return createPortal(
    <div ref={root} tabIndex={-1} className={'ms-na' + (shown ? ' is-on' : '')} role="dialog" aria-modal="true" aria-label={p.title}>
      <div className="ms-na__bg" onClick={hide} />
      <section className="ms-na__panel">
        <header className="ms-na__head">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/ms-27.png" alt="Maison Sanguine" draggable={false} />
          <i aria-hidden="true" />
          <span>{p.labels.access}</span>
        </header>
        <div className="ms-na__scroll" data-lenis-prevent>
          <h2 className="ms-na__title">
            <span>{p.edition}</span>
            <span className="ms-na__it">{p.place}</span>
          </h2>
          <p className="ms-na__date">{p.date}</p>
          <h3 className="ms-na__sub">{p.labels.includes}</h3>
          <div className="ms-na__lead">
            <h4>{p.title}</h4>
            <p>{p.intro}</p>
          </div>
          {p.rows.map((r, i) => (
            <div key={r.title} className={'ms-na__row' + (open === i ? ' is-open' : '')}>
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                <span>{r.title}</span>
                <svg viewBox="0 0 20 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M2 2l8 8 8-8" />
                </svg>
              </button>
              <div className="ms-na__more">
                <div>
                  {r.text.map(line => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="ms-na__foot">
          <a className="ms-na__cta" href={p.href}>
            {p.labels.request}
          </a>
        </div>
      </section>
      <div className="ms-na__stage" onClick={hide}>
        <div className={'ms-na__cover' + (img ? ' has-img' : '')} onClick={e => e.stopPropagation()}>
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="ms-na__cimg" src={p.cover} alt={p.title} draggable={false} onError={() => setImg(false)} />
          ) : (
            <>
              <span className="ms-na__ctop">{p.edition}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="ms-na__clogo" src="/brand/ms-27.png" alt="" draggable={false} />
              <span className="ms-na__cbot">
                <em>{p.place}</em>
                <small>{p.date}</small>
              </span>
            </>
          )}
        </div>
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
