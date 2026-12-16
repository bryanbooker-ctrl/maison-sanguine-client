'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { Icon, insideHref } from '../inside/Shell'
import '../inside/inside.css'

type Step = 'login' | 'change' | 'done'

const CHECKS: [string, (p: string) => boolean][] = [
  ['12 caractères minimum', p => p.length >= 12],
  ['Une majuscule et une minuscule', p => /[a-z]/.test(p) && /[A-Z]/.test(p)],
  ['Un chiffre', p => /\d/.test(p)],
  ['Un caractère spécial', p => /[^A-Za-z0-9]/.test(p)],
]

const ERRORS: Record<string, string> = {
  current: 'Le mot de passe actuel est incorrect.',
  weak: 'Le nouveau mot de passe ne respecte pas les règles ci-dessous.',
  reused: 'Ce mot de passe a déjà été utilisé. Choisissez-en un nouveau.',
  update: "Le mot de passe n'a pas pu être modifié. Merci de réessayer.",
}

function Field({ label, type, value, onChange, auto, show, onShow }: { label: string; type: string; value: string; onChange: (v: string) => void; auto: string; show?: boolean; onShow?: () => void }) {
  return (
    <label className="ms-lg__field">
      <span>{label}</span>
      <div>
        <input type={onShow ? (show ? 'text' : 'password') : type} value={value} autoComplete={auto} required onChange={e => onChange(e.target.value)} />
        {onShow && <button type="button" aria-label={show ? 'Masquer' : 'Afficher'} onClick={onShow}><Icon name={show ? 'eyeoff' : 'eye'} /></button>}
      </div>
    </label>
  )
}

