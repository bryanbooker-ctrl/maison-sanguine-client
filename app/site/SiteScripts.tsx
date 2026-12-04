'use client'

import { useEffect } from 'react'
import { SITE_SCRIPTS } from './site-scripts'
import { FIT_SCRIPT } from './fit'

const OVERLAYS = '.ms-col-bk,.ms-col-fp,.ms-col-bar,.ms-col-cv,.ms-pop'

type Off = () => void

function tracked(run: () => void, offs: Off[]) {
  const w = window as unknown as Record<string, unknown>
  const wAdd = window.addEventListener
  const dAdd = document.addEventListener
  const setIv = window.setInterval
  const protos = [w.IntersectionObserver, w.MutationObserver, w.ResizeObserver]
    .filter(Boolean)
    .map(C => (C as { prototype: { observe: (...a: unknown[]) => void; disconnect: () => void } }).prototype)
  const seen = protos.map(p => p.observe)
  window.addEventListener = function (this: Window, type: string, fn: EventListenerOrEventListenerObject, opt?: boolean | AddEventListenerOptions) {
    offs.push(() => window.removeEventListener(type, fn, opt))
    return wAdd.call(this, type, fn, opt)
  } as typeof window.addEventListener
  document.addEventListener = function (this: Document, type: string, fn: EventListenerOrEventListenerObject, opt?: boolean | AddEventListenerOptions) {
    offs.push(() => document.removeEventListener(type, fn, opt))
    return dAdd.call(this, type, fn, opt)
  } as typeof document.addEventListener
  window.setInterval = function (this: Window, ...a: Parameters<typeof setInterval>) {
    const id = setIv.apply(this, a)
    offs.push(() => window.clearInterval(id))
    return id
  } as typeof window.setInterval
  protos.forEach((p, i) => {
    p.observe = function (this: { disconnect: () => void }, ...a: unknown[]) {
      offs.push(() => this.disconnect())
      return seen[i].apply(this, a)
    }
  })
  try {
    run()
  } finally {
    window.addEventListener = wAdd
    document.addEventListener = dAdd
    window.setInterval = setIv
    protos.forEach((p, i) => {
      p.observe = seen[i]
    })
  }
}

export default function SiteScripts({ extra = [], labels = {} }: { extra?: string[]; labels?: Record<string, string> }) {
  useEffect(() => {
    let nodes: HTMLScriptElement[] = []
    const offs: Off[] = []
    const run = () => {
      const tr = (code: string) => Object.entries(labels).reduce((c, [from, to]) => c.split(`'${from}'`).join(`'${to.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`), code)
      tracked(() => {
        nodes = [...SITE_SCRIPTS.map(tr), ...extra, FIT_SCRIPT].map(code => {
          const s = document.createElement('script')
          s.text = code
          document.body.appendChild(s)
          return s
        })
      }, offs)
    }
    const w = window as unknown as { __msChromeReady?: boolean }
    if (w.__msChromeReady) run()
    else window.addEventListener('ms:chrome', run, { once: true })
    return () => {
      window.removeEventListener('ms:chrome', run)
      offs.splice(0).forEach(off => {
        try {
          off()
        } catch {}
      })
      nodes.forEach(n => n.remove())
      document.querySelectorAll('body > [data-ms-rh-in]').forEach(n => n.remove())
      document.documentElement.classList.remove('ms-rh-on', 'ms-rh-pre', 'ms-rh-run')
      document.querySelectorAll(OVERLAYS).forEach(n => n.remove())
      document.documentElement.classList.remove('ms-col-lock', 'ms-col-gut')
      document.documentElement.style.overflow = ''
      delete (window as unknown as { __msHouse?: string | null }).__msHouse
    }
  }, [extra, JSON.stringify(labels)])
  return null
}
