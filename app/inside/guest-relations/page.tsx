import type { Metadata } from 'next'
import GuestRelations from './GuestRelations'

export const metadata: Metadata = {
  title: 'Guest Relations | Inside',
  robots: { index: false, follow: false },
}

export default function GuestRelationsPage() {
  return <GuestRelations />
}
