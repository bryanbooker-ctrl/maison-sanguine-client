import type { Metadata } from 'next'
import InsideLogin from './InsideLogin'
import { insideIcons } from '@/lib/inside-icons'

export const metadata: Metadata = {
  title: 'Connexion | Inside',
  robots: { index: false, follow: false },
  icons: insideIcons,
}

export default function InsideLoginPage() {
  return <InsideLogin />
}
