'use client'

import { useState } from 'react'

import type { Media as MediaDoc } from '../../payload-types.ts'
import { Img } from './Media.tsx'

/** YouTube id from the usual link shapes (watch, youtu.be, shorts, embed). */
export function youtubeId(url: string) {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/)
  return m?.[1] ?? null
}

/**
 * Video with a poster and a play button. Nothing from the video is downloaded until the visitor
 * presses play: then a YouTube player (privacy-enhanced domain) or the MP4 file starts.
 */
export function VideoFeature({ url, poster, title, duration, playLabel }: {
  url: string; poster?: Pick<MediaDoc, 'url' | 'alt' | 'width' | 'height' | 'focalX' | 'focalY' | 'sizes'> | null
  title: string; duration?: string | null; playLabel: string
}) {
  const [playing, setPlaying] = useState(false)
  const yt = youtubeId(url)
  const ytPoster = yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : null

  if (playing) {
    return (
      <div className="video-frame is-playing">
        {yt ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          // eslint-disable-next-line jsx-a11y/media-has-caption
          <video src={url} controls autoPlay playsInline preload="auto" poster={poster?.url ?? undefined} />
        )}
      </div>
    )
  }
  return (
    <button type="button" className="video-frame video-poster" onClick={() => setPlaying(true)} aria-label={`${playLabel}: ${title}`}>
      {poster?.url ? (
        <Img media={poster} sizes="(max-width: 900px) 100vw, 720px" />
      ) : ytPoster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={ytPoster} alt="" loading="lazy" decoding="async" />
      ) : (
        <span className="video-blank" aria-hidden="true" />
      )}
      <span className="video-shade" aria-hidden="true" />
      <span className="video-play" aria-hidden="true">
        <svg width="34" height="34" viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
      </span>
      {duration && <span className="video-duration" dir="ltr">{duration}</span>}
    </button>
  )
}
