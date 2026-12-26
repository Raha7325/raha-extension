import { useId } from 'react'

export function DogArt({ className = '' }: { className?: string }) {
  const rawId = useId()
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '')
  const bodyId = `dog-body-${uid}`
  const earId = `dog-ear-${uid}`
  const collarId = `dog-collar-${uid}`

  return (
    <svg
      className={`pet-art dog-art ${className}`.trim()}
      viewBox="0 0 180 180"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={bodyId} cx="38%" cy="28%" r="85%">
          <stop offset="0" stopColor="#FFE7C4" />
          <stop offset="0.55" stopColor="#F0BF82" />
          <stop offset="1" stopColor="#D49458" />
        </radialGradient>
        <linearGradient id={earId} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#E3A66A" />
          <stop offset="1" stopColor="#C9864B" />
        </linearGradient>
        <linearGradient id={collarId} x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--accent-strong)" />
        </linearGradient>
      </defs>
      <ellipse cx="90" cy="160" rx="46" ry="8" fill="rgba(0,0,0,.26)" />
      <path
        d="M120 132 C 148 126 162 102 150 84 C 143 74 130 78 134 90 C 138 102 128 114 114 118 Z"
        fill={`url(#${bodyId})`}
      />
      <path
        d="M52 140 C 48 108 62 92 90 92 C 118 92 132 108 128 140 C 126 152 112 157 90 157 C 68 157 54 152 52 140 Z"
        fill={`url(#${bodyId})`}
      />
      <ellipse cx="90" cy="132" rx="25" ry="21" fill="#FFF1DC" opacity="0.85" />
      <ellipse cx="70" cy="153" rx="14" ry="7.5" fill="#F6D2A6" />
      <ellipse cx="110" cy="153" rx="14" ry="7.5" fill="#F6D2A6" />
      <ellipse cx="90" cy="64" rx="42" ry="36" fill={`url(#${bodyId})`} />
      <ellipse cx="113" cy="52" rx="10" ry="8" fill="#D59A5F" opacity="0.35" />
      <path
        d="M56 40 C 36 30 22 48 28 76 C 32 96 52 102 62 86 C 67 76 65 54 56 40 Z"
        fill={`url(#${earId})`}
      />
      <path
        d="M124 40 C 144 30 158 48 152 76 C 148 96 128 102 118 86 C 113 76 115 54 124 40 Z"
        fill={`url(#${earId})`}
      />
      <path d="M50 48 C 38 42 31 54 34 72 C 36 84 46 88 53 79 Z" fill="#F3B6A5" opacity="0.7" />
      <path
        d="M130 48 C 142 42 149 54 146 72 C 144 84 134 88 127 79 Z"
        fill="#F3B6A5"
        opacity="0.7"
      />
      <ellipse cx="90" cy="84" rx="22" ry="15" fill="#FFF1DC" opacity="0.92" />
      <ellipse cx="73" cy="64" rx="5.6" ry="6.8" fill="#33241D" />
      <ellipse cx="107" cy="64" rx="5.6" ry="6.8" fill="#33241D" />
      <circle cx="74.8" cy="61.6" r="1.9" fill="#ffffff" />
      <circle cx="108.8" cy="61.6" r="1.9" fill="#ffffff" />
      <ellipse cx="90" cy="79" rx="7.2" ry="5.2" fill="#3A2A22" />
      <ellipse cx="88" cy="77.5" rx="2.2" ry="1.2" fill="#ffffff" opacity="0.5" />
      <path
        d="M90 84 C 90 89 84 91 80 87.5 M90 84 C 90 89 96 91 100 87.5"
        fill="none"
        stroke="#5A3B2A"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M85 88 C 85 95 95 95 95 88 Z" fill="#F08F86" opacity="0.8" />
      <ellipse cx="63" cy="79" rx="6" ry="3.6" fill="#F29B8B" opacity="0.38" />
      <ellipse cx="117" cy="79" rx="6" ry="3.6" fill="#F29B8B" opacity="0.38" />
      <path
        d="M64 102 C 78 112 102 112 116 102"
        fill="none"
        stroke={`url(#${collarId})`}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <circle cx="90" cy="113" r="6.2" fill="#FFD37E" stroke="#C98632" strokeWidth="1.5" />
    </svg>
  )
}
