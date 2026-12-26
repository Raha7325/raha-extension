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
        <pattern id={patternId} width="132" height="132" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="var(--wp-pattern)" strokeWidth="1.5">
            <rect x="30" y="30" width="72" height="72" />
            <rect x="30" y="30" width="72" height="72" transform="rotate(45 66 66)" />
            <circle cx="66" cy="66" r="13" />
            <path d="M66 0v30M66 102v30M0 66h30M102 66h30" />
            <path d="M0 0l30 30M132 0l-30 30M0 132l30-30M132 132l-30-30" opacity=".7" />
            <path d="M66 42l9 16-9 16-9-16z" opacity=".85" />
          </g>
        </pattern>
        <radialGradient id={fadeId} cx="86%" cy="4%" r="82%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.55" stopColor="#8a8a8a" />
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
  [90, 110, 2.4],
  [220, 210, 1.8],
  [310, 90, 3.2],
  [420, 280, 2],
  [520, 140, 2.2],
  [610, 60, 1.8],
  [700, 230, 2.6],
  [790, 100, 2],
  [880, 310, 1.8],
  [960, 70, 2.8],
  [1050, 180, 2.2],
  [1140, 90, 1.8],
  [1220, 240, 2.4],
  [1330, 130, 2],
  [1380, 330, 2.2],
  [130, 420, 1.8],
  [260, 520, 2.2],
  [360, 380, 1.8],
  [470, 470, 2.2],
  [570, 350, 1.8],
  [660, 450, 2.4],
  [760, 560, 1.8],
  [850, 420, 2.2],
  [950, 520, 2],
  [1040, 400, 2.4],
  [1160, 480, 1.8],
  [1260, 390, 2.2],
  [1350, 560, 1.8],
  [80, 650, 2],
  [190, 740, 1.8],
  [330, 690, 2.4],
  [500, 780, 1.8],
  [640, 640, 2],
  [910, 700, 2.2],
  [1120, 760, 1.8],
  [1310, 700, 2.4],
]

function Stars() {
  return (
    <svg
      className="wp-stars"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      {STARS.map(([cx, cy, r]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill="var(--wp-pattern)" />
      ))}
    </svg>
  )
}

function Cypress({ x, scale = 1 }: { x: number; scale?: number }) {
  return (
    <path
      transform={`translate(${x} 900) scale(${scale})`}
      d="M0 0 C -46 -120 -30 -260 0 -360 C 30 -260 46 -120 0 0 Z"
      fill="var(--wp-near)"
    />
  )
}

export function AmbientScene({ pattern }: { pattern: boolean }) {
  return (
    <div className="wp-scene wp-ambient">
      <svg
        className="wp-ambient-art"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        focusable="false"
      >
        <circle
          cx="1230"
          cy="120"
          r="178"
          fill="none"
          stroke="var(--wp-pattern)"
          strokeOpacity="0.5"
          strokeWidth="5"
        />
        <circle cx="1230" cy="120" r="132" fill="var(--wp-disc)" />
        <circle
          cx="1230"
          cy="120"
          r="86"
          fill="none"
          stroke="var(--wp-pattern)"
          strokeOpacity="0.55"
          strokeWidth="5"
        />
        <path
          d="M1230 6v-44M1230 278v44M1116 120h-44M1344 120h44"
          stroke="var(--wp-pattern)"
          strokeWidth="6"
          strokeLinecap="round"
          opacity="0.7"
        />
        <path
          d="M420 900 V 480 C 420 338 540 224 720 112 C 900 224 1020 338 1020 480 V 900 Z"
          fill="var(--wp-mid)"
          fillOpacity="0.55"
          stroke="var(--wp-pattern)"
          strokeWidth="6"
        />
        <path
          d="M478 900 V 500 C 478 380 578 286 720 190 C 862 286 962 380 962 500 V 900 Z"
          fill="var(--wp-near)"
          fillOpacity="0.32"
          stroke="var(--wp-pattern)"
          strokeOpacity="0.6"
          strokeWidth="3"
        />
        <path
          d="M0 780 C 240 720 420 800 720 760 C 980 726 1200 800 1440 750 L1440 900 L0 900 Z"
          fill="var(--wp-far)"
        />
        <path
          d="M0 846 C 300 818 560 860 860 834 C 1100 812 1300 846 1440 826 L1440 900 L0 900 Z"
          fill="var(--wp-near)"
        />
        <Cypress x={40} scale={1.15} />
        <Cypress x={1404} scale={0.9} />
        <path
          d="M90 300l8 16-8 16-8-16zM1320 470l7 14-7 14-7-14z"
          fill="var(--wp-disc)"
          opacity="0.8"
        />
      </svg>
      {pattern ? <GirihPattern /> : null}
    </div>
  )
}

