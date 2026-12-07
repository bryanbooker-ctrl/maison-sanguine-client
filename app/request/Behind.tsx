'use client'

import { useEffect, useRef, useState } from 'react'

export type BehindItem = { title: string; poster?: string; video?: string }

export default function Behind({ item, eyebrow, title, text }: { item: BehindItem; eyebrow: string; title: [string, string]; text: string }) {
  const [playing, setPlaying] = useState(false)
  const [bad, setBad] = useState(false)
  const vid = useRef<HTMLVideoElement>(null)

  useEffect(() => () => vid.current?.pause(), [])

  const toggle = () => {
    const v = vid.current
    if (!v || bad) return
    if (v.paused) v.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    else { v.pause(); setPlaying(false) }
  }

  return (
    <div className="ms-behind">
      <div className="ms-behind__head">
        {eyebrow ? <p className="ms-behind__eye">{eyebrow}</p> : null}
        <h2 className="ms-behind__title">
          <span>{title[0]}</span>
          <span className="ms-it">{title[1]}</span>
        </h2>
        <p className="ms-behind__text">{text}</p>
      </div>

      <div className="ms-behind__stage">
        <div className={'ms-behind__card' + (playing ? ' is-playing' : '')} onClick={toggle}>
          {item.video && !bad ? (
            <video
              ref={vid}
              src={item.video}
              poster={item.poster}
              playsInline
              preload="metadata"
              onEnded={() => setPlaying(false)}
              onError={() => setBad(true)}
            />
          ) : item.poster ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.poster} alt="" draggable={false} onError={e => { e.currentTarget.style.display = 'none' }} />
          ) : null}
          <div className="ms-behind__veil" />
          <button
            type="button"
            className="ms-behind__play"
            aria-label={playing ? 'Pause' : 'Play ' + item.title}
            onClick={e => { e.stopPropagation(); toggle() }}
          >
            {playing ? (
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="3.6" height="14" rx="1" /><rect x="13.9" y="5" width="3.6" height="14" rx="1" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8.5 5.6v12.8a.8.8 0 0 0 1.2.7l10-6.4a.8.8 0 0 0 0-1.4l-10-6.4a.8.8 0 0 0-1.2.7z" /></svg>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
