'use client'

import { useEffect, useRef, useState } from 'react'

export type Person = { email: string; first: string; last: string; title: string; entity: string; roles: string[] }
export type Directory = { people: Person[]; manage: boolean }

let cache: Promise<Directory> | null = null
export const loadPeople = (fresh = false): Promise<Directory> => {
  if (!cache || fresh) cache = fetch('/api/inside/people', { cache: 'no-store' }).then(r => r.ok ? r.json() : { people: [], manage: false }).catch(() => ({ people: [], manage: false }))
  return cache
}

export const fullName = (p: Person) => [p.first, p.last].filter(Boolean).join(' ')

export function usePeople() {
  const [dir, setDir] = useState<Directory>({ people: [], manage: false })
  useEffect(() => { let on = true; loadPeople().then(d => { if (on) setDir(d) }); return () => { on = false } }, [])
  return dir
}

export function Who({ email, name, children }: { email?: string; name: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const [p, setP] = useState<Person | null | undefined>(undefined)
  const box = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!open) return
    let on = true
    loadPeople().then(d => { if (on) setP(d.people.find(x => x.email === (email || '').toLowerCase()) || null) })
    const out = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', out); document.addEventListener('keydown', esc)
    return () => { on = false; document.removeEventListener('mousedown', out); document.removeEventListener('keydown', esc) }
  }, [open, email])

  return (
    <span className="ms-in__who" ref={box}>
      <button type="button" className="ms-in__whobtn" aria-label={name} aria-expanded={open} onClick={() => setOpen(o => !o)}>{children}</button>
      {open && (
        <div className="ms-in__card" role="dialog" aria-label={name}>
          <b>{p ? fullName(p) : name}</b>
          <span>{p === undefined ? 'Chargement' : p ? (p.title || 'Poste non renseigné') + ' · ' + p.entity : 'Fiche non renseignée'}</span>
          {email && <a href={'mailto:' + email}>{email}</a>}
        </div>
      )}
    </span>
  )
}
