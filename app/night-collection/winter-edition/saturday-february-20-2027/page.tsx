import type { Metadata } from 'next'
import { localizeMetadata } from '@/lib/i18n'
import SitePage from '../../../site/SitePage'
import NightAccess from '../../../site/NightAccess'
import { ASPEN_EVENT_HTML } from '../../../site/aspen-event'
import { NIGHT_HERO_APP, NIGHT_HERO_HTML } from '../../../site/night-hero'

const META: Metadata = {
  title: 'Maison Sanguine | The Winter Edition, Aspen',
  description: 'The Winter Edition, Aspen, Season 2027. Saturday, February 20, 2027.',
}

export const generateMetadata = () => localizeMetadata(META)

export default function Page() {
  return (
    <>
      <SitePage h1="The Winter Edition, Aspen" html={NIGHT_HERO_HTML + ASPEN_EVENT_HTML} scripts={[NIGHT_HERO_APP]} />
      <NightAccess night="aspen" />
    </>
  )
}
