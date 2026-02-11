"use client"

import type React from "react"

import { MapContainer, TileLayer, Marker, Popup, GeoJSON, useMap, useMapEvents, Tooltip } from "react-leaflet"
import { useEffect, useMemo, useState } from "react"
import L from "leaflet"
import Slider, { type BirdRecord, type WeatherRecord } from "./slider"
import MapControls from "./map-controls"
import StationSlider, { type StationRow } from "./sliderforstation"
import StationSpeciesLayer from "./18-station"
import { getSpeciesIcon } from "./species"
import "leaflet/dist/leaflet.css"
import { useNavigate } from "react-router-dom"
import { Link } from "react-router-dom"

// Import JSON/GeoJSON files as assets
import stationsData from "../../assets/18_stations_2019-20.json"
import afsStationsGeoJSON from "../../assets/afs_stations.geojson?url"
import gridmapGeoJSON from "../../assets/gridmap.geojson?url"
import wind3Knots from "../../assets/wind/3-Knots.png"
import wind6Knots from "../../assets/wind/6-Knots.png"
import wind9Knots from "../../assets/wind/9-Knots.png"
import wind12Knots from "../../assets/wind/12-Knots.png"
import wind15Knots from "../../assets/wind/15-Knots.png"
import wind3ktPreview from "../../assets/wind/3kt-removebg-preview.png"

// --- IMPORT OFFLINE TILE HOOK ---
import { useOfflineTiles, TileDebugOverlay } from './offline-map';

interface City {
  id: string | number
  name: string
  coords: [number, number]
}

interface GeoJSONFeature {
  type: string
  properties: { Name: string; Description?: string }
  geometry: { type: string; coordinates: any }
}

interface MapViewProps {
  selectedCity: City | null
  markers: City[]
}

// ========== Helper functions (unchanged) ==========
function speedToWindImage(speed: number): string {
  const speedNum = Number(speed) || 0
  if (speedNum >= 1 && speedNum <= 3) return wind3Knots
  if (speedNum >= 4 && speedNum <= 6) return wind6Knots
  if (speedNum >= 7 && speedNum <= 9) return wind9Knots
  if (speedNum >= 10 && speedNum <= 12) return wind12Knots
  if (speedNum >= 13 && speedNum <= 18) return wind15Knots
  return wind3ktPreview
}

function speedToBeaufortScale(speed: number): number {
  const speedNum = Number(speed) || 0
  if (speedNum === 0) return 0
  if (speedNum <= 3) return 1
  if (speedNum <= 6) return 2
  if (speedNum <= 10) return 3
  if (speedNum <= 16) return 4
  return 5
}

const blueMapIcon = L.divIcon({
  className: "custom-blue-icon",
  html: `
    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" fill="#3B82F6" stroke="#00BFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" filter="drop-shadow(0 0 4px #00BFFF)">
      <path d="M20 10c0 6-8 13-8 13S4 16 4 10a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" fill="white" />
    </svg>
  `,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -25],
})

function colorFromString(str: string) {
  let hash = 0
  for (let i = 0; i < str.length; i++) hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0
  const hue = Math.abs(hash) % 360
  return `hsl(${hue}, 72%, 48%)`
}

function speciesIcon(species: string) {
  const imageData = getSpeciesIcon(species)
  const { src, w, h } = imageData
  const html = ` 
    <img 
      src="${src}" 
      alt="${species}" 
      width="${w}" 
      height="${h}" 
      referrerpolicy="no-referrer" 
      style=" 
        display:block; 
        width:${w}px;height:${h}px; 
        object-fit:contain; 
        pointer-events:none; 
        filter: drop-shadow(0 1px 2px rgba(0,0,0,0.35)); 
      " 
      onerror="this.style.display='none'"
    /> 
  `
  console.log("[v0] Using species image icon for:", species, "src:", src)
  return L.divIcon({
    className: "bird-species-icon--image",
    html,
    iconSize: [w, h],
    iconAnchor: [w / 2, h / 2],
    popupAnchor: [0, -Math.round(h / 2)],
  })
}

// ========== Geometry helpers (unchanged) ==========
function ringArea(coords: number[][]) {
  let area = 0
  for (let i = 0, j = coords.length - 1; i < coords.length; j = i++) {
    const [x1, y1] = coords[j]
    const [x2, y2] = coords[i]
    area += x1 * y2 - x2 * y1
  }
  return area / 2
}

function polyCentroid(coords: number[][]): [number, number] | null {
  let x = 0,
    y = 0
  let area = 0
  for (let i = 0, j = coords.length - 1; i < coords.length; j = i++) {
    const [x1, y1] = coords[j]
    const [x2, y2] = coords[i]
    const cross = x1 * y2 - x2 * y1
    area += cross
    x += (x1 + x2) * cross
    y += (y1 + y2) * cross
  }
  const a = area * 0.5
  if (a === 0) return null
  const cx = x / (6 * a)
  const cy = y / (6 * a)
  return [cy, cx]
}

function computeCentroid(geometry: any): [number, number] | null {
  if (!geometry) return null
  if (geometry.type === "Polygon") return polyCentroid(geometry.coordinates[0])
  if (geometry.type === "MultiPolygon") {
    let best: [number, number] | null = null
    let bestArea = 0
    for (const poly of geometry.coordinates) {
      const c = polyCentroid(poly[0])
      const a = Math.abs(ringArea(poly[0]))
      if (a > bestArea) {
        bestArea = a
        best = c
      }
    }
    return best
  }
  if (geometry.type === "Point") {
    const [lon, lat] = geometry.coordinates
    return [lat, lon]
  }
  return null
}

