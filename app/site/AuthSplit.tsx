'use client'

import { useState } from 'react'
import Link from 'next/link'
import './authsplit.css'

export default function AuthSplit({ image, children }: { image: string; children: React.ReactNode }) {
  const [ok, setOk] = useState(true)
  return (
    <div className="ms-auth">
      <div className="ms-auth__media">
        {ok && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" draggable={false} onError={() => setOk(false)} />
        )}
      </div>
      <div className="ms-auth__main">
        <Link className="ms-auth__logo" href="/" aria-label="Maison Sanguine">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/ms-27.png" alt="" draggable={false} />
        </Link>
        {children}
      </div>
    </div>
  )
}
