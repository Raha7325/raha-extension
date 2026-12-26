import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
} from 'lucide-react'
import type { WeatherCondition } from './wmo'

export function WeatherArt({ condition, isDay }: { condition: WeatherCondition; isDay: boolean }) {
  const common = { size: 76, strokeWidth: 1.15, 'aria-hidden': true as const }
  switch (condition) {
    case 'clear':
      return isDay ? (
        <Sun {...common} className="weather-icon" />
      ) : (
        <Moon {...common} className="weather-icon" />
      )
    case 'partly':
      return isDay ? (
        <CloudSun {...common} className="weather-icon" />
      ) : (
        <CloudMoon {...common} className="weather-icon" />
      )
    case 'fog':
      return <CloudFog {...common} className="weather-icon" />
    case 'drizzle':
      return <CloudDrizzle {...common} className="weather-icon" />
    case 'rain':
    case 'showers':
      return <CloudRain {...common} className="weather-icon" />
    case 'snow':
      return <CloudSnow {...common} className="weather-icon" />
    case 'thunder':
      return <CloudLightning {...common} className="weather-icon" />
    default:
      return <Cloud {...common} className="weather-icon" />
  }
}
