import type { Weather } from '../domain/journal'

export function WeatherIcon({ weather, size = 32 }: { weather: Weather; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false">
    {weather === 'sunny' && <><circle cx="32" cy="32" r="13" fill="#F9C974" stroke="#E79B41" strokeWidth="2"/><path d="M32 6v8m0 36v8M6 32h8m36 0h8M13.6 13.6l5.7 5.7m25.4 25.4 5.7 5.7m0-36.8-5.7 5.7M19.3 44.7l-5.7 5.7" stroke="#DC8D35" strokeWidth="3" strokeLinecap="round"/></>}
    {weather === 'breeze' && <><path d="M9 25h34a6 6 0 1 0-6-6M5 34h47a5 5 0 1 1-5 5M14 43h17a5 5 0 1 1-5 5" stroke="#458D77" strokeWidth="3.5" strokeLinecap="round"/><path d="M34 5c-5 6-11 10-19 12" stroke="#89BFA8" strokeWidth="2.5" strokeLinecap="round"/></>}
    {weather === 'cloudy' && <><circle cx="38" cy="23" r="12" fill="#F8D281"/><path d="M17 47a9 9 0 1 1 1-18 13 13 0 0 1 25 3 7.5 7.5 0 1 1 2 15H17Z" fill="#DBE4F4" stroke="#798CB4" strokeWidth="2.3" strokeLinejoin="round"/></>}
    {weather === 'rain' && <><path d="M16 37a8.5 8.5 0 0 1 1-17 14 14 0 0 1 26 2 7.7 7.7 0 1 1 3 15H16Z" fill="#CEE6F9" stroke="#5283B5" strokeWidth="2.4"/><path d="m19 45-3 6m16-6-3 6m16-6-3 6" stroke="#5283B5" strokeWidth="3" strokeLinecap="round"/></>}
    {weather === 'storm' && <><path d="M16 36a8.5 8.5 0 0 1 2-17 14 14 0 0 1 25 3 7.6 7.6 0 1 1 3 14H16Z" fill="#E0CFEE" stroke="#8966AF" strokeWidth="2.3"/><path d="m34 33-10 15h9l-3 10 13-16h-9l5-9" fill="#E9A841" stroke="#D28C36" strokeWidth="1.1" strokeLinejoin="round"/></>}
  </svg>
}

export function SkyArt({ weather }: { weather?: Weather }) {
  return <div className="sky-art" aria-hidden="true">
    <svg viewBox="0 0 300 210" fill="none" className="sky-orbits" focusable="false"><circle cx="155" cy="103" r="66" stroke="currentColor"/><circle cx="155" cy="103" r="94" stroke="currentColor" strokeDasharray="3 7"/><circle cx="155" cy="103" r="112" stroke="currentColor" opacity=".45"/><path d="M2 145c64-13 89 27 152 12 61-16 94-38 145-24M17 174c69-9 96 26 151 2 54-25 85-32 116-24" stroke="currentColor" opacity=".65"/><circle cx="72" cy="57" r="3" fill="currentColor"/><circle cx="245" cy="79" r="4" fill="currentColor"/><circle cx="219" cy="33" r="2" fill="currentColor"/><circle cx="97" cy="172" r="2" fill="currentColor"/></svg>
    <div className="sky-symbol"><WeatherIcon weather={weather ?? 'cloudy'} size={110}/></div>
  </div>
}
