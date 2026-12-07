'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

export type BehindItem = { theme: string; title: string; poster?: string; video?: string }

const STEP = [0, 0.81, 1.37]
const SCALE = [1, 0.62, 0.5]
const FADE = [1, 0.55, 0]

export default function Behind({ items, eyebrow, title, text }: { items: BehindItem[]; eyebrow: string; title: [string, string]; text: string }) {
  const [cur, setCur] = useState(0)
  const [playing, setPlaying] = useState(-1)
  const [bad, setBad] = useState<Record<number, boolean>>({})
  const curRef = useRef(0)
  const lock = useRef(0)
  const touch = useRef<number | null>(null)
  const reel = useRef<HTMLDivElement>(null)
  const vids = useRef<(HTMLVideoElement | null)[]>([])

  const go = useCallback((n: number) => {
    const t = Math.max(0, Math.min(items.length - 1, n))
    if (t === curRef.current) return
    vids.current.forEach(v => v?.pause())
    setPlaying(-1)
    curRef.current = t
    setCur(t)
  }, [items.length])

  useEffect(() => {
    const el = reel.current
    if (!el) return
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 6) return
      e.preventDefault()
      const now = Date.now()
      if (now - lock.current < 700) return
      lock.current = now
      go(curRef.current + (e.deltaY > 0 ? 1 : -1))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [go])

  useEffect(() => () => vids.current.forEach(v => v?.pause()), [])

  const toggle = (k: number) => {
    const v = vids.current[k]
    if (!v || bad[k]) return
    if (v.paused) {
      v.play().then(() => setPlaying(k)).catch(() => setPlaying(-1))
    } else {
      v.pause()
      setPlaying(-1)
    }
  }

  return (
    <div className="ms-behind">
      <div className="ms-behind__head">
        <p className="ms-behind__eye">{eyebrow}</p>
        <h2 className="ms-behind__title">
          <span>{title[0]}</span>
          <span className="ms-it">{title[1]}</span>
        </h2>
        <p className="ms-behind__text">{text}</p>
      </div>

      <div
        ref={reel}
        className="ms-behind__reel"
        data-lenis-prevent
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label={title.join(' ')}
        onKeyDown={e => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1) }
          if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1) }
        }}
        onTouchStart={e => { touch.current = e.touches[0].clientY }}
        onTouchEnd={e => {
          if (touch.current === null) return
          const dy = touch.current - e.changedTouches[0].clientY
          touch.current = null
          if (Math.abs(dy) > 40) go(cur + (dy > 0 ? 1 : -1))
        }}
      >
        {items.map((it, k) => {
          const d = k - cur
          const a = Math.min(Math.abs(d), 2)
          const s = Math.sign(d)
          const on = d === 0
          return (
            <div
              key={it.theme + k}
              className={'ms-behind__card' + (on ? ' is-on' : '') + (playing === k ? ' is-playing' : '')}
              style={{
                transform: `translate3d(-50%, calc(-50% + ${s * STEP[a]} * var(--h) + ${s * a * 14}px), 0) scale(${SCALE[a]})`,
                opacity: Math.abs(d) > 2 ? 0 : FADE[a],
                zIndex: 10 - a,
              }}
              aria-hidden={Math.abs(d) > 1}
              onClick={() => (on ? toggle(k) : go(k))}
            >
              {it.video && !bad[k] ? (
                <video
                  ref={el => { vids.current[k] = el }}
                  src={it.video}
                  poster={it.poster}
                  playsInline
                  preload={Math.abs(d) <= 1 ? 'metadata' : 'none'}
                  onEnded={() => setPlaying(-1)}
                  onError={() => setBad(b => ({ ...b, [k]: true }))}
                />
              ) : it.poster ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={it.poster} alt="" draggable={false} onError={e => { e.currentTarget.style.display = 'none' }} />
              ) : null}
              <div className="ms-behind__veil" />
              <div className="ms-behind__cap">
                <span>{it.theme}</span>
                <strong>{it.title}</strong>
              </div>
              {on && (
                <button
                  type="button"
                  className="ms-behind__play"
                  aria-label={playing === k ? 'Pause' : 'Play ' + it.title}
                  onClick={e => { e.stopPropagation(); toggle(k) }}
                >
                  {playing === k ? (
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="3.6" height="14" rx="1" /><rect x="13.9" y="5" width="3.6" height="14" rx="1" /></svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8.5 5.6v12.8a.8.8 0 0 0 1.2.7l10-6.4a.8.8 0 0 0 0-1.4l-10-6.4a.8.8 0 0 0-1.2.7z" /></svg>
                  )}
                </button>
              )}
            </div>
          )
        })}

        <div className="ms-behind__dots" role="tablist">
          {items.map((it, k) => (
            <button key={k} type="button" role="tab" aria-selected={k === cur} aria-label={it.theme} className={k === cur ? 'is-on' : ''} onClick={() => go(k)} />
          ))}
        </div>
      </div>
    </div>
  )
}
