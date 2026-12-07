'use client'

import { useState } from 'react'
import './authsplit.css'

export default function AuthSplit({ image, aside, children }: { image: string; aside?: React.ReactNode; children: React.ReactNode }) {
  const [ok, setOk] = useState(true)
  return (
    <div className="ms-auth">
      <div className="ms-auth__media">
        {ok && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" draggable={false} onError={() => setOk(false)} />
        )}
      </div>
      <div className="ms-auth__veil" aria-hidden="true" />
      <div className={'ms-auth__win' + (aside ? ' has-aside' : '')} aria-hidden={!aside}>
        {ok && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" draggable={false} />
        )}
        <div className="ms-auth__aside" data-lenis-prevent>{aside}</div>
      </div>
      <div className="ms-auth__main" data-lenis-prevent>
        {children}
      </div>
    </div>
  )
}