function inferStationCodeFromName(name: string) {
  const s = (name || "").toUpperCase().trim()

  const stationMap: Record<string, string> = {
    AGRA: "AGRA",
    SULUR: "SULUR",
    CARNIC: "CARNIC",
    CHABUA: "CHABUA",
    GORAKHPUR: "GORAKHPUR",
    GWALIOR: "GWALIOR",
    HINDAN: "HINDAN",
    HINDON: "HINDAN",
    JAMMU: "JAMMU",
    JAMNAGAR: "JAMNAGAR",
    JODHPUR: "JODHPUR",
    KALAIKUNDA: "KALAIKUNDA",
    PATHANKOT: "PATHANKOT",
    PUNE: "PUNE",
    SIRSA: "SIRSA",
    SRINAGAR: "SRINAGAR",
    TEZPUR: "TEZPUR",
    YELAHANKA: "YELAHANKA",

    "AGRA AIRPORT": "AGRA",
    "AGRA-AIRPORT": "AGRA",
    "SULUR AIRPORT": "SULUR",
    "CARNIC AIRPORT": "CARNIC",
    "CAR NICOBAR AIRPORT": "CARNIC",
    "CHABUA AIRPORT": "CHABUA",
    "GORAKHPUR AIRPORT": "GORAKHPUR",
    "GWALIOR AIRPORT": "GWALIOR",
    "HINDAN AIRPORT": "HINDAN",
    "HINDON AIRPORT": "HINDAN",
    "JAMMU AIRPORT": "JAMMU",
    "JAMNAGAR AIRPORT": "JAMNAGAR",
    "JODHPUR AIRPORT": "JODHPUR",
    "KALAIKUNDA AIRPORT": "KALAIKUNDA",
    "PATHANKOT AIRPORT": "PATHANKOT",
    "PUNE AIRPORT": "PUNE",
    "SIRSA AIRPORT": "SIRSA",
    "SRINAGAR AIRPORT": "SRINAGAR",
    "TEZPUR AIRPORT": "TEZPUR",
    "YELAHANKA AIRPORT": "YELAHANKA",

    AMBALA: "AMBALA",
    "AMBALA AIRPORT": "AMBALA",
    AFA: "AFA",
  }

  if (stationMap[s]) {
    console.log("[v0] Station name mapped:", s, "->", stationMap[s])
    return stationMap[s]
  }

  const cleanName = s
    .replace(/\s*AIRPORT\s*/gi, "")
    .replace(/\s*\d+\s*/gi, "")
    .trim()
  if (cleanName && stationMap[cleanName]) {
    console.log("[v0] Station name cleaned:", s, "->", cleanName, "->", stationMap[cleanName])
    return stationMap[cleanName]
  }

  const knownStations = [
    "AGRA",
    "AMBALA",
    "CARNIC",
    "CHABUA",
    "GORAKHPUR",
    "GWALIOR",
    "HINDAN",
    "JAMMU",
    "JAMNAGAR",
    "JODHPUR",
    "KALAIKUNDA",
    "PATHANKOT",
    "PUNE",
    "SIRSA",
    "SRINAGAR",
    "SULUR",
    "TEZPUR",
    "YELAHANKA",
  ]
  for (const station of knownStations) {
    if (s.includes(station)) {
      console.log("[v0] Found station in name:", s, "->", station)
      return station
    }
  }

  console.log("[v0] Station code inferred from name:", s, "->", s)
  return s
}

// ========== StationMarkers (unchanged) ==========
function StationMarkers({
  stations,
  onSelectStation,
}: {
  stations: GeoJSONFeature[]
  onSelectStation: (code: string, center: [number, number]) => void
}) {
  const map = useMap()
  const [activeStation, setActiveStation] = useState<string | null>(null)
  const [zoomLevel, setZoomLevel] = useState(map.getZoom())

  useEffect(() => {
    const handleZoom = () => setZoomLevel(map.getZoom())
    map.on("zoomend", handleZoom)
    return () => {
      map.off("zoomend", handleZoom)
    }
  }, [map])

  useEffect(() => {
    if (!activeStation) return
    const timer = setTimeout(() => {
      setActiveStation(null)
    }, 10000)
    return () => clearTimeout(timer)
  }, [activeStation])

  return (
    <>
      {stations.map((s, i) => {
        const [lon, lat] = s.geometry.coordinates
        const stationName = s.properties?.Name || ""
        const isActive = activeStation === stationName

        return (
          <Marker
            key={i}
            position={[lat, lon]}
            icon={blueMapIcon}
            eventHandlers={{
              click: () => {
                map.flyTo([lat, lon], 15, { duration: 0.8 })
                const code = inferStationCodeFromName(stationName)
                onSelectStation(code, [lat, lon])
                setActiveStation(stationName)
              },
            }}
          >
            {zoomLevel <= 10 && (
              <Tooltip
                direction="top"
                sticky={false}
                opacity={0.95}
                className="rounded bg-white/90 px-2 py-1 text-xs shadow"
              >
                {stationName}
              </Tooltip>
            )}
            {isActive && (
              <Popup autoClose={false} closeButton={false}>
                <strong>{stationName}</strong>
                <br />
                Lat: {lat?.toFixed(3)}, Lng: {lon?.toFixed(3)}
              </Popup>
            )}
          </Marker>
        )
      })}
    </>
  )
}

// ========== ZoomWatcher (unchanged) ==========
function ZoomWatcher({ onZoomChange }: { onZoomChange: (z: number) => void }) {
  const map = useMapEvents({
    zoomend: () => onZoomChange(map.getZoom()),
  })
  return null
}

// ========== ClickCircleHandler (unchanged) ==========
function ClickCircleHandler({
  weatherData,
  onCircleStateChange,
}: {
  weatherData: WeatherRecord[]
  onCircleStateChange?: (isActive: boolean, lat?: number, lng?: number, radius?: number, blur?: number) => void
}) {
  const map = useMap()
  const [circles, setCircles] = useState<L.Circle[]>([])
  const visibilityInMeters = useMemo(() => {
    if (!weatherData || weatherData.length === 0) return 0
    return Number(weatherData[0].visibility) || 0
  }, [weatherData])

  useEffect(() => {
    if (visibilityInMeters === 0) {
      console.log("[v0] No visibility data, click circles disabled")
      return
    }

    const handleMapClick = (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng

      circles.forEach((circle) => {
        try {
          map.removeLayer(circle)
        } catch (err) {
          console.warn("[v0] Error removing circle:", err)
        }
      })

      const circle = L.circle([lat, lng], {
        radius: visibilityInMeters,
        color: "#0ea5e9",
        weight: 3,
        opacity: 0.8,
        fillColor: "#06b6d4",
        fillOpacity: 0,
        dashArray: "5, 5",
        lineCap: "round",
        lineJoin: "round",
      })

      circle.addTo(map)

      const visibilityDisplay =
        visibilityInMeters >= 1000 ? `${(visibilityInMeters / 1000).toFixed(2)} km` : `${visibilityInMeters} m`

      circle.bindPopup(
        `<div style="font-family: sans-serif; font-size: 12px; color: #0ea5e9;">
          <strong>📍 Visibility Circle</strong><br>
          <strong>Radius:</strong> ${visibilityDisplay}<br>
          <strong>Latitude:</strong> ${lat.toFixed(4)}<br>
          <strong>Longitude:</strong> ${lng.toFixed(4)}
        </div>`,
        { maxWidth: 280 },
      )

      setCircles([circle])
      onCircleStateChange?.(true, lat, lng, visibilityInMeters, 8)
    }

    map.on("click", handleMapClick)

    return () => {
      map.off("click", handleMapClick)
      circles.forEach((c) => {
        try {
          map.removeLayer(c)
        } catch (e) {
          console.warn("[v0] Error removing circle on cleanup:", e)
        }
      })
    }
  }, [visibilityInMeters, map, circles, onCircleStateChange])

  return null
}

// ========== Grid & movement constants (unchanged) ==========
const GRID_COLORS: Record<string, string> = {
  OL: "#ef4444",
  OU: "#f97316",
  OR: "#f59e0b",
  OT: "#eab308",
  NT: "#84cc16",
  ST: "#22c55e",
  NR: "#10b981",
  SR: "#14b8a6",
  NC: "#06b6d4",
  SC: "#0ea5e9",
  NU: "#3b82f6",
  SU: "#6366f1",
  NL: "#8b5cf6",
  SL: "#a855f7",
  OC: "#ec4899",
  CSN: true,
  RNS: true,
  LSN: true,
  RSN: true,
  CNS: true,
}

