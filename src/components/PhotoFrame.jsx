import React, { useState } from 'react'

/**
 * A photo in a fixed frame that is never stretched and rarely cropped badly:
 * if the photo's shape is close to the frame it fills it; otherwise the whole
 * photo is shown on a soft, blurred copy of itself.
 */
export default function PhotoFrame({ src, alt = '', ratio = 4 / 3, className = '', eager = false, children }) {
  const [fit, setFit] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const onLoad = (event) => {
    const { naturalWidth: w, naturalHeight: h } = event.currentTarget
    if (w && h) {
      const shape = (w / h) / ratio
      setFit(shape < 0.8 || shape > 1.45) // much taller or much wider than the frame
    }
    setLoaded(true)
  }
  return (
    <div className={`photo-frame ${fit ? 'is-fit' : ''} ${className}`} style={{ '--photo': `url("${src}")` }}>
      <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onLoad={onLoad} className={loaded ? '' : 'is-loading'} />
      {children}
    </div>
  )
}
