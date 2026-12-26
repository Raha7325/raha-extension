import { useEffect, useState } from 'react'
import { faviconUrl, letterFor } from './favicon'

export function LinkIcon({ url, title }: { url: string; title: string }) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [url])

  const src = faviconUrl(url)
  if (src && !failed) {
    return (
      <img
        className="link-favicon"
        src={src}
        alt=""
        width={24}
        height={24}
        loading="lazy"
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => setFailed(true)}
      />
    )
  }
  return (
    <span className="link-letter" aria-hidden="true">
      {letterFor(title, url)}
    </span>
  )
}
