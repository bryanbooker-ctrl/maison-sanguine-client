import type { Metadata } from 'next'
import Inside from './Inside'

export const metadata: Metadata = {
  title: 'Inside | Maison Sanguine',
  robots: { index: false, follow: false },
}

export default function InsidePage() {
  return <Inside />
}
