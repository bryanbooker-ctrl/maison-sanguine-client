'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase'

type MSWindow = Window & { MS?: { menu?: { sections?: { title: string }[] } } }

const DEFAULT_TITLE = 'Welcome'

function waitFor(sel: string, cb: (el: Element) => void, tries = 60) {
  const el = document.querySelector(sel)
  if (el) { cb(el); return }
  if (tries > 0) setTimeout(() => waitFor(sel, cb, tries - 1), 100)
}

function findTile(kicker: string, local?: string) {
  const ks = Array.from(document.querySelectorAll('#ms-menu .ms-drawer__kicker'))
  const k = ks.find(n => {
    const v = n.getAttribute('data-ms-kicker') || n.textContent?.trim()
    return v === kicker || (!!local && v === local)
  })
  return k ? (k.closest('.ms-drawer__link') as HTMLAnchorElement | null) : null
}

function setTile(a: HTMLAnchorElement, kicker: string, label: string, href: string) {
  const k = a.querySelector('.ms-drawer__kicker')
  const l = a.querySelector('.ms-drawer__label')
  if (k) {
    if (!k.getAttribute('data-ms-kicker')) k.setAttribute('data-ms-kicker', k.textContent?.trim() || '')
    k.textContent = kicker
  }
  if (l) {
    if (!l.getAttribute('data-ms-label')) l.setAttribute('data-ms-label', l.innerHTML)
    l.innerHTML = '<span></span>'
    ;(l.firstChild as HTMLElement).textContent = label
  }
  if (!a.getAttribute('data-ms-href')) a.setAttribute('data-ms-href', a.getAttribute('href') || '')
  a.setAttribute('href', href)
  a.removeAttribute('target')
  a.removeAttribute('rel')
}

function resetTile(a: HTMLAnchorElement) {
  const k = a.querySelector('.ms-drawer__kicker')
  const l = a.querySelector('.ms-drawer__label')
  if (k && k.getAttribute('data-ms-kicker')) k.textContent = k.getAttribute('data-ms-kicker')
  if (l && l.getAttribute('data-ms-label')) l.innerHTML = l.getAttribute('data-ms-label') || ''
  if (a.getAttribute('data-ms-href')) a.setAttribute('href', a.getAttribute('data-ms-href') || '')
  delete a.dataset.msLogout
}

const AV_CSS = 'html.ms-acct-only .ms-navigation__icon--cocktail,html.ms-acct-only .ms-navigation__icon--location{display:none!important}.ms-navigation__icon--account.has-av svg{display:none}.ms-nav-av{display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:calc(var(--ms-icon) * 1);height:calc(var(--ms-icon) * 1);margin:0;border-radius:50%;border:1px solid currentColor;background-size:cover;background-position:center;font-size:calc(var(--ms-icon) * .38);font-weight:400;letter-spacing:0;line-height:1;text-transform:uppercase;color:currentColor}'

function ensureCss() {
  if (document.getElementById('ms-nav-av-css')) return
  const st = document.createElement('style')
  st.id = 'ms-nav-av-css'
  st.textContent = AV_CSS
  document.head.appendChild(st)
}

function setNavAvatar(on: boolean, photo?: string | null, initials?: string) {
  ensureCss()
  document.querySelectorAll('.ms-navigation__icon--account').forEach(a => {
    let av = a.querySelector('.ms-nav-av') as HTMLElement | null
    if (!on) {
      av?.remove()
      a.classList.remove('has-av')
      return
    }
    if (!av) {
      av = document.createElement('span')
      av.className = 'ms-nav-av'
      a.appendChild(av)
    }
    av.style.backgroundImage = photo ? `url("${photo.replace(/"/g, '%22')}")` : ''
    av.textContent = photo ? '' : (initials || '')
    a.classList.add('has-av')
  })
}

function setTitle(text: string, base = DEFAULT_TITLE) {
  const sec = (window as MSWindow).MS?.menu?.sections
  if (sec && sec[0]) sec[0].title = text
  const on = document.querySelector('#ms-menu .ms-drawer__title-text.is-on')
  const first = document.querySelectorAll('#ms-menu .ms-drawer__title-text')
  const cur = on?.textContent?.trim().toLowerCase()
  const b = base.toLowerCase()
  if (on && (cur === b || cur?.startsWith(b + ',') || cur?.startsWith(b + '，'))) on.textContent = text
  else if (!on && first[0]) first[0].textContent = text
}

export default function MenuSession({ dict }: { dict?: Record<string, string> }) {
  const pathname = usePathname()

  useEffect(() => {
    ensureCss()
    document.documentElement.classList.toggle('ms-acct-only', /^\/dashboard(\/|$)/.test(pathname || ''))
    return () => document.documentElement.classList.remove('ms-acct-only')
  }, [pathname])

  useEffect(() => {
    const tr = (k: string) => (dict && dict[k]) || k
    const supabase = createClient()
    let alive = true

    const logout = async (e: Event) => {
      const a = (e.target as Element).closest('a[data-ms-logout]')
      if (!a) return
      e.preventDefault()
      e.stopPropagation()
      await supabase.auth.signOut()
      window.location.href = '/auth/login'
    }
    document.addEventListener('click', logout, true)

    const apply = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!alive) return
      waitFor('.ms-navigation__icon--account', async () => {
        if (!user) { setNavAvatar(false); return }
        const [{ data: sp }, { data: pr }] = await Promise.all([
          supabase.from('social_profiles').select('avatar_url, first_name, last_name').eq('user_id', user.id).maybeSingle(),
          supabase.from('profiles').select('first_name, last_name').eq('id', user.id).maybeSingle(),
        ])
        if (!alive) return
        const first = ((sp?.first_name || pr?.first_name || '') as string).trim()
        const last = ((sp?.last_name || pr?.last_name || '') as string).trim()
        const initials = ((first[0] || '') + (last[0] || '')).toUpperCase() || 'MS'
        setNavAvatar(true, sp?.avatar_url as string | null, initials)
      })
      waitFor('#ms-menu .ms-drawer__kicker', async () => {
        const next = findTile('Upcoming Night', tr('Upcoming Night'))
        const account = findTile('My MS', tr('My MS'))

        if (!user) {
          setTitle(tr(DEFAULT_TITLE), tr(DEFAULT_TITLE))
          if (next) resetTile(next)
          if (account) resetTile(account)
          return
        }

        const [{ data: p }, { data: r }] = await Promise.all([
          supabase.from('profiles').select('first_name').eq('id', user.id).single(),
          supabase.from('reservations').select('experience_name, experience_date').eq('user_id', user.id)
            .gte('experience_date', new Date().toISOString().slice(0, 10))
            .order('experience_date', { ascending: true }).limit(1),
        ])
        if (!alive) return

        const name = (p?.first_name || '').trim()
        setTitle(name ? `${tr(DEFAULT_TITLE)}, ${name}` : tr(DEFAULT_TITLE), tr(DEFAULT_TITLE))

        if (next && r && r[0]) setTile(next, tr('Your Next Night'), r[0].experience_name, '/dashboard?tab=experiences')
        else if (next) resetTile(next)

        if (account) {
          setTile(account, tr('My MS'), tr('Log out'), '/auth/login')
          account.dataset.msLogout = '1'
        }
      })
    }

    apply()
    const { data: sub } = supabase.auth.onAuthStateChange(() => { apply() })

    return () => {
      alive = false
      document.removeEventListener('click', logout, true)
      sub.subscription.unsubscribe()
    }
  }, [dict])

  return null
}
