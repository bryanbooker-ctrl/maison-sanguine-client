import type { Metadata } from 'next'
import Collaborateurs from './Collaborateurs'

export const metadata: Metadata = {
  title: 'Collaborateurs | Inside',
  robots: { index: false, follow: false },
}

export default function CollaborateursPage() {
  return <Collaborateurs />
}
