import type { Metadata } from 'next'
import { localizeMetadata } from '@/lib/i18n'
import Newsletter from './Newsletter'

const META: Metadata = {
  title: 'Maison Sanguine | Get the Latest News',
  description: 'Be the first to receive the latest news on Maison Sanguine nights and upcoming events.',
}

export const generateMetadata = () => localizeMetadata(META)

export default function NewsletterSubscription() {
  return <Newsletter />
}
