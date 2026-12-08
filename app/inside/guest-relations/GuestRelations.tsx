'use client'

import { useEffect, useState } from 'react'
import { Icon, useInside, type Hit } from '../Shell'

type Admission = {
  id: string; created_at: string; edition_slug: string; email: string; first_name: string | null; last_name: string | null
  phone: string | null; city: string | null; country: string | null; instagram: string | null; places: number
  companion_name: string | null; nationality?: string | null; activity: string | null; website: string | null; birth_year: number | null
  partner_consent: boolean | null; id_status: string | null; id_note: string | null; status: 'pending' | 'accepted' | 'declined' | 'paid' | 'expired'; invitation_code: string | null
  user_id: string; pay_by?: string | null; ip_hash?: string | null
}
type Edition = { slug: string; name: string; edition_date: string | null; price_cents: number | null; currency: string | null; is_open: boolean }
type Filter = 'pending' | 'accepted' | 'paid' | 'declined' | 'expired' | 'all'

const LABEL: Record<Admission['status'], string> = { pending: 'En attente', accepted: 'Paiement en attente', paid: 'Confirmée', declined: 'Refusée', expired: 'Expirée' }
const FILTERS: [Filter, string][] = [['pending', 'En attente'], ['accepted', 'Paiement en attente'], ['paid', 'Confirmées'], ['declined', 'Refusées'], ['expired', 'Expirées'], ['all', 'Toutes']]
const ID_LABEL: Record<string, string> = { none: 'Non commencée', processing: 'En cours de vérification', verified: 'Vérifiée', failed: 'Non vérifiée' }