export default function InsideLogin() {
  const [step, setStep] = useState<Step>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [show, setShow] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [expired, setExpired] = useState(false)
  const [classic, setClassic] = useState(false)

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const t = window.requestAnimationFrame(() => {
      if (q.get('acces') === 'mdp') setClassic(true)
      if (q.has('erreur')) setError("La connexion avec Microsoft n'a pas abouti. Merci de réessayer.")
    })
    return () => window.cancelAnimationFrame(t)
  }, [])

  const microsoft = async () => {
    if (busy) return
    setBusy(true); setError('')
    const { error: bad } = await createClient().auth.signInWithOAuth({
      provider: 'azure',
      options: { scopes: 'email openid profile', redirectTo: `${window.location.origin}/auth/callback?next=/` },
    })
    if (bad) { setBusy(false); setError("La connexion avec Microsoft n'a pas pu démarrer. Merci de réessayer.") }
  }

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    if (['acces', 'erreur', 'deconnecte', 'renouveler'].some(k => q.has(k))) return
    const t = window.requestAnimationFrame(() => { microsoft() })
    return () => window.cancelAnimationFrame(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('renouveler')) return
    const t = window.requestAnimationFrame(() => setStep('change'))
    fetch('/api/inside/me', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(me => { if (me?.expiresAt) setExpired(true) }).catch(() => {})
    return () => window.cancelAnimationFrame(t)
  }, [])

  const home = () => window.location.assign(insideHref('/'))

  const login = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true); setError('')
    const supabase = createClient()
    const { error: bad } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
    if (bad) { setBusy(false); setError('Adresse e-mail ou mot de passe incorrect.'); return }
    const r = await fetch('/api/inside/me', { cache: 'no-store' }).catch(() => null)
    if (!r || !r.ok) {
      await supabase.auth.signOut()
      setBusy(false); setError('Cet accès est réservé aux adresses professionnelles de Maison Sanguine.'); return
    }
    const me = await r.json()
    if (me.mustChange) { setCurrent(password); setExpired(!!me.expiresAt); setStep('change'); setBusy(false); return }
    home()
  }

  const change = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!CHECKS.every(([, ok]) => ok(next))) { setError(ERRORS.weak); return }
    if (next !== again) { setError('Les deux mots de passe ne sont pas identiques.'); return }
    setBusy(true); setError('')
    const r = await fetch('/api/inside/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ current, next }) }).catch(() => null)
    setBusy(false)
    if (!r || !r.ok) { const d = r ? await r.json().catch(() => ({})) : {}; setError(ERRORS[d.error] || ERRORS.update); return }
    setStep('done')
    window.setTimeout(home, 1400)
  }

  const toggle = (k: string) => setShow(s => s === k ? '' : k)

  return (
    <main className="ms-in ms-lg">
      <div className="ms-lg__stage">
        <section className="ms-lg__card" key={step}>

          {step === 'login' && <>
            <h1 className="ms-lg__logo"><Image src="/inside/ms-seal.png" alt="Maison Sanguine" width={56} height={56} priority /></h1>
            <p className="ms-lg__text">Connectez-vous avec votre compte professionnel Maison Sanguine.</p>
            <div className="ms-lg__form">
              {error && !classic && <p className="ms-lg__err" role="alert">{error}</p>}
              <button type="button" className="ms-lg__btn" disabled={busy} onClick={microsoft}>{busy ? 'Connexion' : 'Se connecter avec Microsoft'}</button>
            </div>
            {classic && (
              <form onSubmit={login} className="ms-lg__form">
                <Field label="Adresse e-mail" type="email" auto="username" value={email} onChange={v => { setEmail(v); setError('') }} />
                <Field label="Mot de passe" type="password" auto="current-password" value={password} onChange={v => { setPassword(v); setError('') }} show={show === 'p'} onShow={() => toggle('p')} />
                {error && <p className="ms-lg__err" role="alert">{error}</p>}
                <button type="submit" className="ms-lg__btn" disabled={busy}>{busy ? 'Connexion' : 'Se connecter'}</button>
              </form>
            )}
          </>}

          {step === 'change' && <>
            <h1 className="ms-lg__title">Nouveau mot de passe</h1>
            <p className="ms-lg__text">{expired ? 'Votre mot de passe a plus de 3 mois. Pour la sécurité de tous, choisissez-en un nouveau.' : 'Bienvenue. Avant de commencer, remplacez le mot de passe qui vous a été remis par un mot de passe personnel.'}</p>
            <form onSubmit={change} className="ms-lg__form">
              {!current && <Field label="Mot de passe actuel" type="password" auto="current-password" value={current} onChange={v => { setCurrent(v); setError('') }} show={show === 'c'} onShow={() => toggle('c')} />}
              <Field label="Nouveau mot de passe" type="password" auto="new-password" value={next} onChange={v => { setNext(v); setError('') }} show={show === 'n'} onShow={() => toggle('n')} />
              <Field label="Confirmer le mot de passe" type="password" auto="new-password" value={again} onChange={v => { setAgain(v); setError('') }} show={show === 'a'} onShow={() => toggle('a')} />
              <ul className="ms-lg__rules">
                {CHECKS.map(([l, ok]) => <li key={l} className={ok(next) ? 'is-ok' : ''}><Icon name="check" />{l}</li>)}
                <li className={next && again && next === again ? 'is-ok' : ''}><Icon name="check" />Les deux saisies sont identiques</li>
              </ul>
              {error && <p className="ms-lg__err" role="alert">{error}</p>}
              <button type="submit" className="ms-lg__btn" disabled={busy}>{busy ? 'Enregistrement' : 'Enregistrer'}</button>
            </form>
            <p className="ms-lg__note">Le mot de passe se renouvelle tous les 3 mois. Un ancien mot de passe ne peut pas être réutilisé.</p>
          </>}

          {step === 'done' && <>
            <h1 className="ms-lg__title">C&apos;est fait</h1>
            <p className="ms-lg__text">Votre nouveau mot de passe est enregistré. Ouverture d&apos;Inside.</p>
          </>}
        </section>
      </div>
    </main>
  )
}
