import { createUserClient, createServiceClient, isAdmin } from '@/lib/supabase-server'

export type InsideUser = { email: string; first: string; name: string; roles: string[]; photo: string | null }

export async function insideUser(): Promise<InsideUser | { error: string; status: number }> {
  const supabase = await createUserClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) return { error: 'auth', status: 401 }

  const email = user.email.toLowerCase()
  const admin = isAdmin(email)
  const pro = email.endsWith('@maisonsanguine.com')

  const service = createServiceClient()
  const [{ data: staff }, { data: profile }, { data: social }] = await Promise.all([
    service.from('inside_staff').select('first_name, last_name, roles, active').eq('email', email).maybeSingle(),
    service.from('profiles').select('first_name, last_name').eq('id', user.id).maybeSingle(),
    service.from('social_profiles').select('avatar_url').eq('user_id', user.id).maybeSingle(),
  ])

  if (!(admin || (pro && (!staff || staff.active !== false)))) return { error: 'forbidden', status: 403 }

  const local = email.split('@')[0].split(/[._-]/)[0]
  const first = staff?.first_name || profile?.first_name || (local ? local[0].toUpperCase() + local.slice(1) : '')
  const last = staff?.last_name || profile?.last_name || ''
  const roles: string[] = admin ? ['direction'] : Array.isArray(staff?.roles) ? staff.roles : []
  return { email, first, name: [first, last].filter(Boolean).join(' '), roles, photo: (social?.avatar_url as string) || null }
}
