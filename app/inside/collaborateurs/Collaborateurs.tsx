'use client'

import { useEffect, useState } from 'react'
import { ROLES } from '../data'
import { Icon, initials, useInside } from '../Shell'
import { fullName, loadPeople, type Person } from '../People'

const ENTITIES = ['Maison Sanguine France', 'Maison Sanguine America']
const blank = { first: '', last: '', title: '', entity: ENTITIES[0], email: '', roles: [] as string[] }

const ERRORS: Record<string, string> = {
  missing: 'Le prénom, le nom et le poste sont obligatoires.',
  email: "L'adresse doit se terminer par @maisonsanguine.com.",
  exists: 'Une fiche existe déjà pour cette adresse.',
  account: "Le compte n'a pas pu être créé. Vérifiez l'adresse et réessayez.",
  storage: "La fiche n'a pas pu être enregistrée. Le dernier fichier supabase-inside.sql a-t-il été lancé ?",
}

const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/['’\s]+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/^-+|-+$/g, '')

export default function Collaborateurs() {
  const [people, setPeople] = useState<Person[]>([])
  const [manage, setManage] = useState(false)
  const [ready, setReady] = useState(false)
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(blank)
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [made, setMade] = useState<{ person: Person; password: string | null; emailed: boolean; existing: boolean } | null>(null)
  const [copied, setCopied] = useState(false)
  const [edit, setEdit] = useState<{ email: string; title: string; entity: string } | null>(null)

  const load = async (fresh = false) => {
    const d = await loadPeople(fresh)
    setPeople(d.people); setManage(d.manage); setReady(true)
  }
  useEffect(() => {
    Promise.resolve().then(() => {
      const h = decodeURIComponent(window.location.hash.slice(1))
      if (h) setQ(h)
      load()
    })
  }, [])

  const { open } = useInside({
    view: 'tool',
    rail: [
      { id: 'inside', icon: 'home', label: 'Retour à Inside', on: false, run: () => open('/') },
      { id: 'people', icon: 'people', label: 'Collaborateurs', on: true, run: () => {} },
    ],
  })

  const n = q.trim().toLowerCase()
  const list = people.filter(p => !n || [fullName(p), p.title, p.entity, p.email].join(' ').toLowerCase().includes(n))

  const set = (k: keyof typeof blank, v: string) => setForm(f => {
    const next = { ...f, [k]: v }
    if (!touched && (k === 'first' || k === 'last')) next.email = next.first && next.last ? `${slug(next.first)}.${slug(next.last)}@maisonsanguine.com` : ''
    return next
  })
  const toggle = (r: string) => setForm(f => ({ ...f, roles: f.roles.includes(r) ? f.roles.filter(x => x !== r) : [...f.roles, r] }))

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.first.trim() || !form.last.trim() || !form.title.trim()) { setErr(ERRORS.missing); return }
    setBusy(true); setErr('')
    const r = await fetch('/api/inside/people', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) }).catch(() => null)
    const d = r ? await r.json().catch(() => ({})) : {}
    setBusy(false)
    if (!r || !r.ok) { setErr(ERRORS[d.error] || ERRORS.storage); return }
    setMade({ person: d.person, password: d.password, emailed: !!d.emailed, existing: !!d.existing }); setForm(blank); setTouched(false); setCopied(false)
    load(true)
  }

  const message = (m: { person: Person; password: string | null }) => [
    `Bonjour ${m.person.first},`, '',
    'Votre accès à Inside est prêt.', '',
    'Adresse : https://inside.maisonsanguine.com',
    `Identifiant : ${m.person.email}`,
    ...(m.password ? [`Mot de passe provisoire : ${m.password}`, '', 'À votre première connexion, vous choisirez votre mot de passe personnel.'] : ['', 'Connectez-vous avec votre mot de passe habituel.']),
    '', 'Cordialement,',
  ].join('\n')

  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 2400) } catch { setCopied(false) }
  }

  const save = async () => {
    if (!edit) return
    if (!edit.title.trim()) { setErr(ERRORS.missing); return }
    setBusy(true); setErr('')
    const r = await fetch('/api/inside/people', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(edit) }).catch(() => null)
    setBusy(false)
    if (!r || !r.ok) { setErr(ERRORS.storage); return }
    setEdit(null); load(true)
  }

  return (
    <div className="ms-in__win ms-in__win--page">
      <section className="ms-in__page" aria-label="Collaborateurs" data-lenis-prevent>
        <div className="ms-gr__head">
          <div className="ms-in__phd">
            <span className="ms-in__rico"><Icon name="people" /></span>
            <h2 className="ms-in__ptitle">Collaborateurs</h2>
          </div>
          {manage && <button type="button" className="ms-gr__btn" onClick={() => { setAdding(a => !a); setMade(null); setErr('') }}>{adding ? 'Fermer' : 'Ajouter un collaborateur'}</button>}
        </div>

        {ready && !manage && (
          <div className="ms-gr__deny">
            <span className="ms-in__label">Accès réservé</span>
            <p>La création des accès est réservée au service informatique et à la Direction. Pour qu&apos;un collaborateur obtienne son accès à Inside, transmettez la demande au service informatique.</p>
          </div>
        )}

        {manage && adding && (
          <div className="ms-dir__add">
            {made ? (
              <div className="ms-dir__done">
                <b>{fullName(made.person)}</b>
                <span>{made.person.title} · {made.person.entity}</span>
                <span>{made.person.email}</span>
                {made.emailed
                  ? <p>La fiche est créée. Un e-mail avec l&apos;adresse et le mot de passe provisoire a été envoyé à {made.person.email}.</p>
                  : made.password
                    ? <p>La fiche est créée, mais l&apos;e-mail n&apos;a pas pu partir. Transmettez ce message au collaborateur : il contient son mot de passe provisoire, affiché une seule fois.</p>
                    : <p>La fiche est créée. Le collaborateur se connecte à Inside avec son compte Microsoft Maison Sanguine, sans mot de passe à transmettre.</p>}
                {made.password && <pre className="ms-dir__msg">{message(made)}</pre>}
                <div className="ms-dir__acts">
                  {made.password && <button type="button" className="ms-gr__btn" onClick={() => copy(message(made))}>{copied ? 'Message copié' : 'Copier le message'}</button>}
                  <button type="button" className="ms-gr__btn ms-gr__btn--line" onClick={() => setMade(null)}>Ajouter un autre collaborateur</button>
                </div>
              </div>
            ) : (
              <form onSubmit={create} className="ms-dir__form" noValidate>
                <label><span>Prénom</span><input value={form.first} onChange={e => set('first', e.target.value)} autoComplete="off" required /></label>
                <label><span>Nom</span><input value={form.last} onChange={e => set('last', e.target.value)} autoComplete="off" required /></label>
                <label><span>Poste</span><input value={form.title} onChange={e => set('title', e.target.value)} placeholder="Ex. Responsable Guest Relations" autoComplete="off" required /></label>
                <label><span>Entité</span><input value={form.entity} onChange={e => set('entity', e.target.value)} list="ms-dir-ent" autoComplete="off" /><datalist id="ms-dir-ent">{ENTITIES.map(x => <option key={x} value={x} />)}</datalist></label>
                <label className="is-wide"><span>Adresse professionnelle</span><input value={form.email} onChange={e => { setTouched(true); set('email', e.target.value) }} placeholder="prenom.nom@maisonsanguine.com" autoComplete="off" /></label>
                <div className="is-wide ms-dir__roles">
                  <span>Accès aux espaces</span>
                  <div>{Object.entries(ROLES).map(([k, l]) => <button key={k} type="button" className={form.roles.includes(k) ? 'is-on' : ''} onClick={() => toggle(k)}>{l}</button>)}</div>
                </div>
                {err && <p className="ms-in__err is-wide" role="alert">{err}</p>}
                <div className="is-wide ms-dir__acts"><button type="submit" className="ms-gr__btn" disabled={busy}>{busy ? 'Création' : 'Créer la fiche'}</button></div>
              </form>
            )}
          </div>
        )}

        {manage && <label className="ms-dir__find">
          <Icon name="search" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher un nom, un poste, une entité" aria-label="Rechercher un collaborateur" />
        </label>}

        {!ready && <p className="ms-in__none">Chargement.</p>}
        {manage && ready && !list.length && <p className="ms-in__none">{people.length ? 'Aucun résultat.' : "Aucune fiche pour le moment."}</p>}

        <div className="ms-dir__grid">
          {(manage ? list : []).map(p => {
            const editing = edit?.email === p.email
            return (
              <article key={p.email} className="ms-dir__card" id={'p-' + p.email}>
                <span className="ms-in__av">{initials(fullName(p) || p.email)}</span>
                <div className="ms-dir__who">
                  <b>{fullName(p) || p.email}</b>
                  {editing ? (
                    <div className="ms-dir__edit">
                      <input value={edit.title} onChange={e => setEdit({ ...edit, title: e.target.value })} aria-label="Poste" />
                      <input value={edit.entity} onChange={e => setEdit({ ...edit, entity: e.target.value })} list="ms-dir-ent" aria-label="Entité" />
                      <div className="ms-dir__acts">
                        <button type="button" className="ms-gr__btn" onClick={save} disabled={busy}>Enregistrer</button>
                        <button type="button" className="ms-gr__btn ms-gr__btn--line" onClick={() => { setEdit(null); setErr('') }}>Annuler</button>
                      </div>
                      {err && <p className="ms-in__err" role="alert">{err}</p>}
                    </div>
                  ) : <>
                    <span>{p.title || 'Poste non renseigné'} · {p.entity}</span>
                    <a href={'mailto:' + p.email}>{p.email}</a>
                    {manage && <button type="button" className="ms-dir__link" onClick={() => { setErr(''); setEdit({ email: p.email, title: p.title, entity: p.entity }) }}>Modifier</button>}
                  </>}
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}
