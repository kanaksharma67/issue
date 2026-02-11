"use client"

import { Marker, Popup } from "react-leaflet"
import L from "leaflet"
import type React from "react"
import { useMemo, useState, useEffect } from "react"
import type { StationRow } from "./sliderforstation"

type LatLng = [number, number]

function colorFromString(str: string) {
  let hash = 0
  for (let i = 0; i < str.length; i++) hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0
  const hue = Math.abs(hash) % 360
  return `hsl(${hue}, 72%, 48%)`
}

function speciesIconFromCode(code: string) {
  const size = 22
  const color = colorFromString(code)
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
      <circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 3}" fill="${color}" stroke="white" strokeWidth="2" />
      <text x="${size / 2}" y="${Math.round(size / 2 + 3)}" textAnchor="middle" fontSize="9" fill="white" fontFamily="sans-serif">
        ${code.slice(0, 2).toUpperCase()}
      </text>
    </svg>
  `
  return L.divIcon({
    className: "station-bird-icon",
    html: svg,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -Math.round(size / 2)],
  })
}

// Creates uniform random distribution around center point instead of linear rows
function jitterAround([lat, lng]: LatLng, seed: string, copyIndex: number): LatLng {
  // Create pseudo-random values using seed and index
  let h1 = 0
  const s = `${seed}#${copyIndex}`
  for (let i = 0; i < s.length; i++) h1 = ((h1 << 5) - h1 + s.charCodeAt(i)) | 0
  h1 = Math.abs(h1)

  // Generate second hash for better randomness
  let h2 = 0
  const s2 = `${seed}#${copyIndex}#2`
  for (let i = 0; i < s2.length; i++) h2 = ((h2 << 5) - h2 + s2.charCodeAt(i)) | 0
  h2 = Math.abs(h2)

  // Use both hashes for angle and radius to create better scatter
  const angle = ((h1 % 360) * Math.PI) / 180

  const maxRadius = 800 // meters - visible scatter around center
  const minRadius = 50 // meters - minimum distance from center
  const radiusVariation = (h2 % 100) / 100 // 0 to 1
  const meters = minRadius + radiusVariation * (maxRadius - minRadius)

  // Convert meters to lat/lng degrees using proper geographic formulas
  const latOffset = meters / 111320 // 1 degree latitude ≈ 111.32 km
  const lngOffset = meters / (111320 * Math.cos((lat * Math.PI) / 180)) // longitude varies by latitude

  return [lat + Math.cos(angle) * latOffset, lng + Math.sin(angle) * lngOffset]
}

function getAnimatedOffset(
  seed: string,
  time: number,
  maxMeters = 50, // max 50 meters movement
): { lat: number; lng: number } {
  // Create pseudo-random values for this marker
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = ((hash << 5) - hash + seed.charCodeAt(i)) | 0
  hash = Math.abs(hash)

  // Use hash to create unique phase and frequency for each marker
  const phase1 = (hash % 360) * (Math.PI / 180)
  const phase2 = ((hash >> 8) % 360) * (Math.PI / 180)
  const frequency1 = 0.5 + ((hash >> 16) % 50) / 100 // 0.5 to 1.0
  const frequency2 = 0.3 + ((hash >> 24) % 50) / 100 // 0.3 to 0.8

  // Use sine waves with different frequencies for smooth, natural movement
  const timeInSeconds = time / 1000
  const latMovement = Math.sin(timeInSeconds * frequency1 + phase1) * maxMeters
  const lngMovement = Math.cos(timeInSeconds * frequency2 + phase2) * maxMeters

  return {
    lat: latMovement / 111320, // Convert meters to lat degrees
    lng: lngMovement / (111320 * Math.cos((latMovement * Math.PI) / 180)), // Convert to lng degrees
  }
}

export default function StationSpeciesLayer({
  records,
  stationCode,
  center,
}: {
  records: StationRow[]
  stationCode: string | null
  center: LatLng | null
}) {
  const [animationTime, setAnimationTime] = useState(0)

  useEffect(() => {
    let animationFrameId: number
    let lastTime = Date.now()

    const animate = () => {
      const now = Date.now()
      const elapsed = now - lastTime
      lastTime = now

      setAnimationTime((prev) => prev + elapsed)
      animationFrameId = requestAnimationFrame(animate)
    }

    animationFrameId = requestAnimationFrame(animate)

    return () => cancelAnimationFrame(animationFrameId)
  }, [])

  const filtered = useMemo(() => {
    console.log("[v0] StationSpeciesLayer received:", {
      recordsCount: records?.length,
      stationCode,
      center,
    })

    if (!records?.length) {
      console.log("[v0] No records provided to StationSpeciesLayer")
      return []
    }

    if (!stationCode) {
      console.log("[v0] No station code provided to StationSpeciesLayer")
      return []
    }

    if (!center) {
      console.log("[v0] No center coordinates provided to StationSpeciesLayer")
      return []
    }

    const uniqueCodes = new Set(records.map((r) => r.stnCode))
    console.log("[v0] Unique station codes in records:", Array.from(uniqueCodes))

    const result = records.filter((r) => {
      const matches = r.stnCode === stationCode && r.count > 0
      if (matches) {
        console.log("[v0] Matched record:", {
          stnCode: r.stnCode,
          speciesCode: r.speciesCode,
          count: r.count,
          month: r.month,
          year: r.year,
          time: r.time,
        })
      }
      return matches
    })

    console.log("[v0] Filtered records for station", stationCode, ":", result.length, "records")
    return result
  }, [records, stationCode, center])

  if (!filtered.length || !center) {
    console.log("[v0] StationSpeciesLayer returning null - filtered:", filtered.length, "center:", !!center)
    return null
  }

  // Expand rows into individual icons by count
  const markers: React.ReactNode[] = []
  let totalIcons = 0

  filtered.forEach((r, idx) => {
    const icon = speciesIconFromCode(r.speciesCode)
    for (let i = 0; i < r.count; i++) {
      const basePos = jitterAround(center, `${r.stnCode}|${r.speciesCode}|${r.year}-${r.month}-${r.time}`, i)

      const animatedOffset = getAnimatedOffset(
        `${r.stnCode}|${r.speciesCode}|${idx}|${i}`,
        animationTime,
        50, // 50 meters max movement
      )

      const animatedPos: LatLng = [basePos[0] + animatedOffset.lat, basePos[1] + animatedOffset.lng]

      totalIcons++
      markers.push(
        <Marker key={`${r.stnCode}-${r.speciesCode}-${idx}-${i}`} position={animatedPos} icon={icon}>
          <Popup>
            <div className="text-sm">
              <strong>{r.speciesCode}</strong> • {r.time}
              <br />
              Station: {r.stnCode}
              <br />
              {r.month} {r.year} • {i + 1} of {r.count}
            </div>
          </Popup>
        </Marker>,
      )
    }
  })

  console.log("[v0] StationSpeciesLayer rendering", totalIcons, "bird icons for station", stationCode)
  return <>{markers}</>
}
