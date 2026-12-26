import { useId } from 'react'
import type { SceneId } from './palettes'

function GirihPattern({ wide = false }: { wide?: boolean }) {
  const rawId = useId()
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '')
  const patternId = `girih-${uid}`
  const maskId = `girih-mask-${uid}`
  const fadeId = `girih-fade-${uid}`
  return (
    <svg
      className={`wp-pattern ${wide ? 'wp-pattern-wide' : ''}`.trim()}
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id={patternId} width="104" height="104" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="var(--wp-pattern)" strokeWidth="1.05">
            <rect x="18" y="18" width="68" height="68" />
            <rect x="18" y="18" width="68" height="68" transform="rotate(45 52 52)" />
            <circle cx="52" cy="52" r="24" />
            <path d="M0 52h104M52 0v104" />
            <path d="M18 18 86 86M86 18 18 86" opacity="0.55" />
            <path d="M0 0 18 18M104 0 86 18M0 104 18 86M104 104 86 86" opacity="0.55" />
          </g>
        </pattern>
        <radialGradient id={fadeId} cx="86%" cy="4%" r="78%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#8a8a8a" />
          <stop offset="1" stopColor="#000000" />
        </radialGradient>
        <mask id={maskId}>
          <rect width="100%" height="100%" fill={`url(#${fadeId})`} />
        </mask>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} mask={`url(#${maskId})`} />
    </svg>
  )
}

const STARS: Array<[number, number, number]> = [
  [90, 110, 1.4],
  [220, 210, 1],
  [310, 90, 1.8],
  [420, 280, 1.1],
  [520, 140, 1.2],
  [610, 60, 1],
  [700, 230, 1.5],
  [790, 100, 1.1],
  [880, 310, 1],
  [960, 70, 1.6],
  [1050, 180, 1.2],
  [1140, 90, 1],
  [1220, 240, 1.4],
  [1330, 130, 1.1],
  [1380, 330, 1.2],
  [130, 420, 1],
  [260, 520, 1.3],
  [360, 380, 1],
  [470, 470, 1.2],
  [570, 350, 1],
  [660, 450, 1.4],
  [760, 560, 1],
  [850, 420, 1.2],
  [950, 520, 1.1],
  [1040, 400, 1.3],
  [1160, 480, 1],
  [1260, 390, 1.2],
  [1350, 560, 1],
  [80, 650, 1.1],
  [190, 740, 1],
  [330, 690, 1.3],
  [500, 780, 1],
  [640, 640, 1.1],
  [910, 700, 1.2],
  [1120, 760, 1],
  [1310, 700, 1.3],
]

function Stars() {
  return (
    <svg
      className="wp-stars"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {STARS.map(([cx, cy, r]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill="var(--wp-pattern)" />
      ))}
    </svg>
  )
}

export function AmbientScene({ pattern }: { pattern: boolean }) {
  return (
    <div className="wp-scene wp-ambient">
      <div className="wp-glow wp-glow-a" />
      <div className="wp-glow wp-glow-b" />
      {pattern ? <GirihPattern /> : null}
    </div>
  )
}

export function DuskScene() {
  return (
    <div className="wp-scene wp-dusk">
      <div className="wp-dusk-disc" />
      <svg
        className="wp-dusk-land"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <path
          d="M0 610 C 160 560 250 595 400 540 C 540 490 640 490 760 525 C 900 566 1040 520 1170 520 C 1290 520 1370 555 1440 540 L1440 900 L0 900 Z"
          fill="var(--wp-far)"
          opacity="0.82"
        />
        <path
          d="M0 668 C 150 638 285 673 430 620 C 585 564 700 628 840 624 C 1000 620 1100 668 1230 643 C 1330 624 1390 640 1440 628 L1440 900 L0 900 Z"
          fill="var(--wp-mid)"
          opacity="0.93"
        />
        <path
          d="M0 752 C 240 730 420 762 640 744 C 880 724 1060 760 1280 744 C 1360 738 1410 746 1440 740 L1440 900 L0 900 Z"
          fill="var(--wp-near)"
        />
        <path
          d="M0 752 C 240 730 420 762 640 744 C 880 724 1060 760 1280 744 C 1360 738 1410 746 1440 740"
          fill="none"
          stroke="var(--wp-disc)"
          strokeOpacity="0.22"
          strokeWidth="1.6"
        />
      </svg>
    </div>
  )
}

export function GolestanScene({ pattern }: { pattern: boolean }) {
  return (
    <div className="wp-scene wp-golestan">
      <div className="wp-golestan-glow" />
      <div className="wp-golestan-horizon" />
      {pattern ? <GirihPattern wide /> : null}
    </div>
  )
}

export function DawnScene() {
  return (
    <div className="wp-scene wp-dawn">
      <div className="wp-dawn-sun" />
      <svg
        className="wp-dawn-bands"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <path
          d="M0 560 C 260 520 480 590 740 560 C 980 532 1180 590 1440 548 L1440 900 L0 900 Z"
          fill="var(--wp-far)"
          opacity="0.55"
        />
        <path
          d="M0 670 C 280 640 520 700 800 666 C 1040 636 1250 690 1440 660 L1440 900 L0 900 Z"
          fill="var(--wp-mid)"
          opacity="0.78"
        />
        <path
          d="M0 780 C 300 756 560 806 860 780 C 1120 756 1300 790 1440 772 L1440 900 L0 900 Z"
          fill="var(--wp-near)"
        />
      </svg>
    </div>
  )
}

export function MinimalScene() {
  return (
    <div className="wp-scene wp-minimal">
      <div className="wp-minimal-glow" />
      <Stars />
    </div>
  )
}

export function WallpaperScene({ id, pattern }: { id: SceneId; pattern: boolean }) {
  switch (id) {
    case 'dusk':
      return <DuskScene />
    case 'golestan':
      return <GolestanScene pattern={pattern} />
    case 'dawn':
      return <DawnScene />
    case 'minimal':
      return <MinimalScene />
    default:
      return <AmbientScene pattern={pattern} />
  }
}
