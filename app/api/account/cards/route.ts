import { NextResponse } from 'next/server'
import { createUserClient, siteUrl } from '@/lib/supabase-server'
import { createSetupCheckout, detachPaymentMethod, findCustomer, getOrCreateCustomer, getPaymentMethodCustomer, listCards } from '@/lib/stripe'

async function currentUser() {
  const supabase = await createUserClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user && user.email ? { id: user.id, email: user.email } : null
}

const unauthorized = () => NextResponse.json({ error: 'Please log in again.' }, { status: 401 })
const failed = (message: string) => NextResponse.json({ error: message }, { status: 502 })

export async function GET() {
  const user = await currentUser()
  if (!user) return unauthorized()
  try {
    const customer = await findCustomer(user.id, user.email)
    return NextResponse.json({ cards: customer ? await listCards(customer.id) : [] })
  } catch {
    return failed('Your payment methods could not be loaded.')
  }
}

export async function POST() {
  const user = await currentUser()
  if (!user) return unauthorized()
  try {
    const customer = await getOrCreateCustomer(user.id, user.email)
    const base = siteUrl()
    const session = await createSetupCheckout({
      customer,
      successUrl: `${base}/dashboard?tab=account&card=added`,
      cancelUrl: `${base}/dashboard?tab=account`,
    })
    return NextResponse.json({ url: session.url })
  } catch {
    return failed('The secure page could not be opened. Please try again.')
  }
}

export async function DELETE(request: Request) {
  const user = await currentUser()
  if (!user) return unauthorized()
  const { id } = await request.json().catch(() => ({ id: '' })) as { id?: string }
  if (!id || typeof id !== 'string') return NextResponse.json({ error: 'Missing card.' }, { status: 400 })
  try {
    const customer = await findCustomer(user.id, user.email)
    const owner = await getPaymentMethodCustomer(id)
    if (!customer || owner !== customer.id) return NextResponse.json({ error: 'Card not found.' }, { status: 404 })
    await detachPaymentMethod(id)
    return NextResponse.json({ ok: true })
  } catch {
    return failed('The card could not be removed. Please try again.')
  }
}