export function DuskScene() {
  return (
    <div className="wp-scene wp-dusk">
      <svg
        className="wp-dusk-land"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="1080" cy="300" r="152" fill="var(--wp-disc)" />
        <circle
          cx="1080"
          cy="300"
          r="206"
          fill="none"
          stroke="var(--wp-pattern)"
          strokeOpacity="0.45"
          strokeWidth="5"
        />
        <path
          d="M0 610 C 160 560 250 595 400 540 C 540 490 640 490 760 525 C 900 566 1040 520 1170 520 C 1290 520 1370 555 1440 540 L1440 900 L0 900 Z"
          fill="var(--wp-far)"
        />
        <path
          d="M0 668 C 150 638 285 673 430 620 C 585 564 700 628 840 624 C 1000 620 1100 668 1230 643 C 1330 624 1390 640 1440 628 L1440 900 L0 900 Z"
          fill="var(--wp-mid)"
        />
        <path
          d="M0 752 C 240 730 420 762 640 744 C 880 724 1060 760 1280 744 C 1360 738 1410 746 1440 740 L1440 900 L0 900 Z"
          fill="var(--wp-near)"
        />
        <path
          d="M0 752 C 240 730 420 762 640 744 C 880 724 1060 760 1280 744 C 1360 738 1410 746 1440 740"
          fill="none"
          stroke="var(--wp-pattern)"
          strokeOpacity="0.7"
          strokeWidth="5"
        />
        <path
          d="M990 792H1250M1050 822H1180M1090 850H1140"
          stroke="var(--wp-disc)"
          strokeWidth="6"
          strokeLinecap="round"
          opacity="0.85"
        />
        <Cypress x={36} scale={0.85} />
      </svg>
    </div>
  )
}

export function GolestanScene({ pattern }: { pattern: boolean }) {
  return (
    <div className="wp-scene wp-golestan">
      <svg
        className="wp-golestan-art"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="1110" cy="200" r="126" fill="var(--wp-disc)" />
        <circle
          cx="1110"
          cy="200"
          r="170"
          fill="none"
          stroke="var(--wp-pattern)"
          strokeOpacity="0.5"
          strokeWidth="5"
        />
        <g fill="var(--wp-near)">
          <Cypress x={38} scale={1.1} />
          <Cypress x={110} scale={0.7} />
          <Cypress x={1396} scale={1.2} />
          <Cypress x={1320} scale={0.75} />
        </g>
        <path
          d="M0 812 C 260 770 460 826 720 796 C 980 766 1200 826 1440 788 L1440 900 L0 900 Z"
          fill="var(--wp-far)"
        />
        <path
          d="M812 900 V 530 C 812 430 884 356 972 292 C 1060 356 1132 430 1132 530 V 900 Z"
          fill="var(--wp-mid)"
          fillOpacity="0.7"
          stroke="var(--wp-pattern)"
          strokeWidth="6"
        />
        <path
          d="M858 900 V 548 C 858 464 912 402 972 356 C 1032 402 1086 464 1086 548 V 900 Z"
          fill="var(--wp-near)"
          fillOpacity="0.5"
          stroke="var(--wp-pattern)"
          strokeOpacity="0.6"
          strokeWidth="3"
        />
        <circle cx="972" cy="404" r="34" fill="var(--wp-disc)" opacity="0.85" />
        <path d="M0 846 H1440" stroke="var(--wp-pattern)" strokeOpacity="0.5" strokeWidth="4" />
      </svg>
      {pattern ? <GirihPattern wide /> : null}
    </div>
  )
}

export function DawnScene() {
  return (
    <div className="wp-scene wp-dawn">
      <svg
        className="wp-dawn-bands"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        focusable="false"
      >
        <g fill="none" stroke="var(--wp-pattern)" opacity="0.65">
          <path d="M470 560 A 250 250 0 0 1 970 560" strokeWidth="6" />
          <path d="M390 560 A 330 330 0 0 1 1050 560" strokeWidth="4" opacity="0.7" />
          <path d="M310 560 A 410 410 0 0 1 1130 560" strokeWidth="3" opacity="0.55" />
        </g>
        <path d="M500 800 A 220 220 0 0 1 940 800 Z" fill="var(--wp-disc)" />
        <path
          d="M0 560 C 260 520 480 590 740 560 C 980 532 1180 590 1440 548 L1440 900 L0 900 Z"
          fill="var(--wp-far)"
        />
        <path
          d="M0 670 C 280 640 520 700 800 666 C 1040 636 1250 690 1440 660 L1440 900 L0 900 Z"
          fill="var(--wp-mid)"
        />
        <path
          d="M0 780 C 300 756 560 806 860 780 C 1120 756 1300 790 1440 772 L1440 900 L0 900 Z"
          fill="var(--wp-near)"
        />
        <Cypress x={1394} scale={0.78} />
      </svg>
    </div>
  )
}

export function MinimalScene() {
  return (
    <div className="wp-scene wp-minimal">
      <svg
        className="wp-minimal-art"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="1180" cy="180" r="150" fill="var(--wp-disc)" opacity="0.9" />
        <circle
          cx="1180"
          cy="180"
          r="204"
          fill="none"
          stroke="var(--wp-pattern)"
          strokeWidth="4"
          opacity="0.6"
        />
        <path
          d="M560 900 V 520 C 560 400 650 300 800 210 C 950 300 1040 400 1040 520 V 900 Z"
          fill="none"
          stroke="var(--wp-pattern)"
          strokeWidth="5"
          opacity="0.55"
        />
        <path d="M0 820 H1440" stroke="var(--wp-pattern)" strokeWidth="4" opacity="0.4" />
      </svg>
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
