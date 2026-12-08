import { NextResponse } from 'next/server'
import { insideUser } from '@/lib/inside'

export async function GET(request: Request) {
  const me = await insideUser()
  if ('error' in me) return NextResponse.json({ error: me.error }, { status: me.status })

  const url = new URL(request.url)
  const lat = Number(url.searchParams.get('lat'))
  const lon = Number(url.searchParams.get('lon'))
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return NextResponse.json({ error: 'position' }, { status: 400 })
  }

  try {
    const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`, {
      headers: { 'User-Agent': 'MaisonSanguineInside/1.0 https://maisonsanguine.com' },
      next: { revalidate: 1800 },
    })
    if (!r.ok) return NextResponse.json({ error: 'weather' }, { status: 502 })
    const d = await r.json()
    const now = d?.properties?.timeseries?.[0]?.data
    const temp = now?.instant?.details?.air_temperature
    const symbol = now?.next_1_hours?.summary?.symbol_code || now?.next_6_hours?.summary?.symbol_code || 'cloudy'
    if (typeof temp !== 'number') return NextResponse.json({ error: 'weather' }, { status: 502 })
    return NextResponse.json({ temp, symbol }, { headers: { 'Cache-Control': 'private, max-age=900' } })
  } catch {
    return NextResponse.json({ error: 'weather' }, { status: 502 })
  }
}
