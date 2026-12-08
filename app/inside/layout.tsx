import InsideFrame from './Shell'

export default function InsideLayout({ children }: { children: React.ReactNode }) {
  return <InsideFrame>{children}</InsideFrame>
}
