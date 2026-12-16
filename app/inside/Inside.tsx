'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { InsideApp } from './data'
import { Icon, insideHref, mineOf, useInside } from './Shell'

function Glyph({ app }: { app: InsideApp }) {
  const [img, setImg] = useState(true)
  // eslint-disable-next-line @next/next/no-img-element
  return img ? <img src={`/inside/apps/${app.id}.svg`} alt="" draggable={false} onError={() => setImg(false)} /> : <Icon name={app.icon} />
}

function Item({ app, i }: { app: InsideApp; i: number }) {
  const style = { animationDelay: `${Math.min(i, 18) * 45}ms` }
  const inner = (
    <>
      <span className="ms-in__ibox"><Glyph app={app} /></span>
      <b>{app.name}</b>
      {!app.href && <small>Bientôt</small>}
    </>
  )
  return app.href
    ? <Link className="ms-in__ico" href={insideHref(app.href)} style={style}>{inner}</Link>
    : <div className="ms-in__ico is-soon" aria-disabled="true" style={style}>{inner}</div>
}

export default function Inside() {
  const { me } = useInside({ view: 'home' })
  const apps = mineOf(me)

  return (
    <div className="ms-in__win ms-in__win--page" id="in-home">
      <section className="ms-in__page" aria-label="Applications" data-lenis-prevent>
        <div className="ms-in__phd">
          <h2 className="ms-in__ptitle">Applications</h2>
          <span className="ms-in__count">{apps.length}</span>
        </div>
        {apps.length
          ? <div className="ms-in__igrid">{apps.map((a, i) => <Item key={a.id} app={a} i={i} />)}</div>
          : <p className="ms-in__empty">Vos applications apparaîtront ici dès que votre périmètre sera défini.</p>}
      </section>
    </div>
  )
}
