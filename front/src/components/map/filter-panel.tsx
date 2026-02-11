"use client"

import { useMemo, useState, useEffect } from "react"
import { ChevronDown, Calendar, Filter, Play } from "lucide-react"
import afsStationsGeoJSON from "../../assets/afs_stations.geojson?url"

// ✅ Define GeoJSON station type
interface GeoJSONFeature {
  type: string
  properties: {
    Name: string
    Description?: string
  }
  geometry: {
    type: string
    coordinates: [number, number, number?] // [lon, lat, optional height]
  }
}

export type TimeRange = {
  startYear: number
  endYear: number
  startMonth: number
  endMonth: number
}

type FilterPanelProps = {
  onEnter: (opts: {
    city: { name: string; coords: [number, number] } | null
    time: TimeRange
  }) => void
}

const months = [
  { id: 1, label: "JAN" },
  { id: 2, label: "FEB" },
  { id: 3, label: "MAR" },
  { id: 4, label: "APR" },
  { id: 5, label: "MAY" },
  { id: 6, label: "JUN" },
  { id: 7, label: "JUL" },
  { id: 8, label: "AUG" },
  { id: 9, label: "SEP" },
  { id: 10, label: "OCT" },
  { id: 11, label: "NOV" },
  { id: 12, label: "DEC" },
]

export default function FilterPanel({ onEnter }: FilterPanelProps) {
  const [stations, setStations] = useState<GeoJSONFeature[]>([])
  const [selectedCityName, setSelectedCityName] = useState<string>("")

  // ✅ Fetch stations from GeoJSON (bundled asset)
  useEffect(() => {
    fetch(afsStationsGeoJSON)
      .then((res) => res.json())
      .then((data) => {
        if (data && data.features && Array.isArray(data.features)) {
          setStations(data.features)
        } else {
          console.warn("GeoJSON data structure is invalid")
          setStations([])
        }
      })
      .catch((err) => {
        console.error("Error loading GeoJSON:", err)
        setStations([])
      })
  }, [])

  const selectedStation = useMemo(() => {
    const found = stations.find((f) => f.properties.Name === selectedCityName)
    if (!found) return null
    const [lon, lat] = found.geometry.coordinates
    return { name: found.properties.Name, coords: [lat, lon] as [number, number] }
  }, [selectedCityName, stations])

  const [time, setTime] = useState<TimeRange>({
    startYear: 2019,
    endYear: 2020,
    startMonth: 1,
    endMonth: 12,
  })

  return (
    <div className="pointer-events-auto absolute right-20 top-5 z-[1000]">
      <div
        className="flex items-center gap-2 p-2 rounded-xl border
                   border-blue-700
                   bg-gradient-to-r from-[#0b1220] to-[#0c1e3a]
                   text-white
                   shadow-[0_0_0_1px_rgba(37,99,235,0.35),0_0_18px_rgba(56,189,248,0.18)]
                   backdrop-blur-sm"
      >
        {/* 🏙️ Station Selector - Always Visible Dropdown */}
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-cyan-200" />
          <div className="relative">
            <select
              className="min-w-48 gap-2 rounded-md border border-blue-700/70
                         bg-blue-500/10 px-3 py-2 text-white
                         hover:bg-blue-500/15 hover:border-blue-400/80
                         shadow-[0_0_14px_rgba(59,130,246,0.30)] transition-colors
                         appearance-none cursor-pointer pr-8 focus:outline-none focus:ring-2 focus:ring-blue-400/60"
              value={selectedCityName}
              onChange={(e) => {
                const name = e.target.value
                setSelectedCityName(name)
                const found = stations.find((f) => f.properties.Name === name)
                if (found) {
                  const [lon, lat] = found.geometry.coordinates
                  onEnter({ city: { name, coords: [lat, lon] }, time })
                } else {
                  onEnter({ city: null, time })
                }
              }}
            >
              <option value="" className="bg-[#0b1220] text-blue-200">
                Choose Station...
              </option>
              {stations.map((s, idx) => (
                <option key={idx} value={s.properties.Name} className="bg-[#0b1220] text-white">
                  {s.properties.Name}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-cyan-200 pointer-events-none" />
          </div>
        </div>
      </div>
    </div>
  )
}