import { useId } from 'react'

const POSITIONS = ['62% 50%', '45% 60%', '78% 45%', '55% 40%']
export function VillaArt({ className = '', tone = 0, priority = false }) {
  return (
    <img
      src="/hero.jpg"
      alt=""
      aria-hidden="true"
      decoding="async"
      loading={priority ? 'eager' : 'lazy'}
      style={{ objectPosition: POSITIONS[Math.abs(tone) % POSITIONS.length] }}
      className={`object-cover ${className}`}
    />
  )
}

const SKY = (id) => (
  <defs>
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#E9B88A" />
      <stop offset="1" stopColor="#8E4B3E" />
    </linearGradient>
  </defs>
)
export function CityArt({ kind = 'skyline', className = '' }) {
  const id = useId().replace(/:/g, '')
  const shapes = {
    dome: (
      <>
        <rect x="40" y="70" width="120" height="50" fill="#2A1E16" />
        <path d="M70 70a30 30 0 0 1 60 0z" fill="#3B3322" />
        <rect x="98" y="30" width="4" height="14" fill="#2A1E16" />
        <path d="M70 70a30 38 0 0 1 60 0" fill="none" stroke="#E8BF8C" strokeWidth="2" />
        <rect x="20" y="40" width="14" height="80" fill="#2A1E16" />
        <rect x="166" y="40" width="14" height="80" fill="#2A1E16" />
        <rect x="88" y="88" width="24" height="32" rx="12" fill="#E8BF8C" />
      </>
    ),
    skyline: (
      <g fill="#2A1E16">
        <rect x="20" y="60" width="26" height="60" />
        <rect x="52" y="30" width="30" height="90" />
        <rect x="88" y="50" width="24" height="70" />
        <rect x="118" y="20" width="32" height="100" />
        <rect x="156" y="62" width="26" height="58" />
        <g fill="#E8BF8C" opacity=".8">
          <rect x="60" y="42" width="5" height="7" />
          <rect x="70" y="58" width="5" height="7" />
          <rect x="128" y="34" width="5" height="7" />
          <rect x="138" y="52" width="5" height="7" />
          <rect x="128" y="72" width="5" height="7" />
        </g>
      </g>
    ),
    tower: (
      <g fill="#2A1E16">
        <rect x="90" y="30" width="20" height="90" />
        <path d="M86 30l14-24 14 24z" />
        <rect x="40" y="80" width="40" height="40" />
        <rect x="120" y="80" width="40" height="40" />
        <rect x="92" y="60" width="16" height="4" fill="#E8BF8C" />
      </g>
    ),
  }
  return (
    <svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      {SKY(id)}
      <rect width="200" height="120" fill={`url(#${id})`} />
      {shapes[kind] || shapes.skyline}
    </svg>
  )
}

export function Logo({ variant = 'full', chip = false, width = 150, className = '' }) {
  const mark = variant === 'mark'
  const img = (
    <img
      src={mark ? '/logo-mark.png' : '/logo-full.png'}
      alt="Real Estate Marketplace"
      width={width}
      style={mark ? { width: Math.round(width * 0.72) } : { width }}
      className="h-auto select-none"
      draggable="false"
    />
  )
  if (!chip) return <span className={`inline-flex items-center ${className}`}>{img}</span>
  return (
    <span
      className={`inline-flex items-center justify-center rounded-xl bg-ink-900 ${mark ? 'h-11 w-11' : 'px-4 py-2.5'} ring-1 ring-gold-400/30 ${className}`}
    >
      {img}
    </span>
  )
}
