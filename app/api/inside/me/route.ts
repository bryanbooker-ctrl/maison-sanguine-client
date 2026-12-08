import { NextResponse } from 'next/server'
import { createUserClient, createServiceClient, isAdmin } from '@/lib/supabase-server'

export async function GET() {
  const supabase = await createUserClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) return NextResponse.json({ error: 'auth' }, { status: 401 })

  const email = user.email.toLowerCase()
  const admin = isAdmin(email)
  const pro = email.endsWith('@maisonsanguine.com')

  const service = createServiceClient()
  const [{ data: staff }, { data: profile }] = await Promise.all([
    service.from('inside_staff').select('first_name, roles, active').eq('email', email).maybeSingle(),
    service.from('profiles').select('first_name').eq('id', user.id).maybeSingle(),
  ])

  const allowed = admin || (pro && (!staff || staff.active !== false))
  if (!allowed) return NextResponse.json({ error: 'forbidden', email }, { status: 403 })

  const local = email.split('@')[0].split(/[._-]/)[0]
  const first = staff?.first_name || profile?.first_name || (local ? local[0].toUpperCase() + local.slice(1) : '')
  const roles: string[] = admin ? ['direction'] : Array.isArray(staff?.roles) ? staff.roles : []

  return NextResponse.json({ first, email, roles })
}
