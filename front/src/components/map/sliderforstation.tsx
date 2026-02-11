"use client"

import { useEffect, useMemo, useState } from "react"
import stationsData from "../../assets/18_stations_2019-20.json"

export type StationRow = {
  stnCode: string
  month: string // "JAN"..."DEC"
  year: number // 2019, 2020, ...
  time: string // e.g. "0446-0500"
  speciesCode: string // e.g. "BLNO"
  count: number
}

type RawRow = {
  ["STN CODE"]: string
  ["MONTH CODE"]: string // e.g. " MAY '19"
  TIME: string
  SPECIES: string
  NUMBER: number
  [k: string]: any
}

type Props = {
  stationCode?: string | null // Add stationCode prop to filter by selected station
  onChange?: (rows: StationRow[]) => void
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"] as const
function parseMonthCode(s: string): { month: string; year: number } {
  // normalize e.g. " MAY '19" -> { month: "MAY", year: 2019 }
  const t = (s || "").toUpperCase().replace(/\s+/g, " ").trim()
  const month = MONTHS.find((m) => t.startsWith(m)) ?? t.slice(0, 3)
  const m = t.match(/(\d{2})\s*$/)
  const yy = m ? Number.parseInt(m[1], 10) : Number.NaN
  const year = !isNaN(yy) ? (yy >= 90 ? 1900 + yy : 2000 + yy) : 0
  return { month, year }
}

function normalize(raw: RawRow): StationRow | null {
  const stn = (raw["STN CODE"] || "").toString().trim().toUpperCase()
  if (!stn) return null
  const { month, year } = parseMonthCode(raw["MONTH CODE"] || "")
  const time = (raw.TIME || "").toString().trim()
  const speciesCode = (raw.SPECIES || "").toString().trim().toUpperCase()
  const count = Number(raw.NUMBER || 0)
  if (!month || !year || !time || !speciesCode) return null
  return { stnCode: stn, month, year, time, speciesCode, count }
}

function uniqueSorted<T>(arr: T[], cmp?: (a: T, b: T) => number) {
  const out = Array.from(new Set(arr))
  if (cmp) out.sort(cmp)
  else out.sort()
  return out
}

export default function StationSlider({ stationCode, onChange }: Props) {
  const [data, setData] = useState<StationRow[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [yearIndex, setYearIndex] = useState(0)
  const [monthIndex, setMonthIndex] = useState(0)
  const [timeIndex, setTimeIndex] = useState(0)

  useEffect(() => {
    let mounted = true
    setLoading(true)
    console.log("[v0] Loading station data from assets")
    
    try {
      if (stationsData && typeof stationsData === 'object' && Array.isArray(stationsData)) {
        const rows = stationsData as RawRow[]
        if (!mounted) return
        const normalized = rows.map(normalize).filter(Boolean) as StationRow[]
        console.log("[v0] Station rows normalized:", normalized.length)
        setData(normalized)
        setLoading(false)

        // initialize indices
        if (normalized.length > 0) {
          const ys = uniqueSorted(
            normalized.map((r) => r.year),
            (a, b) => a - b,
          )
          setYearIndex(0)

          const ms = uniqueSorted(
            normalized.filter((r) => r.year === ys[0]).map((r) => r.month),
            (a, b) => MONTHS.indexOf(a as any) - MONTHS.indexOf(b as any),
          )
          setMonthIndex(0)

          const ts = uniqueSorted(
            normalized.filter((r) => r.year === ys[0] && r.month === ms[0]).map((r) => r.time),
            (a, b) => (a < b ? -1 : a > b ? 1 : 0),
          )
          setTimeIndex(0)
        }
      } else {
        console.warn("[v0] Station data is not loaded or invalid")
        setData([])
        setLoading(false)
      }
    } catch (e: any) {
      if (!mounted) return
      console.log("[v0] Station data load error:", e)
      setError(e.message || "Failed to load station data")
      setLoading(false)
      setData([])
    }
    
    return () => {
      mounted = false
    }
  }, [])

  const stationFilteredData = useMemo(() => {
    if (!stationCode || !data.length) {
      console.log("[v0] StationSlider: No station code or data", { stationCode, dataLength: data.length })
      return []
    }
    const filtered = data.filter((r) => r.stnCode === stationCode)
    console.log("[v0] StationSlider: Filtered data for station", stationCode, ":", filtered.length, "rows")
    return filtered
  }, [data, stationCode])

  const years = useMemo(
    () =>
      uniqueSorted(
        stationFilteredData.map((r) => r.year),
        (a, b) => a - b,
      ),
    [stationFilteredData],
  )

  const months = useMemo(() => {
    if (years.length === 0) return []
    const y = years[Math.min(yearIndex, Math.max(years.length - 1, 0))]
    const subset = stationFilteredData.filter((r) => r.year === y).map((r) => r.month)
    return uniqueSorted(subset, (a, b) => MONTHS.indexOf(a as any) - MONTHS.indexOf(b as any))
  }, [stationFilteredData, years, yearIndex])

  const times = useMemo(() => {
    if (years.length === 0 || months.length === 0) return []
    const y = years[Math.min(yearIndex, Math.max(years.length - 1, 0))]
    const m = months[Math.min(monthIndex, Math.max(months.length - 1, 0))]
    const subset = stationFilteredData.filter((r) => r.year === y && r.month === m).map((r) => r.time)
    return uniqueSorted(subset, (a, b) => (a < b ? -1 : a > b ? 1 : 0))
  }, [stationFilteredData, years, yearIndex, months, monthIndex])

  const filtered = useMemo(() => {
    if (years.length === 0 || months.length === 0 || times.length === 0) return []
    const y = years[Math.min(yearIndex, years.length - 1)]
    const m = months[Math.min(monthIndex, months.length - 1)]
    const t = times[Math.min(timeIndex, times.length - 1)]
    const result = stationFilteredData.filter((r) => r.year === y && r.month === m && r.time === t && r.count > 0)
    console.log(
      "[v0] StationSlider: Final filtered records for",
      stationCode,
      ":",
      result.length,
      "rows with count > 0",
    )
    return result
  }, [stationFilteredData, years, yearIndex, months, monthIndex, times, timeIndex, stationCode])

  useEffect(() => {
    onChange?.(filtered)
    const tally = filtered.reduce((acc, r) => acc + (r.count || 0), 0)
    console.log("[v0] Station selection => rows:", filtered.length, "icons:", tally, "station:", stationCode)
  }, [filtered, onChange, stationCode])

  return (
    <div className="rounded-md border border-sky-400/50 bg-slate-900/80 text-white shadow-lg backdrop-blur">
      <div className="grid grid-cols-3 gap-6 p-4">
        {years.length > 0 && (
          <div className="flex flex-col gap-2">
            <label className="text-xs opacity-90">Year: {years[Math.min(yearIndex, years.length - 1)]}</label>
            <input
              type="range"
              min={0}
              max={Math.max(years.length - 1, 0)}
              step={1}
              value={yearIndex}
              onChange={(e) => setYearIndex(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/20 accent-cyan-400"
            />
          </div>
        )}
        {months.length > 0 && (
          <div className="flex flex-col gap-2">
            <label className="text-xs opacity-90">Month: {months[Math.min(monthIndex, months.length - 1)]}</label>
            <input
              type="range"
              min={0}
              max={Math.max(months.length - 1, 0)}
              step={1}
              value={monthIndex}
              onChange={(e) => setMonthIndex(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/20 accent-cyan-400"
            />
          </div>
        )}
        <div className="flex flex-col gap-2">
          <label className="text-xs opacity-90">
            Time: {times.length > 0 ? times[Math.min(timeIndex, times.length - 1)] : "--"}
          </label>
          <input
            type="range"
            min={0}
            max={Math.max(times.length - 1, 0)}
            step={1}
            value={timeIndex}
            onChange={(e) => setTimeIndex(Number(e.target.value))}
            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/20 accent-cyan-400"
          />
        </div>
      </div>
  
    </div>
  )
}
