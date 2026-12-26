import type { ReactNode } from 'react'
import type { WeatherCondition } from './wmo'

function Frame({ children }: { children: ReactNode }) {
  return (
    <svg
      className="weather-icon"
      viewBox="0 0 96 96"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

function Sun({ x = 48, y = 48, r = 16 }: { x?: number; y?: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="currentColor" fillOpacity="0.24" />
      <path
        d={`M${x} ${y - r - 8}v-8M${x} ${y + r + 8}v8M${x - r - 8} ${y}h-8M${x + r + 8} ${y}h8M${x - r - 6} ${y - r - 6}l-6 -6M${x + r + 6} ${y - r - 6}l6 -6M${x - r - 6} ${y + r + 6}l-6 6M${x + r + 6} ${y + r + 6}l6 6`}
      />
    </g>
  )
}

function Moon({ x = 34, y = 34, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M10 -24 A25 25 0 1 0 24 12 A20 20 0 0 1 10 -24 Z"
        fill="currentColor"
        fillOpacity="0.24"
      />
    </g>
  )
}

function Cloud({ dx = 0, dy = 0, s = 1 }: { dx?: number; dy?: number; s?: number }) {
  return (
    <g transform={`translate(${dx} ${dy}) scale(${s})`}>
      <path
        d="M24 62 H66 A14 14 0 0 0 64 34 A20 20 0 0 0 30 36 A13 13 0 0 0 24 62 Z"
        fill="currentColor"
        fillOpacity="0.18"
      />
    </g>
  )
}

export function WeatherArt({ condition, isDay }: { condition: WeatherCondition; isDay: boolean }) {
  switch (condition) {
    case 'clear':
      return <Frame>{isDay ? <Sun /> : <Moon x={52} y={46} s={1.3} />}</Frame>
    case 'partly':
      return (
        <Frame>
          {isDay ? <Sun x={34} y={32} r={12} /> : <Moon x={34} y={30} s={0.85} />}
          <Cloud dx={8} dy={14} s={0.88} />
        </Frame>
      )
    case 'fog':
      return (
        <Frame>
          <Cloud />
          <path d="M22 74h34M40 84h34" />
        </Frame>
      )
    case 'drizzle':
      return (
        <Frame>
          <Cloud dy={-8} />
          <path d="M32 68v6M48 68v7M64 68v6" />
        </Frame>
      )
    case 'rain':
    case 'showers':
      return (
        <Frame>
          <Cloud dy={-8} />
          <path d="M30 68l-4 10M48 68l-4 11M66 68l-4 10" />
        </Frame>
      )
    case 'snow':
      return (
        <Frame>
          <Cloud dy={-8} />
          <path d="M28 68v10M23 73h10M48 68v11M43 73h10M68 68v10M63 73h10" />
        </Frame>
      )
    case 'thunder':
      return (
        <Frame>
          <Cloud dy={-8} />
          <path
            d="M52 60 L40 78 H52 L44 94 L68 70 H54 L62 60 Z"
            fill="currentColor"
            fillOpacity="0.85"
            strokeWidth="2.4"
          />
        </Frame>
      )
    default:
      return (
        <Frame>
          <Cloud />
        </Frame>
      )
  }
}
