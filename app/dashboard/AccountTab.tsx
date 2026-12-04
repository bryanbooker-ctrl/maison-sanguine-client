'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase'

type Card = { id: string; brand: string; last4: string; expMonth: number; expYear: number }

const BRANDS: Record<string, string> = {
  visa: 'Visa', mastercard: 'Mastercard', amex: 'American Express', discover: 'Discover', diners: 'Diners Club', jcb: 'JCB', unionpay: 'UnionPay',
}

function resizeToJpeg(file: File, maxSide = 1600): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) { URL.revokeObjectURL(url); reject(new Error('canvas')); return }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      canvas.toBlob(b => (b ? resolve(b) : reject(new Error('blob'))), 'image/jpeg', 0.92)
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')) }
    img.src = url
  })
}

export default function AccountTab() {
  const supabase = createClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const [userId, setUserId] = useState('')
  const [loading, setLoading] = useState(true)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [username, setUsername] = useState('')
  const [savedUsername, setSavedUsername] = useState('')
  const [city, setCity] = useState('')
  const [bio, setBio] = useState('')
  const [isPrivate, setIsPrivate] = useState(true)
  const [avatar, setAvatar] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [usernameError, setUsernameError] = useState('')
  const [balance, setBalance] = useState(0)
  const [cards, setCards] = useState<Card[] | null>(null)
  const [cardsError, setCardsError] = useState('')
  const [cardBusy, setCardBusy] = useState(false)

  const loadCards = useCallback(async () => {
    try {
      const res = await fetch('/api/account/cards', { cache: 'no-store' })
      const data = await res.json()
      if (!res.ok) { setCardsError(data?.error || 'Your payment methods could not be loaded.'); setCards([]); return }
      setCardsError('')
      setCards(data.cards || [])
    } catch {
      setCardsError('Your payment methods could not be loaded.')
      setCards([])
    }
  }, [])

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setUserId(user.id)
      const { data: sp } = await supabase.from('social_profiles')
        .select('first_name, last_name, username, city, bio, is_private, avatar_url').eq('user_id', user.id).maybeSingle()
      setFirstName((sp?.first_name as string) || '')
      setLastName((sp?.last_name as string) || '')
      setUsername((sp?.username as string) || '')
      setSavedUsername(((sp?.username as string) || '').toLowerCase())
      setCity((sp?.city as string) || '')
      setBio((sp?.bio as string) || '')
      setIsPrivate(sp?.is_private !== false)
      setAvatar((sp?.avatar_url as string) || null)
      const { data: w } = await supabase.from('wallet_accounts').select('balance_cents').eq('user_id', user.id).maybeSingle()
      setBalance(Number(w?.balance_cents || 0))
      setLoading(false)
      loadCards()
      if (new URLSearchParams(window.location.search).get('card') === 'added') setMessage('Your payment method has been added.')
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const initials = ((firstName.trim()[0] || '') + (lastName.trim()[0] || '')).toUpperCase() || 'MS'

  const normalize = (v: string) => v.trim().replace(/^@/, '').toLowerCase()

  const validateUsername = async (value: string) => {
    const handle = normalize(value)
    if (!handle) { setUsernameError(''); return true }
    if (!/^[a-z0-9._]{3,30}$/.test(handle)) {
      setUsernameError('Use 3 to 30 characters: letters, numbers, dots or underscores.')
      return false
    }
    if (handle === savedUsername) { setUsernameError(''); return true }
    const { data } = await supabase.rpc('username_available', { p_username: handle })
    if (data === false) { setUsernameError('This username is already taken.'); return false }
    setUsernameError('')
    return true
  }

  const onPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !userId) return
    setError(''); setMessage(''); setUploading(true)
    try {
      const blob = await resizeToJpeg(file)
      const path = `${userId}/avatar-${Math.floor(Date.now() / 1000)}.jpg`
      const { error: upErr } = await supabase.storage.from('avatars').upload(path, blob, { contentType: 'image/jpeg', upsert: true })
      if (upErr) throw upErr
      const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path)
      const { error: dbErr } = await supabase.from('social_profiles').update({ avatar_url: pub.publicUrl }).eq('user_id', userId)
      if (dbErr) throw dbErr
      setAvatar(pub.publicUrl)
      setMessage('Your photo has been updated.')
    } catch {
      setError('Your photo could not be uploaded. Please try another image.')
    }
    setUploading(false)
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!userId) return
    setError(''); setMessage('')
    if (!(await validateUsername(username))) return
    setSaving(true)
    const handle = normalize(username)
    const { error: err } = await supabase.from('social_profiles').update({
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      username: handle || null,
      city: city.trim(),
      bio: bio.trim(),
      is_private: isPrivate,
    }).eq('user_id', userId)
    if (err) {
      setError(/duplicate|unique/i.test(err.message) ? 'This username is already taken.' : 'Your changes could not be saved. Please try again.')
      setSaving(false)
      return
    }
    await supabase.from('profiles').update({ first_name: firstName.trim(), last_name: lastName.trim() }).eq('id', userId)
    setSavedUsername(handle)
    setMessage('Your changes have been saved.')
    setSaving(false)
  }

  const addCard = async () => {
    setCardBusy(true); setCardsError('')
    try {
      const res = await fetch('/api/account/cards', { method: 'POST' })
      const data = await res.json()
      if (!res.ok || !data.url) { setCardsError(data?.error || 'The secure page could not be opened. Please try again.'); setCardBusy(false); return }
      window.location.href = data.url
    } catch {
      setCardsError('The secure page could not be opened. Please try again.')
      setCardBusy(false)
    }
  }

  const removeCard = async (id: string) => {
    setCardBusy(true); setCardsError('')
    try {
      const res = await fetch('/api/account/cards', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
      const data = await res.json()
      if (!res.ok) setCardsError(data?.error || 'The card could not be removed. Please try again.')
      else await loadCards()
    } catch {
      setCardsError('The card could not be removed. Please try again.')
    }
    setCardBusy(false)
  }

  const money = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR' }).format(balance / 100)

  if (loading) return <section className="ms-acc__dark" aria-busy="true" />

  return (
    <section className="ms-acc__dark">
      <div className="ms-acc__head">
        <h2 className="ms-acc__title">
          <span>My</span>
          <span className="ms-it">Account</span>
        </h2>
        <p className="ms-acc__desc ms-acc__lead">Keep your details up to date, manage your payment methods and follow your balance.</p>
      </div>

      <div className="ms-acc__acct">
        <form className="ms-acc__form" onSubmit={save} noValidate>
          <div className="ms-acc__photo">
            <button type="button" className="ms-acc__avatar" onClick={() => fileRef.current?.click()} aria-label="Change photo" style={avatar ? { backgroundImage: `url("${avatar.replace(/"/g, '%22')}")` } : undefined}>
              {avatar ? '' : initials}
            </button>
            <button type="button" className="ms-acc__textbtn" onClick={() => fileRef.current?.click()} disabled={uploading}>
              {uploading ? 'Uploading' : 'Change photo'}
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPhoto} />
          </div>

          <div className="ms-acc__row">
            <label className="ms-acc__field">
              <span className="ms-acc__label">First name</span>
              <input className="ms-acc__input" type="text" autoComplete="given-name" value={firstName} onChange={e => setFirstName(e.target.value)} />
            </label>
            <label className="ms-acc__field">
              <span className="ms-acc__label">Last name</span>
              <input className="ms-acc__input" type="text" autoComplete="family-name" value={lastName} onChange={e => setLastName(e.target.value)} />
            </label>
          </div>
          <label className={`ms-acc__field${usernameError ? ' is-err' : ''}`}>
            <span className="ms-acc__label">Username</span>
            <input className="ms-acc__input" type="text" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={username}
              onChange={e => { setUsername(e.target.value); setUsernameError('') }} onBlur={() => validateUsername(username)} />
            {usernameError && <span className="ms-acc__err" role="alert">{usernameError}</span>}
          </label>
          <label className="ms-acc__field">
            <span className="ms-acc__label">City</span>
            <input className="ms-acc__input" type="text" autoComplete="address-level2" value={city} onChange={e => setCity(e.target.value)} />
          </label>
          <label className="ms-acc__field">
            <span className="ms-acc__label">About you</span>
            <textarea className="ms-acc__input ms-acc__area" rows={3} value={bio} onChange={e => setBio(e.target.value)} />
          </label>
          <label className="ms-acc__check">
            <input type="checkbox" checked={isPrivate} onChange={e => setIsPrivate(e.target.checked)} />
            <span>
              <b>Private profile</b>
              <i>Only approved followers see your publications.</i>
            </span>
          </label>
          {error && <p className="ms-acc__err" role="alert">{error}</p>}
          {message && <p className="ms-acc__ok" role="status">{message}</p>}
          <button className="ms-acc__btn" type="submit" disabled={saving}>{saving ? 'Saving' : 'Save changes'}</button>
        </form>

        <div className="ms-acc__side">
          <div className="ms-acc__panel2">
            <span className="ms-acc__kick">Balance</span>
            <span className="ms-acc__amount">{money}</span>
            <p className="ms-acc__desc">Your balance can be used during the nights of the Maison. Adding funds opens soon.</p>
          </div>

          <div className="ms-acc__panel2">
            <span className="ms-acc__kick">Payment methods</span>
            {cards === null && <p className="ms-acc__desc">Loading</p>}
            {cards && cards.length === 0 && <p className="ms-acc__desc">No payment method saved yet.</p>}
            {cards && cards.map(c => (
              <div className="ms-acc__cardrow" key={c.id}>
                <span>{BRANDS[c.brand] || 'Card'} •••• {c.last4}<i>{String(c.expMonth).padStart(2, '0')}/{String(c.expYear).slice(-2)}</i></span>
                <button type="button" className="ms-acc__textbtn" onClick={() => removeCard(c.id)} disabled={cardBusy}>Remove</button>
              </div>
            ))}
            {cardsError && <p className="ms-acc__err" role="alert">{cardsError}</p>}
            <button type="button" className="ms-acc__btn ms-acc__btn--line" onClick={addCard} disabled={cardBusy}>Add a card</button>
            <p className="ms-acc__note">Card details are entered on a secure Stripe page and are never stored by Maison Sanguine.</p>
          </div>
        </div>
      </div>
    </section>
  )
}
