import type { SupabaseClient } from '@supabase/supabase-js'
import { createServiceClient } from '@/lib/supabase-server'
import { emails, sendEmail } from '@/lib/email'

export const PAY_HOURS = 72

export const payDeadline = () => new Date(Date.now() + PAY_HOURS * 3600 * 1000).toISOString()

export async function expireOverdue(admin: SupabaseClient = createServiceClient()) {
  const { data: due } = await admin.from('admissions').select('*')
    .eq('status', 'accepted').not('pay_by', 'is', null).lt('pay_by', new Date().toISOString()).limit(100)
  let count = 0
  for (const a of due || []) {
    if (a.id_status === 'processing') continue
    const { data: rows } = await admin.from('admissions')
      .update({ status: 'expired', expired_at: new Date().toISOString() })
      .eq('id', a.id).eq('status', 'accepted').select('id')
    if (!rows?.length) continue
    count++
    await admin.from('reservations').delete().eq('admission_id', a.id).neq('status', 'confirmed')
    const { data: ed } = await admin.from('editions').select('name').eq('slug', a.edition_slug).maybeSingle()
    await sendEmail(a.email, `Your invitation to ${ed?.name || 'the night'}`, emails.expired(ed?.name || 'the night', a.first_name || ''))
  }
  return count
}

export async function markPaid(admissionId: string) {
  const admin = createServiceClient()
  const { data: rows } = await admin.from('admissions')
    .update({ status: 'paid', paid_at: new Date().toISOString() })
    .eq('id', admissionId).in('status', ['accepted', 'expired']).select('*')
  const a = rows?.[0]
  if (!a) return false

  const { data: ed } = await admin.from('editions').select('name, edition_date').eq('slug', a.edition_slug).single()
  const { data: res } = await admin.from('reservations').update({ status: 'confirmed' }).eq('admission_id', admissionId).select('id')
  if (!res?.length) {
    await admin.from('reservations').insert({
      user_id: a.user_id, experience_name: ed?.name || a.edition_slug, experience_date: ed?.edition_date || null,
      guests: a.places, status: 'confirmed', admission_id: a.id,
    })
  }
  await sendEmail(a.email, 'Your night is confirmed', emails.confirmed(ed?.name || 'your night', a.first_name || ''))
  return true
}