const fmt = (d: string) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
const fmtTime = (d: string) => new Date(d).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`

function history(r: Admission, rows: Admission[]) {
  const same = (x: Admission) => x.id !== r.id && (x.user_id === r.user_id || x.email.toLowerCase() === r.email.toLowerCase())
  const past = rows.filter(same)
  const notes: string[] = []
  const unpaid = past.filter(x => x.status === 'expired').length
  const declined = past.filter(x => x.status === 'declined').length
  if (unpaid) notes.push(`${plural(unpaid, 'invitation jamais réglée', 'invitations jamais réglées')}`)
  if (declined) notes.push(`${plural(declined, 'demande déjà refusée', 'demandes déjà refusées')}`)
  if (past.length >= 3) notes.push(`${past.length} autres demandes`)
  if (r.ip_hash) {
    const others = new Set(rows.filter(x => x.ip_hash === r.ip_hash && x.email.toLowerCase() !== r.email.toLowerCase()).map(x => x.email.toLowerCase()))
    if (others.size) notes.push(`Même appareil que ${others.size > 1 ? others.size + ' autres adresses' : 'une autre adresse'}`)
  }
  return notes
}

export default function GuestRelations() {
  const [state, setState] = useState<'loading' | 'forbidden' | 'ok'>('loading')
  const [rows, setRows] = useState<Admission[]>([])
  const [eds, setEds] = useState<Record<string, Edition>>({})
  const [filter, setFilter] = useState<Filter>('pending')
  const [edition, setEdition] = useState('')
  const [confirm, setConfirm] = useState<{ id: string; action: 'accept' | 'decline' } | null>(null)
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState('')
  const [view, setView] = useState<'overview' | 'requests'>('overview')

  const load = async () => {
    const res = await fetch('/api/admin/admissions', { cache: 'no-store' }).catch(() => null)
    if (!res || !res.ok) { setState('forbidden'); return }
    const data = await res.json()
    setRows(data.admissions)
    setEds(Object.fromEntries((data.editions as Edition[]).map(e => [e.slug, e])))
    setState('ok')
  }
  useEffect(() => { Promise.resolve().then(load) }, [])

  useEffect(() => {
    const sync = () => setView(window.location.hash === '#demandes' ? 'requests' : 'overview')
    const raf = window.requestAnimationFrame(sync)
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => { window.cancelAnimationFrame(raf); window.removeEventListener('popstate', sync); window.removeEventListener('hashchange', sync) }
  }, [])

  const show = (v: 'overview' | 'requests', f?: Filter, ed?: string) => {
    window.history.pushState(null, '', v === 'requests' ? '#demandes' : window.location.pathname)
    setView(v)
    if (f) setFilter(f)
    if (ed !== undefined) setEdition(ed)
    setConfirm(null)
  }

  const act = async (id: string, action: 'accept' | 'decline') => {
    setBusy(id); setMsg('')
    const res = await fetch(`/api/admin/admissions/${id}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }),
    }).catch(() => null)
    const data = res ? await res.json().catch(() => ({})) : {}
    setBusy(''); setConfirm(null)
    if (!res || !res.ok) { setMsg("Cette demande n'a pas pu être mise à jour. Merci d'actualiser la page et de réessayer."); return }
    setMsg(action === 'accept' ? `Demande acceptée. Le code d'invitation ${data.code} a été envoyé par e-mail.` : "Demande refusée. L'invité a été informé par e-mail.")
    load()
  }

  const scope = (r: Admission) => !edition || r.edition_slug === edition
  const count = (f: Filter) => rows.filter(r => (f === 'all' || r.status === f) && scope(r)).length
  const list = rows.filter(r => (filter === 'all' || r.status === filter) && scope(r))

  const by = (st: Admission['status']) => rows.filter(r => r.status === st)
  const pending = by('pending'), awaiting = by('accepted'), paid = by('paid')
  const today = new Date().toISOString().slice(0, 10)
  const next = Object.values(eds).filter(e => e.edition_date && e.edition_date >= today).sort((a, b) => (a.edition_date || '').localeCompare(b.edition_date || ''))[0]
  const flagged = [...pending, ...awaiting].filter(r => history(r, rows).length)
  const stats: [string, number, Filter][] = [['En attente', pending.length, 'pending'], ['À régler', awaiting.length, 'accepted'], ['Confirmés', paid.length, 'paid'], ['Alertes', flagged.length, flagged.some(r => r.status === 'pending') ? 'pending' : 'accepted']]
  const MODULES: { key: string; icon: string; name: string; text: string }[] = [
    { key: 'special', icon: 'sparkle', name: 'Demandes spéciales', text: 'Tables, célébrations, attentions particulières et demandes des invités.' },
    { key: 'live', icon: 'moon', name: 'Pendant la nuit', text: 'Arrivées, placement et suivi de chaque invité en temps réel.' },
    { key: 'orders', icon: 'glass', name: 'Commandes', text: 'Commandes des invités et suivi du service pendant la nuit.' },
    { key: 'guests', icon: 'people', name: 'Invités', text: 'Fiches invités, préférences et historique avec la Maison.' },
    { key: 'nights', icon: 'calendar', name: 'Nuits', text: 'Programmation, capacités et listes de chaque nuit.' },
  ]

  const hits = (n: string): Hit[] => rows.filter(r => [r.first_name, r.last_name, r.email].join(' ').toLowerCase().includes(n)).slice(0, 5)
    .map(r => ({ key: 'g' + r.id, label: [r.first_name, r.last_name].filter(Boolean).join(' ') || r.email, sub: 'Guest Relations · ' + LABEL[r.status], run: () => { show('requests', 'all', ''); window.setTimeout(() => document.getElementById('gr-' + r.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 160) } }))

  const { open } = useInside({
    view: 'tool',
    hits,
    rail: [
      { id: 'inside', icon: 'home', label: 'Retour à Inside', on: false, run: () => open('/') },
      { id: 'overview', icon: 'grid', label: "Vue d'ensemble", on: view === 'overview', run: () => show('overview') },
      { id: 'requests', icon: 'inbox', label: 'Invitations', on: view === 'requests', run: () => show('requests') },
    ],
  })

  return view === 'overview' ? (
        <div key="overview" className="ms-in__win ms-gr__board" aria-label="Guest Relations">
          {state === 'forbidden' ? (
            <div className="ms-gr__deny ms-gr__deny--board">
              <span className="ms-in__label">Accès réservé</span>
              <p>Guest Relations est réservé à la Direction et à l&apos;équipe Guest Relations. Si vous pensez devoir y accéder, contactez la Direction.</p>
            </div>
          ) : <>
            <div className="ms-gr__tile ms-gr__mod is-main" role="button" tabIndex={0} onClick={() => show('requests', 'pending', '')} onKeyDown={e => { if (e.key === 'Enter') show('requests', 'pending', '') }}>
              <span className="ms-in__rico"><Icon name="inbox" /></span>
              <span className="ms-gr__tgo"><Icon name="arrow" /></span>
              <div className="ms-gr__mcopy">
                <h3 className="ms-gr__mname">Invitations</h3>
                <p className="ms-gr__mtext">{state !== 'ok' ? 'Chargement' : next ? `Prochaine nuit : ${next.name}, ${fmt(next.edition_date as string)}` : "Demandes d'accès, paiements et confirmations."}</p>
                <div className="ms-gr__stats">
                  {stats.map(([l, v, f]) => (
                    <button key={l} type="button" className={l === 'Alertes' && v ? 'is-alert' : ''} onClick={e => { e.stopPropagation(); show('requests', f, '') }} disabled={state !== 'ok'}>
                      <b>{state === 'ok' ? v : '–'}</b><span>{l}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {MODULES.map((m, i) => (
              <div key={m.key} className="ms-gr__tile ms-gr__mod is-soon" style={{ animationDelay: `${.06 * (i + 1)}s` }} aria-disabled="true">
                <span className="ms-in__rico"><Icon name={m.icon} /></span>
                <span className="ms-gr__soon">Bientôt</span>
                <div className="ms-gr__mcopy">
                  <h3 className="ms-gr__mname">{m.name}</h3>
                  <p className="ms-gr__mtext">{m.text}</p>
                </div>
              </div>
            ))}
          </>}
        </div>
      ) : (
        <div key="requests" className="ms-in__win ms-in__win--page">
          <section className="ms-in__page" aria-label="Guest Relations" data-lenis-prevent>
            <div className="ms-gr__head">
              <div className="ms-in__phd">
                <span className="ms-in__rico"><Icon name="inbox" /></span>
                <h2 className="ms-in__ptitle">Invitations</h2>
              </div>
              {state === 'ok' && (
                <label className="ms-gr__sel">
                  <select value={edition} onChange={e => setEdition(e.target.value)} aria-label="Nuit">
                    <option value="">Toutes les nuits</option>
                    {Object.values(eds).map(e => <option key={e.slug} value={e.slug}>{e.name}</option>)}
                  </select>
                  <Icon name="chevron" />
                </label>
              )}
            </div>

            {state === 'loading' && <p className="ms-in__none">Chargement des demandes.</p>}

            {state === 'forbidden' && (
              <div className="ms-gr__deny">
                <span className="ms-in__label">Accès réservé</span>
                <p>Guest Relations est réservé à la Direction et à l&apos;équipe Guest Relations. Si vous pensez devoir y accéder, contactez la Direction.</p>
              </div>
            )}

            {state === 'ok' && <>
              <nav className="ms-gr__tabs" role="tablist" aria-label="Statut">
                {FILTERS.map(([f, l]) => (
                  <button key={f} type="button" role="tab" aria-selected={filter === f} className={filter === f ? 'is-on' : ''} onClick={() => { setFilter(f); setConfirm(null) }}>
                    {l}<span>{count(f)}</span>
                  </button>
                ))}
              </nav>

              {msg && <p className="ms-gr__msg" role="status">{msg}</p>}

              <div className="ms-gr__list">
                {list.length === 0 && <p className="ms-in__none">Aucune demande ici.</p>}
                {list.map(r => {
                  const ed = eds[r.edition_slug]
                  const asking = confirm?.id === r.id ? confirm : null
                  const flags = history(r, rows)
                  return (
                    <article key={r.id} id={'gr-' + r.id} className="ms-gr__card">
                      <div className="ms-gr__who">
                        <span className="ms-gr__kick">{ed?.name || r.edition_slug} · {fmt(r.created_at)}</span>
                        <h3 className="ms-gr__name">{r.first_name} {r.last_name}</h3>
                        <span className={'ms-gr__status is-' + r.status}>{LABEL[r.status]}</span>
                      </div>
                      <dl className="ms-gr__info">
                        <div><dt>E-mail</dt><dd><a href={`mailto:${r.email}`}>{r.email}</a></dd></div>
                        <div><dt>Téléphone</dt><dd>{r.phone || '-'}</dd></div>
                        <div><dt>Ville</dt><dd>{[r.city, r.country].filter(Boolean).join(', ') || '-'}</dd></div>
                        <div><dt>Nationalité</dt><dd>{r.nationality || '-'}</dd></div>
                        <div><dt>Activité</dt><dd>{r.activity || '-'}</dd></div>
                        <div><dt>Instagram</dt><dd>{r.instagram ? <a href={`https://instagram.com/${r.instagram}`} target="_blank" rel="noreferrer">@{r.instagram}</a> : '-'}</dd></div>
                        <div><dt>Site web</dt><dd>{r.website ? <a href={r.website} target="_blank" rel="noreferrer">{r.website.replace(/^https?:\/\/(www\.)?/, '')}</a> : '-'}</dd></div>
                        <div><dt>Places</dt><dd>{r.places}{r.companion_name ? ` · avec ${r.companion_name}` : ''}</dd></div>
                        <div><dt>Année de naissance</dt><dd>{r.birth_year || '-'}</dd></div>
                        <div><dt>Contenus partenaires</dt><dd>{r.partner_consent ? 'Acceptés' : 'Refusés'}</dd></div>
                        {r.status !== 'pending' && r.status !== 'declined' && (
                          <div><dt>Identité</dt><dd>{ID_LABEL[r.id_status || 'none'] || 'Non commencée'}{r.id_note ? ` · ${r.id_note}` : ''}</dd></div>
                        )}
                        {r.status === 'accepted' && r.pay_by && <div><dt>À régler avant</dt><dd>{fmtTime(r.pay_by)}</dd></div>}
                        {r.invitation_code && <div><dt>Code</dt><dd className="ms-gr__code">{r.invitation_code}</dd></div>}
                      </dl>
                      {flags.length > 0 && <p className="ms-gr__flag">{flags.join(' · ')}</p>}
                      {r.status === 'pending' && (
                        <div className="ms-gr__act">
                          {asking ? (
                            <>
                              <span className="ms-gr__ask">{asking.action === 'accept' ? "Accepter et envoyer l'invitation ?" : "Refuser et informer l'invité ?"}</span>
                              <button type="button" className="ms-gr__btn ms-gr__btn--line" onClick={() => setConfirm(null)}>Annuler</button>
                              <button type="button" className="ms-gr__btn" disabled={busy === r.id} onClick={() => act(r.id, asking.action)}>{busy === r.id ? 'Envoi' : 'Confirmer'}</button>
                            </>
                          ) : (
                            <>
                              <button type="button" className="ms-gr__btn ms-gr__btn--line" onClick={() => setConfirm({ id: r.id, action: 'decline' })}>Refuser</button>
                              <button type="button" className="ms-gr__btn" onClick={() => setConfirm({ id: r.id, action: 'accept' })}>Accepter</button>
                            </>
                          )}
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            </>}
          </section>
        </div>
      )
}
