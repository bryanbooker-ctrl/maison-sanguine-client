import { getLocale, localizeHref, t } from '@/lib/i18n'
import NightAccessClient from './NightAccessClient'
import { NIGHT_ACCESS, NIGHT_ACCESS_COPY as C, NIGHT_ACCESS_GALLERY, NIGHT_HOSPITALITY_GALLERY, type NightKey } from './night-access'
import './nightaccess.css'

export default async function NightAccess({ night }: { night: NightKey }) {
  const locale = await getLocale()
  const n = NIGHT_ACCESS[night]
  const tr = (s: string) => t(s, locale)
  const rows = [
    {
      title: tr(C.hospitalityTitle),
      text: [tr(C.hospitalityText)],
      gallery: NIGHT_HOSPITALITY_GALLERY,
    },
    {
      title: tr(C.membershipTitle),
      text: [...(n.founder ? [tr(C.founderText)] : []), tr(C.membershipText)],
      gallery: NIGHT_ACCESS_GALLERY,
    },
  ]
  return (
    <NightAccessClient
      title={tr(n.title)}
      edition={tr(n.edition)}
      place={tr(n.place)}
      date={tr(n.date)}
      intro={tr(n.about)}
      rows={rows}
      cover={`/night-covers/${night}.jpg`}
      href={localizeHref(`/request?edition=${n.slug}`, locale)}
      labels={{
        request: tr(C.request),
        access: tr(C.access),
        includes: tr(C.includes),
        close: tr(C.close),
        previous: tr(C.previous),
        next: tr(C.next),
        member: tr(C.member),
        guest: tr(C.guest),
      }}
    />
  )
}
