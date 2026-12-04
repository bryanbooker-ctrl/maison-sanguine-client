import { getLocale, localizeHref, t } from '@/lib/i18n'
import NightAccessClient from './NightAccessClient'
import { NIGHT_ACCESS, NIGHT_ACCESS_COPY as C, type NightKey } from './night-access'
import './nightaccess.css'

export default async function NightAccess({ night }: { night: NightKey }) {
  const locale = await getLocale()
  const n = NIGHT_ACCESS[night]
  const tr = (s: string) => t(s, locale)
  const rows = [
    ...(n.founder ? [{ title: tr(C.founderTitle), text: tr(C.founderText) }] : []),
    { title: tr(C.communityTitle), text: tr(C.communityText) },
  ]
  return (
    <NightAccessClient
      title={tr(n.title)}
      edition={tr(n.edition)}
      place={tr(n.place)}
      date={tr(n.date)}
      intro={tr(C.intro)}
      rows={rows}
      href={localizeHref(`/request?edition=${n.slug}`, locale)}
      labels={{ request: tr(C.request), includes: tr(C.includes), close: tr(C.close) }}
    />
  )
}