const ALLOWED_PLACES: Record<string, true> = {
  OL: true,
  OU: true,
  OR: true,
  OT: true,
  NT: true,
  ST: true,
  NR: true,
  SR: true,
  NC: true,
  SC: true,
  NU: true,
  SU: true,
  NL: true,
  SL: true,
  OC: true,
  CSN: true,
  RNS: true,
  LSN: true,
  RSN: true,
  CNS: true,
}

const MOVEMENT: Record<string, { start: string; end: string }> = {
  CSN: { start: "SC", end: "NC" },
  CNS: { start: "NC", end: "SC" },
  RNS: { start: "NR", end: "SR" },
  RSN: { start: "SR", end: "NR" },
  LSN: { start: "SL", end: "NL" },
}

// ========== Bird movement types & helpers (unchanged) ==========
type LatLng = [number, number]
type LatLngRing = LatLng[]

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function stringHash(s: string) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

function toLatLngRing(lonlatRing: number[][]): LatLngRing {
  return lonlatRing.map(([lon, lat]) => [lat, lon])
}

function ringAreaLonLat(coords: number[][]) {
  let area = 0
  for (let i = 0, j = coords.length - 1; i < coords.length; j = i++) {
    const [x1, y1] = coords[j]
    const [x2, y2] = coords[i]
    area += x1 * y2 - x2 * y1
  }
  return area / 2
}

function pointInPolygon(pt: LatLng, ring: LatLngRing) {
  let inside = false
  const [lat, lng] = pt
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [lati, lngi] = ring[i]
    const [latj, lngj] = ring[j]
    const intersect = lngi > lng !== lngj > lng && lat < ((latj - lati) * (lng - lngi)) / (lngj - lngi + 1e-12) + lati
    if (intersect) inside = !inside
  }
  return inside
}

function bboxOfRing(ring: LatLngRing) {
  let minLat = Number.POSITIVE_INFINITY,
    minLng = Number.POSITIVE_INFINITY,
    maxLat = Number.NEGATIVE_INFINITY,
    maxLng = Number.NEGATIVE_INFINITY
  for (const [lat, lng] of ring) {
    if (lat < minLat) minLat = lat
    if (lat > maxLat) maxLat = lat
    if (lng < minLng) minLng = lng
    if (lng > maxLng) maxLng = lng
  }
  return { minLat, minLng, maxLat, maxLng }
}

function sampleInRing(ring: LatLngRing, seedKey: string, copyIndex: number) {
  const { minLat, minLng, maxLat, maxLng } = bboxOfRing(ring)
  const rng = mulberry32(stringHash(`${seedKey}${copyIndex}`))
  for (let attempt = 0; attempt < 40; attempt++) {
    const lat = minLat + rng() * (maxLat - minLat)
    const lng = minLng + rng() * (maxLng - minLng)
    if (pointInPolygon([lat, lng], ring)) return [lat, lng] as LatLng
  }
  return null
}

function mainRingForGeometry(geometry: any): LatLngRing | null {
  if (!geometry) return null
  if (geometry.type === "Polygon") {
    const lonlatRing = geometry.coordinates?.[0]
    return Array.isArray(lonlatRing) ? toLatLngRing(lonlatRing) : null
  }
  if (geometry.type === "MultiPolygon") {
    let best: number[][] | null = null
    let bestArea = 0
    for (const poly of geometry.coordinates) {
      const ring = poly?.[0]
      if (!Array.isArray(ring)) continue
      const area = Math.abs(ringAreaLonLat(ring))
      if (area > bestArea) {
        bestArea = area
        best = ring
      }
    }
    return best ? toLatLngRing(best) : null
  }
  if (geometry.type === "Point") {
    const [lon, lat] = geometry.coordinates
    return [
      [lat, lon],
      [lat, lon],
      [lat, lon],
    ]
  }
  return null
}

// ========== BirdMover, BirdLocalMover, BirdMarkers (unchanged) ==========
function BirdMover({
  start,
  end,
  icon,
  popupContent,
  durationMs = 6500,
}: {
  start: LatLng
  end: LatLng
  icon: L.DivIcon
  popupContent: React.ReactNode
  durationMs?: number
}) {
  const markerRef = useState(null) as unknown as React.MutableRefObject<L.Marker | null>
  const [isVisible, setIsVisible] = useState(true)
  const [currentPosition, setCurrentPosition] = useState<LatLng>(start)

  function setMarkerRef(m: any) {
    markerRef.current = m as L.Marker
  }

  useEffect(() => {
    if (!isVisible) return

    const marker = markerRef.current
    if (!marker) return

    let raf = 0
    let animationCycle = 0
    const totalCycles = 3

    const animate = () => {
      const t0 = performance.now()

      const loop = (now: number) => {
        const elapsed = now - t0
        const progress = Math.min(1, elapsed / durationMs)

        const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t)
        const easedProgress = easeInOut(progress)

        const lat = start[0] + (end[0] - start[0]) * easedProgress
        const lng = start[1] + (end[1] - start[1]) * easedProgress

        setCurrentPosition([lat, lng])

        if (marker.current) {
          marker.current.setLatLng([lat, lng] as any)
        }

        if (progress < 1) {
          raf = requestAnimationFrame(loop)
        } else {
          animationCycle++

          if (animationCycle < totalCycles) {
            setTimeout(() => {
              raf = requestAnimationFrame(animate)
            }, 500)
          } else {
            setIsVisible(false)
          }
        }
      }

      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(animate)

    return () => {
      if (raf) cancelAnimationFrame(raf)
    }
  }, [start[0], start[1], end[0], end[1], durationMs, isVisible])

  useEffect(() => {
    setIsVisible(true)
    setCurrentPosition(start)
  }, [start[0], start[1], end[0], end[1]])

  if (!isVisible) return null

  return (
    <Marker ref={setMarkerRef as any} position={currentPosition} icon={icon}>
      <Popup>{popupContent}</Popup>
    </Marker>
  )
}

