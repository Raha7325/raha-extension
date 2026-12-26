import { useId } from 'react'

export function CatArt({ className = '' }: { className?: string }) {
  const rawId = useId()
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '')
  const bodyId = `cat-body-${uid}`
  const collarId = `cat-collar-${uid}`

  return (
    <svg
      className={`pet-art cat-art ${className}`.trim()}
      viewBox="0 0 180 180"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={bodyId} cx="38%" cy="28%" r="85%">
          <stop offset="0" stopColor="#FFE9CC" />
          <stop offset="0.55" stopColor="#F3C793" />
          <stop offset="1" stopColor="#DFA46F" />
        </radialGradient>
        <linearGradient id={collarId} x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--accent-strong)" />
        </linearGradient>
      </defs>
      <ellipse cx="90" cy="160" rx="46" ry="8" fill="rgba(0,0,0,.26)" />
      <path
        d="M124 130 C 154 126 163 96 147 83 C 139 77 130 82 134 91"
        fill="none"
        stroke="#E7B27C"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d="M52 140 C 48 108 62 92 90 92 C 118 92 132 108 128 140 C 126 152 112 157 90 157 C 68 157 54 152 52 140 Z"
        fill={`url(#${bodyId})`}
      />
      <ellipse cx="90" cy="132" rx="24" ry="20" fill="#FFF1DC" opacity="0.8" />
      <ellipse cx="72" cy="153" rx="13" ry="7.5" fill="#F6D2A6" />
      <ellipse cx="108" cy="153" rx="13" ry="7.5" fill="#F6D2A6" />
      <path d="M58 62 L54 24 C 54 18 60 16 64 20 L86 40 Z" fill={`url(#${bodyId})`} />
      <path d="M122 62 L126 24 C 126 18 120 16 116 20 L94 40 Z" fill={`url(#${bodyId})`} />
      <path d="M61 52 L59 31 L77 43 Z" fill="#F4A9A0" />
      <path d="M119 52 L121 31 L103 43 Z" fill="#F4A9A0" />
      <ellipse cx="90" cy="68" rx="44" ry="38" fill={`url(#${bodyId})`} />
      <path
        d="M83 33 C84 39 86.5 43 90 43 C93.5 43 96 39 97 33"
        fill="none"
        stroke="#D99B63"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.65"
      />
      <ellipse cx="72" cy="68" rx="5.6" ry="6.8" fill="#3A2A22" />
      <ellipse cx="108" cy="68" rx="5.6" ry="6.8" fill="#3A2A22" />
      <circle cx="73.8" cy="65.6" r="1.9" fill="#ffffff" />
      <circle cx="109.8" cy="65.6" r="1.9" fill="#ffffff" />
      <path d="M86.5 79 Q90 76.5 93.5 79 Q90 82.5 86.5 79 Z" fill="#E8867B" />
      <path
        d="M90 82 C 89 86 84 87.5 81 85.5 M90 82 C 91 86 96 87.5 99 85.5"
        fill="none"
        stroke="#5A3B2A"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <ellipse cx="64" cy="81" rx="6" ry="3.6" fill="#F29B8B" opacity="0.45" />
      <ellipse cx="116" cy="81" rx="6" ry="3.6" fill="#F29B8B" opacity="0.45" />
      <path
        d="M50 78 L32 74 M50 84 L33 86 M130 78 L148 74 M130 84 L147 86"
        fill="none"
        stroke="#6B4A33"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path
        d="M62 101 C 76 111 104 111 118 101"
        fill="none"
        stroke={`url(#${collarId})`}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <circle cx="90" cy="112" r="6.2" fill="#FFD37E" stroke="#C98632" strokeWidth="1.5" />
    </svg>
  )
}
