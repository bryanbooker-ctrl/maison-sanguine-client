import type { Metadata } from 'next'
import InsideLogin from './InsideLogin'

export const metadata: Metadata = {
  title: 'Connexion | Inside',
  robots: { index: false, follow: false },
}

export default function InsideLoginPage() {
  return <InsideLogin />
}