function BirdLocalMover({
  startPos,
  icon,
  popupContent,
  cellRing,
  centroid,
  durationMs = 8000,
}: {
  startPos: LatLng
  icon: L.DivIcon
  popupContent: React.ReactNode
  cellRing: LatLngRing | undefined
  centroid: LatLng
  durationMs?: number
}) {
  const markerRef = useState(null) as unknown as React.MutableRefObject<L.Marker | null>
  const [isVisible, setIsVisible] = useState(true)
  const [currentPosition, setCurrentPosition] = useState<LatLng>(startPos)

  function setMarkerRef(m: any) {
    markerRef.current = m as L.Marker
  }

  const waypoints = useMemo(() => {
    const points: LatLng[] = [startPos]
    const rng = mulberry32(stringHash(`${startPos[0]}${startPos[1]}`))

    for (let i = 0; i < 3; i++) {
      let waypoint: LatLng | null = null
      if (cellRing && cellRing.length >= 3) {
        waypoint = sampleInRing(cellRing, `waypoint-${i}`, Math.floor(rng() * 1000))
      }
      if (!waypoint) {
        const angle = (rng() * 360 * Math.PI) / 180
        const distance = 5 + rng() * 15
        const dLat = distance / 111320
        const dLng = distance / (111320 * Math.max(0.1, Math.cos((centroid[0] * Math.PI) / 180)))
        waypoint = [centroid[0] + Math.sin(angle) * dLat, centroid[1] + Math.cos(angle) * dLng]
      }
      points.push(waypoint)
    }
    points.push(startPos)
    return points
  }, [startPos, cellRing, centroid])

  useEffect(() => {
    if (!isVisible) return

    const marker = markerRef.current
    if (!marker) return

    let raf = 0
    let currentWaypoint = 0

    const animateToWaypoint = () => {
      const start = waypoints[currentWaypoint]
      const end = waypoints[(currentWaypoint + 1) % waypoints.length]
      const t0 = performance.now()

      const loop = (now: number) => {
        const elapsed = now - t0
        const progress = Math.min(1, elapsed / durationMs)

        const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t)
        const easedProgress = easeInOut(progress)

        const lat = start[0] + (end[0] - start[0]) * easedProgress
        const lng = start[1] + (end[1] - start[1]) * easedProgress

        setCurrentPosition([lat, lng])

        if (marker.current) {
          marker.current.setLatLng([lat, lng] as any)
        }

        if (progress < 1) {
          raf = requestAnimationFrame(loop)
        } else {
          currentWaypoint = (currentWaypoint + 1) % waypoints.length
          setTimeout(() => {
            raf = requestAnimationFrame(animateToWaypoint)
          }, 300)
        }
      }

      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(animateToWaypoint)

    return () => {
      if (raf) cancelAnimationFrame(raf)
    }
  }, [waypoints, durationMs, isVisible])

  if (!isVisible) return null

  return (
    <Marker ref={setMarkerRef as any} position={currentPosition} icon={icon}>
      <Popup>{popupContent}</Popup>
    </Marker>
  )
}

function BirdMarkers({
  records,
  centroidMap,
  cellRingsMap,
}: {
  records: BirdRecord[]
  centroidMap: Record<string, [number, number]>
  cellRingsMap: Record<string, LatLngRing | undefined>
}) {
  if (!records?.length) return null

  function hash(s: string) {
    let h = 0
    for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0
    return Math.abs(h)
  }

  function jitter(lat: number, lng: number, seedKey: string, copyIndex: number) {
    const h = hash(`${seedKey}#${copyIndex}`)
    const angle = ((h % 360) * Math.PI) / 180
    const meters = 10 + (h % 10)
    const dLat = meters / 111320
    const dLng = meters / (111320 * Math.max(0.1, Math.cos((lat * Math.PI) / 180)))
    const jLat = lat + Math.sin(angle) * dLat
    const jLng = lng + Math.cos(angle) * dLng
    return [jLat, jLng] as [number, number]
  }

  const shouldShowFactor = (factor: string | undefined) => {
    if (!factor) return false
    const factorLower = factor.toLowerCase().trim()
    return factorLower !== "unknown"
  }

  return (
    <>
      {records.flatMap((r, idx) => {
        const place = (r.place || "").toUpperCase().trim()
        if (!ALLOWED_PLACES[place]) return []

        const isMovement = !!MOVEMENT[place]
        const count = Math.max(0, Number(r.count || 0))
        const seedKey = `${place}|${r.species}|${r.year}-${r.month}-${r.day}|${r.time}`

        if (!isMovement) {
          const centroid = centroidMap[place]
          const ring = cellRingsMap[place]
          if (!centroid) {
            console.warn("[v0] No centroid for cell:", place)
            return []
          }

          return Array.from({ length: count }, (_, copyIndex) => {
            let pos: LatLng | null = null
            if (ring && ring.length >= 3) {
              pos = sampleInRing(ring, seedKey, copyIndex)
            }
            if (!pos) {
              pos = jitter(centroid[0], centroid[1], seedKey, copyIndex)
            }
            const [lat, lng] = pos
            return (
              <BirdLocalMover
                key={`${place}-${r.species}-${idx}-${copyIndex}`}
                startPos={[lat, lng]}
                cellRing={ring}
                centroid={centroid}
                durationMs={7000 + (copyIndex % 3) * 500}
                icon={speciesIcon(r.species)}
                popupContent={
                  <>
                    <strong>{r.species}</strong>
                    <br />
                    Species: {copyIndex + 1} of {count}
                    <br />
                    Cell: {place}
                    <br />
                    {shouldShowFactor(r.factor) && `Factor: ${r.factor}`}
                  </>
                }
              />
            )
          })
        }

        const { start, end } = MOVEMENT[place]
        const startCentroid = centroidMap[start]
        const endCentroid = centroidMap[end]
        const startRing = cellRingsMap[start]
        const endRing = cellRingsMap[end]
        if (!startCentroid || !endCentroid) {
          console.warn("[v0] Missing centroid for movement:", { place, start, end })
          return []
        }

        return Array.from({ length: count }, (_, copyIndex) => {
          let startPos: LatLng | null =
            startRing && startRing.length >= 3 ? sampleInRing(startRing, `${seedKey}|start`, copyIndex) : null
          if (!startPos) startPos = jitter(startCentroid[0], startCentroid[1], `${seedKey}|start`, copyIndex)

          let endPos: LatLng | null =
            endRing && endRing.length >= 3 ? sampleInRing(endRing, `${seedKey}|end`, copyIndex) : null
          if (!endPos) endPos = jitter(endCentroid[0], endCentroid[1], `${seedKey}|end`, copyIndex)

          return (
            <BirdMover
              key={`${place}-${r.species}-${idx}-${copyIndex}`}
              start={startPos}
              end={endPos}
              durationMs={6500 + (copyIndex % 5) * 350}
              icon={speciesIcon(r.species)}
              popupContent={
                <>
                  <strong>{r.species}</strong>
                  <br />
                  Species: {copyIndex + 1} of {count}
                  <br />
                  Movement: {start} → {end} ({place})
                  <br />
                  {shouldShowFactor(r.factor) && `Factor: ${r.factor}`}
                </>
              }
            />
          )
        })
      })}
    </>
  )
}

// ========== FlyToCity (unchanged) ==========
const FlyToCity = ({ city }: { city: City | null }) => {
  const map = useMap()
  useEffect(() => {
    if (city) {
      map.flyTo(city.coords, 15, { duration: 0.8 })
    }
  }, [city, map])
  return null
}

// ========== LegendIcon (unchanged) ==========
function LegendIcon({ species }: { species: string }) {
  const imageData = getSpeciesIcon(species)
  const size = 24
  return (
    <img
      src={imageData.src || "/placeholder.svg"}
      alt={species}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      style={{
        display: "block",
        width: `${size}px`,
        height: `${size}px`,
        objectFit: "contain",
        pointerEvents: "none",
        filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.35))",
      }}
      onError={(e) => {
        e.currentTarget.style.display = "none"
      }}
    />
  )
}

// ========== StationSpeciesLegendIcon (unchanged) ==========
function StationSpeciesLegendIcon({ speciesCode }: { speciesCode: string }) {
  const size = 22
  const color = colorFromString(speciesCode)
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={size / 2 - 2} fill={color} stroke="white" strokeWidth={2} />
      <text
        x={size / 2}
        y={Math.round(size / 2 + 2)}
        textAnchor="middle"
        fontSize="8"
        fill="white"
        fontFamily="sans-serif"
        fontWeight="bold"
      >
        {speciesCode.slice(0, 2).toUpperCase()}
      </text>
    </svg>
  )
}

