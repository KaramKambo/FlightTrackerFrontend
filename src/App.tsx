import { useState, type SyntheticEvent } from 'react'
import { getDepartures, type Departure } from './api/flights'
import { AIRPORTS } from './data/airports'
import FlightGlobe from './FlightGlobe'
import AuthWidget from './AuthWidget'
import './App.css'

function todayLocalDate(): string {
  const now = new Date()
  const offsetMs = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10)
}

const HOURS = Array.from({ length: 24 }, (_, hour) => hour)

function App() {
  const [airport, setAirport] = useState(AIRPORTS[0].code)
  const [date, setDate] = useState(todayLocalDate())
  const [hour, setHour] = useState(HOURS[0])
  const [departures, setDepartures] = useState<Departure[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: SyntheticEvent) {
    event.preventDefault()
    setLoading(true)
    setError(null)
    setDepartures(null)

    const begin = Math.floor(new Date(`${date}T${String(hour).padStart(2, '0')}:00:00`).getTime() / 1000)
    const end = begin + 60 * 60

    try {
      const data = await getDepartures(airport, begin, end)
      setDepartures(data.flights)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page">
      <nav className="topnav">
        <span className="topnav-wordmark">Flight Tracker</span>
        <AuthWidget />
      </nav>

      <header className="hero">
        <span className="eyebrow">Flight Tracker</span>
        <h1>Where did it leave from?</h1>
        <p className="tagline">
          Pick a city, a date, and an hour to see exactly which flights departed.
        </p>

        <form className="search-card" onSubmit={handleSubmit}>
          <label className="field">
            <span>City</span>
            <select value={airport} onChange={(e) => setAirport(e.target.value)}>
              {AIRPORTS.map((a) => (
                <option key={a.code} value={a.code}>
                  {a.city}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Date</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>

          <label className="field">
            <span>Hour</span>
            <select value={hour} onChange={(e) => setHour(Number(e.target.value))}>
              {HOURS.map((h) => (
                <option key={h} value={h}>
                  {String(h).padStart(2, '0')}:00
                </option>
              ))}
            </select>
          </label>

          <button className="search-button" type="submit" disabled={loading}>
            {loading ? 'Searching…' : 'Search'}
          </button>
        </form>

        {error && <p className="form-error">Error: {error}</p>}
      </header>

      {departures && (
        <section className="section">
          <h2>Departures</h2>
          <p className="section-count">{departures.length} flights found</p>
          <table>
            <thead>
              <tr>
                <th>Callsign</th>
                <th>Departure Airport</th>
                <th>Arrival Airport</th>
                <th>Departed At</th>
              </tr>
            </thead>
            <tbody>
              {departures.map((flight) => (
                <tr key={`${flight.icao24}-${flight.first_seen}`}>
                  <td>{flight.callsign || '—'}</td>
                  <td>{flight.departure_airport ?? '—'}</td>
                  <td>{flight.arrival_airport ?? '—'}</td>
                  <td>{new Date(flight.first_seen * 1000).toLocaleTimeString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="section section--wide section--divider">
        <FlightGlobe />
      </section>
    </div>
  )
}

export default App
