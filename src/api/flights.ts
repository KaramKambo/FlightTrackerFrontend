export interface Flight {
  icao24: string
  callsign: string
  origin_country: string
  longitude: number
  latitude: number
  altitude_m: number | null
  on_ground: boolean
  velocity_mps: number | null
  heading: number | null
}

interface FlightsResponse {
  count: number
  flights: Flight[]
}

export interface Departure {
  icao24: string
  callsign: string
  departure_airport: string | null
  arrival_airport: string | null
  first_seen: number
  last_seen: number
}

interface DeparturesResponse {
  count: number
  flights: Departure[]
}

const API_URL = import.meta.env.VITE_API_URL

export async function getFlights(): Promise<FlightsResponse> {
  const response = await fetch(`${API_URL}/flights`)
  if (!response.ok) {
    throw new Error(`Failed to fetch flights: ${response.status}`)
  }
  return response.json()
}

export async function getDepartures(
  airport: string,
  begin: number,
  end: number,
): Promise<DeparturesResponse> {
  const params = new URLSearchParams({
    airport,
    begin: String(begin),
    end: String(end),
  })
  const response = await fetch(`${API_URL}/departures?${params}`)
  if (!response.ok) {
    throw new Error(`Failed to fetch departures: ${response.status}`)
  }
  return response.json()
}
