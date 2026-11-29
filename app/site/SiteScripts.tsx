'use client'

import { useEffect } from 'react'
import { SITE_SCRIPTS } from './site-scripts'
import { FIT_SCRIPT } from './fit'

const OVERLAYS = '.ms-col-bk,.ms-col-fp,.ms-col-bar,.ms-col-cv,.ms-pop'

export default function SiteScripts({ extra = [], labels = {} }: { extra?: string[]; labels?: Record<string, string> }) {
  useEffect(() => {
    let nodes: HTMLScriptElement[] = []
    const run = () => {
      const tr = (code: string) => Object.entries(labels).reduce((c, [from, to]) => c.split(`'${from}'`).join(`'${to.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`), code)
      nodes = [...SITE_SCRIPTS.map(tr), ...extra, FIT_SCRIPT].map(code => {
        const s = document.createElement('script')
        s.text = code
        document.body.appendChild(s)
        return s
      })
    }
    const w = window as unknown as { __msChromeReady?: boolean }
    if (w.__msChromeReady) run()
    else window.addEventListener('ms:chrome', run, { once: true })
    return () => {
      window.removeEventListener('ms:chrome', run)
      nodes.forEach(n => n.remove())
      document.querySelectorAll(OVERLAYS).forEach(n => n.remove())
      document.documentElement.classList.remove('ms-col-lock', 'ms-col-gut')
      document.documentElement.style.overflow = ''
      delete (window as unknown as { __msHouse?: string | null }).__msHouse
    }
  }, [extra, JSON.stringify(labels)])
  return null
}