// ========== RainfallVisualization (unchanged) ==========
function RainfallVisualization({ weatherData }: { weatherData: WeatherRecord[] }) {
  const map = useMap()
  const [rainfallMarkers, setRainfallMarkers] = useState<L.Marker[]>([])

  useEffect(() => {
    rainfallMarkers.forEach((marker) => {
      try {
        map.removeLayer(marker)
      } catch (e) {
        console.warn("[v0] Error removing rainfall marker:", e)
      }
    })

    if (!weatherData || weatherData.length === 0) {
      setRainfallMarkers([])
      return
    }

    const first = weatherData[0]
    const rainfall = Number(first.rainfall) || 0
    const hasRain = rainfall > 0

    if (!hasRain) {
      setRainfallMarkers([])
      return
    }

    const center = map.getCenter()
    const newMarkers: L.Marker[] = []
    const cloudCount = rainfall >= 1.0 ? 3 : 2
    const cloudPositions: [number, number][] = []

    for (let i = 0; i < cloudCount; i++) {
      const angle = (i / cloudCount) * Math.PI * 2
      const distance = 0.008 + Math.random() * 0.005
      const lat = center.lat + Math.sin(angle) * distance
      const lng = center.lng + Math.cos(angle) * distance
      cloudPositions.push([lat, lng])
    }

    cloudPositions.forEach((cloudPos, cloudIdx) => {
      const dropletsPerCloud = rainfall >= 1.0 ? 15 + Math.floor(Math.random() * 10) : 8 + Math.floor(Math.random() * 5)

      const cloudIcon = L.divIcon({
        className: "rainfall-cloud-icon",
        html: `
          <div style="position: relative; width: 120px; height: 80px;">
            <div style="position: absolute; top: 0; left: 0; width: 100%; height: 50px; display: flex; align-items: center; justify-content: center;">
              <div style="position: absolute; background: linear-gradient(135deg, rgba(148, 163, 184, 0.8) 0%, rgba(100, 116, 139, 0.9) 100%); border-radius: 50%; box-shadow: -20px 0 0 -8px rgba(148, 163, 184, 0.7), 20px 0 0 -8px rgba(148, 163, 184, 0.7), 0 0 20px rgba(148, 163, 184, 0.5), inset 0 2px 8px rgba(255, 255, 255, 0.3); width: 60px; height: 40px;"></div>
            </div>
            <div style="position: absolute; top: 45px; left: 50%; transform: translateX(-50%); width: 80px; height: 60px; pointer-events: none;">
              ${Array.from({ length: dropletsPerCloud })
                .map(
                  (_, dropletIdx) => `
                <div style="position: absolute; left: ${20 + Math.random() * 40}px; width: 3px; height: 6px; background: linear-gradient(180deg, #3b82f6 0%, #0ea5e9 100%); border-radius: 50%; box-shadow: 0 0 2px rgba(14, 165, 233, 0.6); animation: rainfall-fall-${cloudIdx}-${dropletIdx} 2.5s linear infinite; animation-delay: ${(dropletIdx / dropletsPerCloud) * 2.5}s;"></div>
              `,
                )
                .join("")}
            </div>
            <style>
              ${Array.from({ length: dropletsPerCloud })
                .map(
                  (_, dropletIdx) => `
                @keyframes rainfall-fall-${cloudIdx}-${dropletIdx} {
                  0% { opacity: 1; transform: translateY(0) translateX(0); }
                  90% { opacity: 0.8; transform: translateY(50px) translateX(${Math.sin(dropletIdx * 10) * 8}px); }
                  100% { opacity: 0; transform: translateY(60px) translateX(${Math.sin(dropletIdx * 10) * 10}px); }
                }
              `,
                )
                .join("")}
            </style>
          </div>
        `,
        iconSize: [120, 140],
        iconAnchor: [60, 140],
        popupAnchor: [0, -140],
      })

      const marker = L.marker(cloudPos, { icon: cloudIcon })
      const rainfallDisplay =
        rainfall < 0.01 ? rainfall.toFixed(3) : rainfall < 0.1 ? rainfall.toFixed(2) : rainfall.toFixed(1)

      marker.bindPopup(
        `<div style="font-family: sans-serif; font-size: 13px; color: #0ea5e9; font-weight: 500;">
          <strong>🌧️ Rainfall Detected</strong><br>
          <span style="font-size: 14px; color: #06b6d4; font-weight: bold;">${rainfallDisplay} mm</span>
        </div>`,
        { maxWidth: 200 },
      )
      marker.addTo(map)
      newMarkers.push(marker)
    })

    setRainfallMarkers(newMarkers)

    return () => {
      newMarkers.forEach((marker) => {
        try {
          map.removeLayer(marker)
        } catch (e) {}
      })
    }
  }, [weatherData, map])

  return null
}

