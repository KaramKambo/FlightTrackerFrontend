import { useEffect, useMemo, useRef, useState } from 'react'
import Globe, { type GlobeMethods } from 'react-globe.gl'
import { getFlights, type Flight } from './api/flights'
import { US_STATES } from './data/usStates'

const REFRESH_MS = 30_000
const AIRBORNE_COLOR = '#3987e5'
const GROUND_COLOR = '#898781'
const UNITED_STATES = 'United States'
const ALL_COUNTRIES = 'All countries'

// pointLabel is rendered via innerHTML by the underlying tooltip library, and
// callsign/origin_country come from OpenSky's crowd-sourced feed - untrusted
// third-party input. Escape before interpolating into the HTML string.
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function useContainerSize<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width, height })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return { ref, size }
}

export default function FlightGlobe() {
  const globeRef = useRef<GlobeMethods | undefined>(undefined)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const { ref: containerRef, size } = useContainerSize<HTMLDivElement>()
  const [flights, setFlights] = useState<Flight[]>([])
  const [error, setError] = useState<string | null>(null)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)

  const [countryFilter, setCountryFilter] = useState(ALL_COUNTRIES)
  const [usState, setUsState] = useState<string | null>(null)
  const [dialogScope, setDialogScope] = useState<'country' | 'state'>('country')
  const [dialogState, setDialogState] = useState(US_STATES[0].name)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const data = await getFlights()
        if (cancelled) return
        setFlights(data.flights)
        setUpdatedAt(new Date())
        setError(null)
      } catch (err) {
        if (cancelled) return
        setError(err instanceof Error ? err.message : String(err))
      }
    }

    load()
    const interval = setInterval(load, REFRESH_MS)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [])

  useEffect(() => {
    const controls = globeRef.current?.controls()
    if (controls) {
      controls.autoRotate = true
      controls.autoRotateSpeed = 0.4
    }
  }, [])

  const countries = useMemo(() => {
    const unique = new Set(flights.map((f) => f.origin_country))
    return Array.from(unique).sort()
  }, [flights])

  function handleCountryChange(value: string) {
    if (value === UNITED_STATES) {
      setDialogScope('country')
      setDialogState(US_STATES[0].name)
      dialogRef.current?.showModal()
      return
    }
    setCountryFilter(value)
    setUsState(null)
  }

  function confirmUsDialog() {
    setCountryFilter(UNITED_STATES)
    setUsState(dialogScope === 'state' ? dialogState : null)
    dialogRef.current?.close()
  }

  function cancelUsDialog() {
    dialogRef.current?.close()
  }

  const filteredFlights = useMemo(() => {
    let result = flights
    if (countryFilter !== ALL_COUNTRIES) {
      result = result.filter((f) => f.origin_country === countryFilter)
    }
    if (countryFilter === UNITED_STATES && usState) {
      const bounds = US_STATES.find((s) => s.name === usState)
      if (bounds) {
        result = result.filter(
          (f) =>
            f.latitude >= bounds.minLat &&
            f.latitude <= bounds.maxLat &&
            f.longitude >= bounds.minLon &&
            f.longitude <= bounds.maxLon,
        )
      }
    }
    return result
  }, [flights, countryFilter, usState])

  return (
    <div>
      <div className="globe-header">
        <h2>Live Flights</h2>
        <span>
          {filteredFlights.length} in the sky
          {countryFilter !== ALL_COUNTRIES &&
            ` · ${countryFilter}${usState ? ` (${usState})` : ''}`}
          {updatedAt && ` · updated ${updatedAt.toLocaleTimeString()}`}
        </span>
      </div>

      <div className="globe-filter">
        <label>
          Country
          <select
            value={countryFilter === UNITED_STATES && usState ? UNITED_STATES : countryFilter}
            onChange={(e) => handleCountryChange(e.target.value)}
          >
            <option value={ALL_COUNTRIES}>{ALL_COUNTRIES}</option>
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && <p>Error: {error}</p>}

      <dialog ref={dialogRef} className="state-dialog">
        <h3>United States</h3>
        <label>
          <input
            type="radio"
            name="us-scope"
            checked={dialogScope === 'country'}
            onChange={() => setDialogScope('country')}
          />
          Whole country
        </label>
        <label>
          <input
            type="radio"
            name="us-scope"
            checked={dialogScope === 'state'}
            onChange={() => setDialogScope('state')}
          />
          Specific state
        </label>
        <select
          disabled={dialogScope !== 'state'}
          value={dialogState}
          onChange={(e) => setDialogState(e.target.value)}
        >
          {US_STATES.map((s) => (
            <option key={s.name} value={s.name}>
              {s.name}
            </option>
          ))}
        </select>
        <div className="dialog-actions">
          <button type="button" onClick={cancelUsDialog}>
            Cancel
          </button>
          <button type="button" onClick={confirmUsDialog}>
            Apply
          </button>
        </div>
      </dialog>

      <div ref={containerRef} className="globe-container">
        {size.width > 0 && (
          <Globe
            ref={globeRef}
            width={size.width}
            height={size.height}
            globeImageUrl="//unpkg.com/three-globe/example/img/earth-night.jpg"
            backgroundColor="rgba(0,0,0,0)"
            pointsData={filteredFlights}
            pointLat="latitude"
            pointLng="longitude"
            pointColor={(f) => ((f as Flight).on_ground ? GROUND_COLOR : AIRBORNE_COLOR)}
            pointAltitude={0.005}
            pointRadius={0.25}
            pointLabel={(f) => {
              const flight = f as Flight
              const callsign = escapeHtml(flight.callsign || flight.icao24)
              const country = escapeHtml(flight.origin_country)
              return `${callsign} · ${country}<br/>` +
                `altitude: ${flight.altitude_m != null ? Math.round(flight.altitude_m) + ' m' : '—'}<br/>` +
                `speed: ${flight.velocity_mps != null ? Math.round(flight.velocity_mps) + ' m/s' : '—'}`
            }}
          />
        )}
      </div>
    </div>
  )
}
