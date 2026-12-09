import type { Metadata } from 'next'
import InsideFrame from './Shell'
import { insideIcons } from '@/lib/inside-icons'

export const metadata: Metadata = { icons: insideIcons }

export default function InsideLayout({ children }: { children: React.ReactNode }) {
  return <InsideFrame>{children}</InsideFrame>
}