// ========== WindSockDisplay (unchanged) ==========
function WindSockDisplay({ beaufortScale }: { beaufortScale: number }) {
  if (beaufortScale === 0) return null
  const windImageSrc = speedToWindImage(beaufortScale)
  return (
    <div className="pointer-events-auto absolute bottom-4 left-65 z-[1050]">
      <div className="flex flex-col items-center gap-4">
        <div className="relative flex items-center justify-center">
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-slate-800 to-slate-900 border-2 border-cyan-400/60 shadow-xl shadow-cyan-400/20 backdrop-blur-md p-8" />
          <div className="relative z-10 flex flex-col items-center gap-3">
            <img
              src={windImageSrc || "/placeholder.svg"}
              alt={`Wind speed ${beaufortScale} knots`}
              className="w-40 h-40 object-contain drop-shadow-lg"
              onError={(e) => {
                console.warn("[v0] Failed to load wind image:", windImageSrc)
                e.currentTarget.style.display = "none"
              }}
            />
            <div className="text-center">
              <div className="text-sm font-bold text-cyan-300 bg-slate-900/80 px-4 py-2 rounded-full border border-cyan-400/50 backdrop-blur shadow-lg">
                {beaufortScale} knots
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ========== DIRECT TILE LAYER COMPONENT ==========
const DirectTileLayer = () => {
  const map = useMap();
  const { folder, useOffline } = useOfflineTiles(activeStation?.code ?? null, zoomLevel);
  const { activeStation, zoomLevel } = useMapViewContext(); // We need to get these from the parent component

  useEffect(() => {
    if (!useOffline || !folder || !activeStation) return;

    console.log(`[DirectTile] Adding layer for ${folder}, zoom=${zoomLevel}`);

    let minZoom = 12;
    if (activeStation.code.toUpperCase() === 'AGRA') minZoom = 10;
    else if (activeStation.code.toUpperCase() === 'PATHANKOT') minZoom = 14;

    const tileLayer = L.tileLayer('', {
      maxZoom: 19,
      minZoom,
      tileSize: 256,
      attribution: 'Custom Map Tiles',
      getTileUrl(coords) {
        const tmsY = (1 << coords.z) - 1 - coords.y;
        const url = `http://localhost:8080/tiles/${folder}/${coords.z}/${coords.x}/${tmsY}.png`;
        console.log(`[Tile] ${url}`);
        return url;
      },
    });

    tileLayer.addTo(map);

    return () => {
      console.log(`[DirectTile] Removing layer for ${folder}`);
      map.removeLayer(tileLayer);
    };
  }, [map, useOffline, folder, activeStation, zoomLevel]);

  return null;
};

// We need to pass the context to DirectTileLayer. Since it's used inside MapContainer, 
// we can access the map via useMap(), but we need activeStation and zoomLevel.
// We'll create a wrapper component that uses useMap and receives these as props.
const CustomTileLayerController = ({ activeStation, zoomLevel, folder, useOffline }) => {
  const map = useMap();

  useEffect(() => {
    if (!useOffline || !folder || !activeStation) return;

    console.log(`[CustomTileLayer] Adding layer for ${folder}, zoom=${zoomLevel}`);

    let minZoom = 12;
    if (activeStation.code.toUpperCase() === 'AGRA') minZoom = 10;
    else if (activeStation.code.toUpperCase() === 'PATHANKOT') minZoom = 14;

    const tileLayer = L.tileLayer('', {
      maxZoom: 19,
      minZoom,
      tileSize: 256,
      attribution: 'Custom Map Tiles',
      getTileUrl(coords) {
        const tmsY = (1 << coords.z) - 1 - coords.y;
        return `http://localhost:8080/tiles/${folder}/${coords.z}/${coords.x}/${tmsY}.png`;
      },
    });

    // --- ADD ERROR LOGGING ---
    tileLayer.on('tileerror', (error, tile) => {
      console.error(`❌ Tile failed to load: ${tile.src}`);
    });

    tileLayer.addTo(map);

    return () => {
      console.log(`[CustomTileLayer] Removing layer for ${folder}`);
      map.removeLayer(tileLayer);
    };
  }, [map, useOffline, folder, activeStation, zoomLevel]);

  return null;
};
// ========== MAIN MAPVIEW COMPONENT ==========
export default function MapView({ selectedCity, markers }: MapViewProps) {
  const [filteredBirds, setFilteredBirds] = useState<BirdRecord[]>([])
  const [filteredWeather, setFilteredWeather] = useState<WeatherRecord[]>([])
  const [stations, setStations] = useState<GeoJSONFeature[]>([])
  const [gridData, setGridData] = useState<any>(null)
  const [zoomLevel, setZoomLevel] = useState(5)
  const [stationRows, setStationRows] = useState<StationRow[]>([])
  const [stationFiltered, setStationFiltered] = useState<StationRow[]>([])
  const [activeStation, setActiveStation] = useState<{ code: string; center: [number, number] } | null>(null)
  const [availableStationCodes, setAvailableStationCodes] = useState<Set<string>>(new Set())
  const [isCircleActive, setIsCircleActive] = useState(false)
  const [blurAmount, setBlurAmount] = useState(8)
  const [circleCenter, setCircleCenter] = useState<{ lat: number; lng: number; radius: number } | null>(null)
  const [isRadarMode, setIsRadarMode] = useState(false)
  const navigate = useNavigate()

  // --- USE OFFLINE TILES HOOK ---
  const { folder, useOffline } = useOfflineTiles(activeStation?.code ?? null, zoomLevel);

  // --- DEBUG FLAG (show overlay when ?debug=true) ---
  const SHOW_DEBUG = typeof window !== 'undefined' 
    ? new URLSearchParams(window.location.search).has('debug') 
    : false;

  // --- Load stations GeoJSON ---
  useEffect(() => {
    fetch(afsStationsGeoJSON)
      .then((r) => r.json())
      .then((data) => setStations(data.features || []))
      .catch((e) => {
        console.error("[v0] afs_stations.geojson load error:", e)
        setStations([])
      })
  }, [])

  // --- Load gridmap GeoJSON ---
  useEffect(() => {
    fetch(gridmapGeoJSON)
      .then((r) => r.json())
      .then((data) => setGridData(data))
      .catch((e) => {
        console.error("[v0] gridmap.geojson load error:", e)
        setGridData(null)
      })
  }, [])

  // --- Load station rows from 18_stations_2019-20.json ---
  useEffect(() => {
    try {
      if (stationsData && typeof stationsData === "object") {
        const data = stationsData as any
        setStationRows(Array.isArray(data) ? data : [])
        const codes = new Set<string>()
        if (Array.isArray(data)) {
          data.forEach((row: any) => {
            if (row && row["STN CODE"]) {
              codes.add(row["STN CODE"].toString().trim().toUpperCase())
            }
          })
        }
        setAvailableStationCodes(codes)
        console.log("[v0] Available station codes from JSON:", Array.from(codes))
      } else {
        console.warn("[v0] 18_stations_2019-20.json is not loaded")
        setStationRows([])
      }
    } catch (e) {
      console.error("[v0] 18_stations_2019-20.json load error:", e)
      setStationRows([])
    }
  }, [])

  // --- When a city is selected from FilterPanel, set active station ---
  useEffect(() => {
    if (selectedCity) {
      const code = inferStationCodeFromName(selectedCity.name)
      setActiveStation({ code, center: selectedCity.coords })
      console.log("[v0] Active station set from FilterPanel:", {
        name: selectedCity.name,
        inferredCode: code,
        center: selectedCity.coords,
        isInAvailableStations: availableStationCodes.has(code),
      })
    } else {
      setActiveStation(null)
    }
  }, [selectedCity, availableStationCodes])

  // --- Handle slider change ---
  const handleSliderChange = (birds: BirdRecord[], weather?: WeatherRecord[]) => {
    setFilteredBirds(birds)
    setFilteredWeather(weather || [])
  }

  // --- Memoised centroid and cell rings ---
  const centroidMap = useMemo(() => {
    if (!gridData?.features) return {} as Record<string, [number, number]>
    const out: Record<string, [number, number]> = {}
    for (const f of gridData.features) {
      const key = (f.properties?.Name || "").toString().trim().toUpperCase()
      const c = computeCentroid(f.geometry)
      if (key && c) out[key] = c
    }
    return out
  }, [gridData])

  const cellRingsMap = useMemo(() => {
    if (!gridData?.features) return {} as Record<string, LatLngRing | undefined>
    const out: Record<string, LatLngRing | undefined> = {}
    for (const f of gridData.features) {
      const key = (f.properties?.Name || "").toString().trim().toUpperCase()
      out[key] = mainRingForGeometry(f.geometry) || undefined
    }
    const keys = Object.keys(out).filter((k) => !!out[k])
    console.log("[v0] Built cellRingsMap for cells:", keys.length)
    return out
  }, [gridData])

  const center = selectedCity ? selectedCity.coords : [28.6139, 77.209]

  // --- Circle handlers ---
  const handleCircleStateChange = (isActive: boolean, lat?: number, lng?: number, radius?: number, blur?: number) => {
    setIsCircleActive(isActive)
    if (isActive && lat !== undefined && lng !== undefined && radius !== undefined) {
      setCircleCenter({ lat, lng, radius })
      setBlurAmount(blur || 8)
      applyRadialBlur(lat, lng, radius, blur || 8)
    } else {
      removeRadialBlur()
    }
  }

  const applyRadialBlur = (lat: number, lng: number, radius: number, blur: number) => {
    const mapContainer = document.querySelector(".leaflet-container") as HTMLElement
    if (!mapContainer) return
    const style = document.createElement("style")
    style.id = "radial-blur-style"
    style.textContent = `
      .leaflet-container::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        pointer-events: none;
        z-index: 999;
        background: rgba(0, 0, 0, 0);
        backdrop-filter: blur(${blur}px);
        mask-image: radial-gradient(circle at 50% 50%, transparent 0%, black 100%);
        mask-size: 100% 100%;
        mask-position: center;
      }
    `
    const oldStyle = document.getElementById("radial-blur-style")
    if (oldStyle) oldStyle.remove()
    document.head.appendChild(style)
    mapContainer.style.position = "relative"
  }

  const removeRadialBlur = () => {
    const oldStyle = document.getElementById("radial-blur-style")
    if (oldStyle) oldStyle.remove()
  }

  // --- Radar toggle ---
  const handleToggle = () => {
    if (isRadarMode) {
      setIsRadarMode(false)
    } else {
      setIsRadarMode(true)
      navigate("/radar")
    }
  }

  // --- Zoom-based display conditions ---
  const isAgraZoomed = activeStation && activeStation.code.toUpperCase().includes("AGRA") && zoomLevel >= 10
  const isPathankotZoomed = activeStation && activeStation.code.toUpperCase() === "PATHANKOT" && zoomLevel >= 14
  const isOtherStationZoomed =
    activeStation &&
    !activeStation.code.toUpperCase().includes("AGRA") &&
    activeStation.code.toUpperCase() !== "PATHANKOT" &&
    zoomLevel >= 12

  // --- Legend data ---
  const legendData = useMemo(() => {
    if (!filteredBirds || filteredBirds.length === 0) return null
    const first = filteredBirds[0]
    const counts = new Map<string, number>()
    for (const r of filteredBirds) {
      const place = (r.place || "").toUpperCase().trim()
      const c = Math.max(0, Number(r.count || 0))
      if (!ALLOWED_PLACES[place] || c <= 0) continue
      counts.set(r.species, (counts.get(r.species) || 0) + c)
    }
    const items = Array.from(counts.entries())
      .map(([species, count]) => ({ species, count }))
      .sort((a, b) => b.count - a.count)
    if (items.length === 0) return null
    return {
      meta: { year: first.year, month: first.month, day: first.day, time: first.time },
      items,
    }
  }, [filteredBirds])

  const weatherLegendData = useMemo(() => {
    if (!filteredWeather || filteredWeather.length === 0) return null
    const first = filteredWeather[0]
    const visibility = Number(first.visibility) || 0
    const rainfall = Number(first.rainfall) || 0
    const temp = Number(first.temp) || 0
    const windSpeed = Number(first.speed) || 0
    const cloudAmount = first.cloud_amount || "N/A"
    const wx = first.wx || "Clear"
    const visibilityKm = (visibility / 1000).toFixed(2)
    let rainfallDisplay = "0.0"
    if (rainfall > 0) {
      if (rainfall < 0.01) rainfallDisplay = rainfall.toFixed(3)
      else if (rainfall < 0.1) rainfallDisplay = rainfall.toFixed(2)
      else rainfallDisplay = rainfall.toFixed(1)
    }
    return {
      meta: { year: first.year, month: first.month, day: first.day, time: first.time },
      data: {
        visibility: visibility >= 1000 ? `${visibilityKm} km` : `${visibility} m`,
        visibilityMeters: visibility,
        rainfall: rainfallDisplay,
        temp: temp.toFixed(1),
        windSpeed,
        cloudAmount,
        wx,
      },
    }
  }, [filteredWeather])

  const stationLegendData = useMemo(() => {
    if (!stationFiltered || stationFiltered.length === 0) return null
    const first = stationFiltered[0]
    const speciesCounts = new Map<string, number>()
    for (const r of stationFiltered) {
      const count = Math.max(0, Number(r.count || 0))
      if (count > 0) {
        speciesCounts.set(r.speciesCode, (speciesCounts.get(r.speciesCode) || 0) + count)
      }
    }
    const items = Array.from(speciesCounts.entries())
      .map(([speciesCode, count]) => ({ speciesCode, count }))
      .sort((a, b) => b.count - a.count)
    if (items.length === 0) return null
    return {
      meta: { year: first.year, month: first.month, time: first.time },
      items,
    }
  }, [stationFiltered, activeStation?.code])

  return (
    <div className="relative h-full w-full">
      <div className="pointer-events-auto absolute top-2 left-10 z-[1002]">
        <Link
          to="/dashboard"
          className="inline-flex items-center justify-center px-10 py-3  
            bg-blue-600 text-white text-sm font-medium rounded-lg
            hover:bg-blue-700 transition"
        >
          Go back
        </Link>
        <div className="absolute top-14 right-2 z-50 flex items-center gap-2 bg-slate-800 rounded-full p-1 shadow-lg">
          <button
            onClick={handleToggle}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
              isRadarMode ? "bg-slate-700 text-gray-300" : "bg-blue-500 text-white"
            }`}
          >
            Live
          </button>
          <button
            onClick={handleToggle}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
              isRadarMode ? "bg-red-500 text-white" : "bg-slate-700 text-gray-300"
            }`}
          >
            Radar
          </button>
        </div>
      </div>

      {/* Circle control panel */}
      {isCircleActive && (
        <div className="pointer-events-auto absolute top-2 left-2 z-[1002] bg-slate-900/90 text-white rounded-md shadow-lg p-4 backdrop-blur border border-cyan-400/50">
          <div className="mb-3">
            <h3 className="text-sm font-semibold mb-2">Visibility Circle Active</h3>
            <div className="flex items-center gap-3">
              <label className="text-xs">Blur Outside:</label>
              <input
                type="range"
                min="0"
                max="20"
                value={blurAmount}
                onChange={(e) => {
                  const newBlur = Number(e.target.value)
                  setBlurAmount(newBlur)
                  if (circleCenter) {
                    applyRadialBlur(circleCenter.lat, circleCenter.lng, circleCenter.radius, newBlur)
                  }
                }}
                className="w-24 cursor-pointer"
              />
              <span className="text-xs text-cyan-300 min-w-[30px]">{blurAmount}px</span>
            </div>
          </div>
          <button
            onClick={() => {
              setIsCircleActive(false)
              setCircleCenter(null)
              removeRadialBlur()
            }}
            className="w-full px-3 py-2 bg-red-500 hover:bg-red-600 text-white text-xs rounded font-medium transition-colors"
          >
            ✕ Close Circle
          </button>
        </div>
      )}

      {/* Sliders – shown only when zoomed into the correct station */}
      {isAgraZoomed && (
        <div className="pointer-events-auto absolute left-1/2 top-2 z-[1000] w-[min(95%,1000px)] -translate-x-1/2">
          <Slider onChange={handleSliderChange} />
        </div>
      )}
      {isOtherStationZoomed && (
        <div className="pointer-events-auto absolute left-2 top-2 z-[1001] w-[min(95%,460px)]">
          <div className="mb-2 rounded-md border border-amber-400/50 bg-slate-900/80 text-white shadow-lg backdrop-blur px-3 py-2 text-xs">
            <div>
              Station Code: <strong>{activeStation?.code}</strong>
            </div>
            <div>
              Species: <strong>{stationFiltered.length}</strong>
            </div>
            <div>
              Zoom Level: <strong>{zoomLevel}</strong>
            </div>
          </div>
          <StationSlider stationCode={activeStation?.code} onChange={setStationFiltered} />
        </div>
      )}

      {/* Debug overlay */}
      {SHOW_DEBUG && (
        <TileDebugOverlay
          stationCode={activeStation?.code ?? null}
          zoom={zoomLevel}
          folder={folder}
          useOffline={useOffline}
        />
      )}

      <MapContainer center={center} zoom={selectedCity ? 10 : 4} scrollWheelZoom className="h-full w-full">
        {/* --- DIRECT LEAFLET CUSTOM TILE LAYER (via useEffect) --- */}
        <CustomTileLayerController
          activeStation={activeStation}
          zoomLevel={zoomLevel}
          folder={folder}
          useOffline={useOffline}
        />

        {/* --- FALLBACK SATELLITE LAYER (only when not using custom tiles) --- */}
        {(!useOffline || !folder) && (
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            attribution="Esri World Imagery"
          />
        )}

        <FlyToCity city={selectedCity} />

        <StationMarkers stations={stations} onSelectStation={(code, center) => setActiveStation({ code, center })} />

        {/* Grid overlay for Agra */}
        {isAgraZoomed && gridData && (
          <GeoJSON
            data={gridData}
            onEachFeature={(feature, layer) => {
              const { Name, Description } = feature.properties || {}
              const label = `<div><strong>${Name}</strong><br>${Description || ""}</div>`
              layer.bindTooltip(label, {
                direction: "top",
                sticky: true,
                opacity: 0.9,
                className: "bg-white/80 p-1 rounded shadow text-sm",
              })
            }}
            style={(feature) => {
              const code = (feature?.properties?.Name || "").toString().trim().toUpperCase()
              const fillColor = GRID_COLORS[code] ?? "#60a5fa"
              return {
                color: "#1e293b",
                weight: 2,
                fillOpacity: 0.28,
                fillColor,
              }
            }}
          />
        )}

        {/* Bird markers for Agra */}
        {isAgraZoomed && <BirdMarkers records={filteredBirds} centroidMap={centroidMap} cellRingsMap={cellRingsMap} />}

        {/* Rainfall visualization for Agra */}
        {isAgraZoomed && filteredWeather.length > 0 && <RainfallVisualization weatherData={filteredWeather} />}

        {/* Visibility circle (Agra) */}
        {isAgraZoomed && filteredWeather.length > 0 && (
          <ClickCircleHandler weatherData={filteredWeather} onCircleStateChange={handleCircleStateChange} />
        )}

        {/* Station species layer for other stations */}
        {activeStation && zoomLevel >= 12 && (
          <StationSpeciesLayer
            records={stationFiltered}
            stationCode={activeStation.code}
            center={activeStation.center}
          />
        )}

        <MapControls />
        <ZoomWatcher onZoomChange={setZoomLevel} />
      </MapContainer>

      {/* Legends */}
      {isAgraZoomed && legendData && (
        <div className="pointer-events-auto absolute bottom-3 right-3 z-[1100]">
          <div className="rounded-md border border-sky-400/50 bg-slate-900/80 text-white shadow-lg backdrop-blur px-3 py-2 min-w-[230px]">
            <div className="mb-2 text-xs text-sky-200">
              {legendData.meta.month} {legendData.meta.day}, {legendData.meta.year} • {legendData.meta.time}
            </div>
            <ul className="max-h-64 overflow-auto space-y-1 pr-1">
              {legendData.items.map((it) => (
                <li key={it.species} className="flex items-center gap-2">
                  <LegendIcon species={it.species} />
                  <span className="text-sm text-white/95">{it.species}</span>
                  <span className="ml-auto text-xs text-sky-300">{it.count}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {isAgraZoomed && weatherLegendData && (
        <div className="pointer-events-auto absolute bottom-3 left-3 z-[1100]">
          <div className="rounded-md border border-cyan-400/50 bg-slate-900/80 text-white shadow-lg backdrop-blur px-3 py-2 min-w-[240px]">
            <div className="mb-2 text-xs text-cyan-200 font-semibold">
              Weather • {weatherLegendData.meta.month}/{weatherLegendData.meta.day}/{weatherLegendData.meta.year} •{" "}
              {weatherLegendData.meta.time}
            </div>
            <div className="space-y-1 text-xs text-white/90">
              <div className="flex justify-between">
                <span>Visibility:</span>
                <span className="text-cyan-300">{weatherLegendData.data.visibility}</span>
              </div>
              <div className="flex justify-between">
                <span>Rainfall:</span>
                <span className="text-cyan-300">{weatherLegendData.data.rainfall} mm</span>
              </div>
              <div className="flex justify-between">
                <span>Temperature:</span>
                <span className="text-cyan-300">{weatherLegendData.data.temp}°C</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Wind Speed:</span>
                <div className="flex items-center gap-2">
                  <span className="text-cyan-300">{weatherLegendData.data.windSpeed} kt</span>
                  <img
                    src={speedToWindImage(weatherLegendData.data.windSpeed) || "/placeholder.svg"}
                    alt="wind speed"
                    className="w-5 h-5 object-contain"
                    onError={(e) => {
                      e.currentTarget.style.display = "none"
                    }}
                  />
                </div>
              </div>
              <div className="flex justify-between">
                <span>Cloud Amount:</span>
                <span className="text-cyan-300">{weatherLegendData.data.cloudAmount}</span>
              </div>
              <div className="flex justify-between">
                <span>Weather:</span>
                <span className="text-cyan-300">{weatherLegendData.data.wx}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {isOtherStationZoomed && stationLegendData && (
        <div className="pointer-events-auto absolute bottom-3 right-3 z-[1100]">
          <div className="rounded-md border border-green-400/50 bg-slate-900/80 text-white shadow-lg backdrop-blur px-3 py-2 min-w-[230px]">
            <div className="mb-2 text-xs text-green-200">
              <strong>{activeStation?.code}</strong> • {stationLegendData.meta.month} • {stationLegendData.meta.time}
            </div>
            <ul className="max-h-64 overflow-auto space-y-1 pr-1">
              {stationLegendData.items.map((it) => (
                <li key={it.speciesCode} className="flex items-center gap-2">
                  <StationSpeciesLegendIcon speciesCode={it.speciesCode} />
                  <span className="text-sm text-white/95">{it.speciesCode}</span>
                  <span className="ml-auto text-xs text-green-300">{it.count}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {isAgraZoomed && weatherLegendData && <WindSockDisplay beaufortScale={weatherLegendData.data.windSpeed} />}
    </div>
  )
}

export { MapView }