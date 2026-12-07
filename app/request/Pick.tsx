'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

type Props = {
  id: string
  value: string
  options: string[]
  placeholder?: string
  search?: boolean
  onChange: (v: string) => void
}

const MARKS = new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']', 'g')
const norm = (s: string) => s.normalize('NFD').replace(MARKS, '').toLowerCase()

export default function Pick({ id, value, options, placeholder = 'Select', search = false, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const wrap = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)

  const shown = useMemo(() => {
    if (!q) return options
    const n = norm(q)
    return options.filter(o => norm(o).startsWith(n)).concat(options.filter(o => !norm(o).startsWith(n) && norm(o).includes(n)))
  }, [q, options])

  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', out)
    return () => document.removeEventListener('pointerdown', out)
  }, [open])

  useEffect(() => {
    if (!open) return
    const el = list.current?.children[active] as HTMLElement | undefined
    el?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  const start = () => {
    setQ('')
    setActive(Math.max(options.indexOf(value), 0))
    setOpen(true)
  }

  const choose = (v: string) => {
    onChange(v)
    setOpen(false)
    setQ('')
  }

  const key = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      start()
      return
    }
    if (!open) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, shown.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); if (shown[active]) choose(shown[active]) }
    else if (e.key === 'Escape' || e.key === 'Tab') setOpen(false)
  }

  return (
    <div ref={wrap} className={'ms-pick' + (open ? ' is-open' : '')}>
      <input
        id={id}
        className={'ms-sign__input' + (value ? '' : ' is-empty')}
        role="combobox"
        aria-expanded={open}
        aria-controls={id + '-list'}
        autoComplete="off"
        readOnly={!search || !open}
        placeholder={open && search ? 'Search' : placeholder}
        value={open && search ? q : value}
        onClick={() => (open ? setOpen(false) : start())}
        onKeyDown={key}
        onChange={e => { setQ(e.target.value); setActive(0) }}
      />
      {open && (
        <ul ref={list} id={id + '-list'} className="ms-pick__list" role="listbox">
          {shown.length ? shown.map((o, i) => (
            <li
              key={o}
              role="option"
              aria-selected={o === value}
              className={(i === active ? 'is-active' : '') + (o === value ? ' is-sel' : '')}
              onPointerDown={e => e.preventDefault()}
              onPointerEnter={() => setActive(i)}
              onClick={() => choose(o)}
            >
              {o}
            </li>
          )) : <li className="is-none">No result</li>}
        </ul>
      )}
    </div>
  )
}
