import { useId } from 'react'

export function CockatielArt({ className = '' }: { className?: string }) {
  const rawId = useId()
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '')
  const bodyId = `cockatiel-body-${uid}`
  const headId = `cockatiel-head-${uid}`
  const crestId = `cockatiel-crest-${uid}`
  const cheekId = `cockatiel-cheek-${uid}`
  const wingId = `cockatiel-wing-${uid}`
  const tailId = `cockatiel-tail-${uid}`
  const tailSideId = `cockatiel-tail-side-${uid}`
  const beakId = `cockatiel-beak-${uid}`
  const collarId = `cockatiel-collar-${uid}`

  return (
    <svg
      className={`pet-art cockatiel-art ${className}`.trim()}
      viewBox="0 0 180 180"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={bodyId} cx="38%" cy="28%" r="85%">
          <stop offset="0" stopColor="#FFFDF6" />
          <stop offset="0.55" stopColor="#FFEBD4" />
          <stop offset="1" stopColor="#F3C7A3" />
        </radialGradient>
        <radialGradient id={headId} cx="38%" cy="26%" r="85%">
          <stop offset="0" stopColor="#FFFBDD" />
          <stop offset="0.5" stopColor="#FFE270" />
          <stop offset="1" stopColor="#F4B23A" />
        </radialGradient>
        <linearGradient id={crestId} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#FFF4A6" />
          <stop offset="0.55" stopColor="#FFD05C" />
          <stop offset="1" stopColor="#F3A24A" />
        </linearGradient>
        <radialGradient id={cheekId} cx="42%" cy="38%" r="70%">
          <stop stopColor="#FFC09A" />
          <stop offset="0.55" stopColor="#FF8A62" />
          <stop offset="1" stopColor="#F56D52" />
        </radialGradient>
        <linearGradient id={wingId} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#F8C49D" />
          <stop offset="0.5" stopColor="#EB8780" />
          <stop offset="1" stopColor="#B7567B" />
        </linearGradient>
        <linearGradient id={tailId} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#FFC27D" />
          <stop offset="0.5" stopColor="#EA7A7B" />
          <stop offset="1" stopColor="#9E4B78" />
        </linearGradient>
        <linearGradient id={tailSideId} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#FFD79A" />
          <stop offset="1" stopColor="#EE8D82" />
        </linearGradient>
        <linearGradient id={beakId} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#FFE8C8" />
          <stop offset="1" stopColor="#E29A65" />
        </linearGradient>
        <linearGradient id={collarId} x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--accent-strong)" />
        </linearGradient>
      </defs>

      <ellipse cx="90" cy="164" rx="45" ry="8" fill="rgba(0,0,0,.24)" />

      <path
        d="M76 132 C70 143 66 156 68 167 C75 162 81 151 85 137 Z"
        fill={`url(#${tailSideId})`}
      />
      <path
        d="M104 132 C110 143 114 156 112 167 C105 162 99 151 95 137 Z"
        fill={`url(#${tailSideId})`}
      />
      <path d="M84 132 C82 148 85 165 90 175 C95 165 98 148 96 132 Z" fill={`url(#${tailId})`} />
      <path
        d="M90 139 C90 151 90 162 90 171 M80 137 C77 147 75 157 74 164 M100 137 C103 147 105 157 106 164"
        fill="none"
        stroke="#FFE0B0"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.5"
      />

      <path
        d="M56 130 C54 109 61 94 76 88 C82 86 98 86 104 88 C119 94 126 109 124 130 C123 147 110 155 90 155 C70 155 57 147 56 130 Z"
        fill={`url(#${bodyId})`}
      />
      <path
        d="M90 104 C77 104 69 115 71 127 C73 139 82 146 90 148 C98 146 107 139 109 127 C111 115 103 104 90 104 Z"
        fill="#FFFCF3"
        opacity="0.58"
      />
      <path
        d="M79 124 Q84.5 128 90 124 Q95.5 128 101 124 M84 134 Q90 139 96 134"
        fill="none"
        stroke="#E7B08D"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.58"
      />

      <g fill="none" stroke="#DE9A78" strokeWidth="4" strokeLinecap="round">
        <path d="M75 150 L75 157 M75 157 L68 159 M75 157 L75 161 M75 157 L82 159" />
        <path d="M105 150 L105 157 M105 157 L98 159 M105 157 L105 161 M105 157 L112 159" />
      </g>

      <path
        d="M67 96 C50 99 42 116 46 132 C47 139 51 145 56 148 C58 150 61 150 63 147 C66 149 69 147 70 143 C73 136 72 124 70 113 C69 106 68 100 67 96 Z"
        fill={`url(#${wingId})`}
      />
      <path
        d="M62 103 C55 109 52 120 54 129 C59 126 63 119 64 110 Z"
        fill="#FFD9B5"
        opacity="0.5"
      />
      <path
        d="M52 122 C49 131 52 140 59 146 C66 144 69 136 66 128 C62 127 56 126 52 122 Z"
        fill="#FFF8EA"
        opacity="0.95"
      />
      <circle cx="57" cy="113" r="2.6" fill="#FFE7A2" />
      <circle cx="54" cy="124" r="2.2" fill="#FFE7A2" />
      <circle cx="58" cy="134" r="2.4" fill="#FFE7A2" />
      <circle cx="63" cy="140" r="2" fill="#FFE7A2" />
      <path
        d="M48 135 C51 143 58 148 65 147"
        fill="none"
        stroke="#A64F71"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.38"
      />

      <path
        d="M113 96 C130 99 138 116 134 132 C133 139 129 145 124 148 C122 150 119 150 117 147 C114 149 111 147 110 143 C107 136 108 124 110 113 C111 106 112 100 113 96 Z"
        fill={`url(#${wingId})`}
      />
      <path
        d="M118 103 C125 109 128 120 126 129 C121 126 117 119 116 110 Z"
        fill="#FFD9B5"
        opacity="0.5"
      />
      <path
        d="M128 122 C131 131 128 140 121 146 C114 144 111 136 114 128 C118 127 124 126 128 122 Z"
        fill="#FFF8EA"
        opacity="0.95"
      />
      <circle cx="123" cy="113" r="2.6" fill="#FFE7A2" />
      <circle cx="126" cy="124" r="2.2" fill="#FFE7A2" />
      <circle cx="122" cy="134" r="2.4" fill="#FFE7A2" />
      <circle cx="117" cy="140" r="2" fill="#FFE7A2" />
      <path
        d="M132 135 C129 143 122 148 115 147"
        fill="none"
        stroke="#A64F71"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.38"
      />

      <path d="M80 49 C72 42 68 33 70 23 C77 29 83 38 87 47 Z" fill={`url(#${crestId})`} />
      <path d="M85 46 C81 33 82 19 91 8 C95 15 96 24 94 46 Z" fill={`url(#${crestId})`} />
      <path d="M88 46 C87 32 94 17 108 7 C106 22 102 36 96 47 Z" fill={`url(#${crestId})`} />
      <path
        d="M93 48 C100 37 109 31 121 29 C115 40 107 48 99 53 Z"
        fill={`url(#${crestId})`}
        opacity="0.95"
      />

      <ellipse cx="90" cy="68" rx="40" ry="35" fill={`url(#${headId})`} />
      <ellipse cx="73" cy="48" rx="14" ry="8" fill="#FFFDE7" opacity="0.55" />
      <ellipse cx="66" cy="80" rx="9" ry="7" fill={`url(#${cheekId})`} />
      <ellipse cx="114" cy="80" rx="9" ry="7" fill={`url(#${cheekId})`} />
      <ellipse cx="63.5" cy="77.5" rx="3.2" ry="2" fill="#FFE0C4" opacity="0.72" />
      <ellipse cx="111.5" cy="77.5" rx="3.2" ry="2" fill="#FFE0C4" opacity="0.72" />

      <ellipse cx="77" cy="67" rx="5.6" ry="6.4" fill="#2E2230" />
      <ellipse cx="103" cy="67" rx="5.6" ry="6.4" fill="#2E2230" />
      <circle cx="78.8" cy="64.6" r="2" fill="#ffffff" />
      <circle cx="104.8" cy="64.6" r="2" fill="#ffffff" />
      <circle cx="75.8" cy="69.6" r="0.8" fill="#ffffff" opacity="0.65" />
      <circle cx="101.8" cy="69.6" r="0.8" fill="#ffffff" opacity="0.65" />

      <path
        d="M85 75 C83 81 84 88 90 94 C96 88 97 81 95 75 C92 77 88 77 85 75 Z"
        fill={`url(#${beakId})`}
      />
      <path
        d="M88 78 C89 80 91 80 92 78"
        fill="none"
        stroke="#C98155"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.5"
      />

      <path
        d="M64 95 C74 104 106 104 116 95"
        fill="none"
        stroke={`url(#${collarId})`}
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <circle cx="90" cy="106" r="5.8" fill="#FFD37E" stroke="#C98632" strokeWidth="1.4" />
      <circle cx="88.2" cy="104.2" r="1.5" fill="#FFF4C4" opacity="0.85" />
    </svg>
  )
}
