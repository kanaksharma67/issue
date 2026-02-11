"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import mergedOutputData from "../../assets/merged_output.json"
import weatherDataFiltered from "../../assets/weather_data_filtered.json"
import agraAccidentData from "../../assets/agra_accident.json"

export type BirdRecord = {
  time: string
  species: string
  count: number
  place: string
  factor?: string | null
  height?: string | null
  remarks?: string | null
  year: number
  month: string
  day: number
  location?: string | null
}

export type WeatherRecord = {
  stn: string
  day: number
  month: string | number
  year: number | string
  time?: string
  obv_type?: string
  wind_dir?: string
  speed?: string
  visibility?: string
  wx?: string
  cloud_amount?: string
  clouds?: string
  temp?: string
  qnh?: string
  trend?: string
}

export type AccidentRecord = {
  "SL NO": number
  "Date of Occ": number
  Cause1: string
  Cause2: string
  Cause3: string
  Cause4: string
  "TIME OF OCC": number
  LOCATION: string
  SPECIES: string
  year: number
  month: number
  day: number
  dateString: string
}

type RawBird = {
  Time: string
  Species: string
  "No Of Birds": number
  Place: string
  Factor?: string | null
  Height?: string | null
  Remarks?: string | null
  YEAR: number
  MONTH: string
  DAY: number
  LOCATION?: string | null
}

type Props = {
  onChange?: (
    rows: BirdRecord[],
    weatherData?: WeatherRecord[],
    accidentData?: AccidentRecord[],
    accidentMatch?: AccidentRecord | null,
  ) => void
}

type Notification = {
  id: string
  type: "accident" | "no-accident" | "prediction"
  data: AccidentRecord | null
  timestamp: number
  predictionMonth?: string
  predictionPercentage?: number
  predictionColor?: string
  predictionDescription?: string
}

type PredictionMonth = {
  month: string
  percentage: number
  color: string
}

const PREDICTION_2026: Record<string, number> = {
  JAN: 45,
  FEB: 85,
  MAR: 50,
  APR: 60,
  MAY: 60,
  JUN: 40,
  JUL: 35,
  AUG: 38,
  SEP: 42,
  OCT: 85,
  NOV: 60,
  DEC: 60,
}

const MONTH_FULL_NAMES: Record<string, string> = {
  JAN: "January",
  FEB: "February",
  MAR: "March",
  APR: "April",
  MAY: "May",
  JUN: "June",
  JUL: "July",
  AUG: "August",
  SEP: "September",
  OCT: "October",
  NOV: "November",
  DEC: "December",
}

function getPredictionColor(percentage: number): string {
  if (percentage >= 80) return "bg-red-600/40 border-red-700/60"
  if (percentage >= 55) return "bg-yellow-600/40 border-yellow-700/60"
  return "bg-yellow-500/30 border-yellow-600/50"
}

function PredictionPopup({ predictionData, onClose }: { predictionData: PredictionMonth[]; onClose: () => void }) {
  return (
    <div
      className="fixed left-4 top-56 z-50 w-96 rounded-lg border-2 border-cyan-500/60 bg-slate-800/80 p-6 text-white shadow-2xl backdrop-blur"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <h3 className="mb-4 text-lg font-bold text-cyan-400">📊 Bird Strike Rate - 2026</h3>
          <div className="grid grid-cols-3 gap-3">
            {predictionData.map((month) => (
              <div
                key={month.month}
                className={`${month.color} rounded-lg border-2 p-3 text-center transition-all hover:shadow-lg`}
              >
                <p className="text-xs font-semibold text-white">{month.month}</p>
                <p className="mt-1 text-sm font-bold text-white">{month.percentage}%</p>
              </div>
            ))}
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label="Close notification"
          className="mt-1 flex-shrink-0 text-xl font-bold hover:opacity-80"
        >
          ✕
        </button>
      </div>
    </div>
  )
}

const AUTO_DISMISS_MS = 5000 // 5 seconds

const MONTHS_ORDER = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"] as const

const MONTH_NAME_TO_NUMBER: Record<string, string> = {
  JAN: "01",
  FEB: "02",
  MAR: "03",
  APR: "04",
  MAY: "05",
  JUN: "06",
  JUL: "07",
  AUG: "08",
  SEP: "09",
  OCT: "10",
  NOV: "11",
  DEC: "12",
}

const ALLOWED_PLACES = new Set([
  "OL",
  "OU",
  "OR",
  "OT",
  "NT",
  "ST",
  "NR",
  "SR",
  "NC",
  "SC",
  "NU",
  "SU",
  "NL",
  "SL",
  "CSN",
  "RNS",
  "LSN",
  "RSN",
  "CNS",
  "OC",
])

// Convert Excel serial date (e.g. 41025) → JS date (UTC)
function excelDateToJSDate(serial: number) {
  const excelEpoch = new Date(Date.UTC(1899, 11, 30))
  const jsDate = new Date(excelEpoch.getTime() + Number(serial) * 86400000)
  return jsDate
}

// Normalize accident JSON
function normalizeAccident(raw: any): AccidentRecord {
  const date = excelDateToJSDate(Number(raw["Date of Occ"]))
  return {
    ...raw,
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    dateString: date.toISOString().split("T")[0],
  }
}

function normalize(raw: RawBird): BirdRecord {
  const place = (raw.Place || "").toString().trim().toUpperCase()
  const location = (raw.LOCATION ?? raw.Place ?? "").toString().trim().toUpperCase()
  return {
    time: raw.Time,
    species: raw.Species,
    count: Number(raw["No Of Birds"] ?? 0),
    place,
    location,
    factor: raw.Factor ?? null,
    height: raw.Height ?? null,
    remarks: raw.Remarks ?? null,
    year: Number(raw.YEAR),
    month: (raw.MONTH || "").toString().trim().toUpperCase(),
    day: Number(raw.DAY),
  }
}

function uniqueSorted<T>(arr: T[], sortFn?: (a: T, b: T) => number) {
  const set = new Set(arr)
  const out = Array.from(set)
  if (sortFn) out.sort(sortFn)
  else out.sort()
  return out
}

/**
 * Replicate missing years in weather data by copying the last available year's records
 * IMPORTANT: keep `year` as a number so consumers comparing `Number(w.year) === year` keep working.
 */
function replicateWeatherData(weatherData: WeatherRecord[]): WeatherRecord[] {
  const allYears = new Set<number>()
  const yearRanges = new Map<number, WeatherRecord[]>()

  weatherData.forEach((record) => {
    const year = Number(record.year)
    allYears.add(year)
    if (!yearRanges.has(year)) yearRanges.set(year, [])
    yearRanges.get(year)!.push({ ...record, year: Number(record.year) })
  })

  if (allYears.size === 0) return []

  const minYear = Math.min(...Array.from(allYears))
  const maxYear = Math.max(...Array.from(allYears))
  const sourceYears = Array.from(allYears).sort((a, b) => a - b)

  let replicated: WeatherRecord[] = weatherData.map((r) => ({ ...r, year: Number(r.year) }))
  for (let year = minYear; year <= maxYear; year++) {
    if (!allYears.has(year)) {
      const sourceYear = sourceYears[sourceYears.length - 1]
      const sourceData = yearRanges.get(sourceYear)
      if (sourceData) {
        const newRecords = sourceData.map((record) => ({
          ...record,
          year, // keep as number
        }))
        replicated = replicated.concat(newRecords)
      }
    }
  }
  return replicated
}

function monthMatches(weatherMonth: string | number | undefined, targetMonthAbbrev: string, targetMonthNum: number) {
  if (weatherMonth == null) return false
  const wm = String(weatherMonth).trim().toUpperCase()

  // Match by abbreviation (JAN, FEB, etc.)
  if (wm === targetMonthAbbrev.toUpperCase()) return true

  // Match by number: e.g., "01", 1, 1.0
  const numeric = Number(wm)
  if (!Number.isNaN(numeric) && numeric === targetMonthNum) return true

  // Match leading-zero string: "01" === 1
  if (wm.padStart(2, "0") === String(targetMonthNum).padStart(2, "0")) return true

  return false
}

function findNearestWeatherDate(
  weatherData: WeatherRecord[],
  targetYear: number,
  targetMonth: number,
  targetDay: number,
): WeatherRecord[] {
  if (weatherData.length === 0) return []

  // First, try to find exact match
  const exactMatches = weatherData.filter((w) => {
    const wYear = Number(w.year)
    const wDay = Number(w.day)
    const wMonth = String(w.month).trim().toUpperCase()

    const monthNum = MONTHS_ORDER.indexOf(wMonth as any) + 1
    return wYear === targetYear && monthNum === targetMonth && wDay === targetDay
  })

  if (exactMatches.length > 0) {
    console.log("[v1] ✅ Found exact weather match for", { targetYear, targetMonth, targetDay })
    return exactMatches
  }

  // If no exact match, find nearest date
  console.log("[v1] ⚠️ No exact weather match for", { targetYear, targetMonth, targetDay })

  const sameYearMonth = weatherData.filter((w) => {
    const wYear = Number(w.year)
    const wMonth = String(w.month).trim().toUpperCase()
    const monthNum = MONTHS_ORDER.indexOf(wMonth as any) + 1
    return wYear === targetYear && monthNum === targetMonth
  })

  if (sameYearMonth.length > 0) {
    // Sort by day and find closest
    const sorted = sameYearMonth.sort((a, b) => {
      const aDayDiff = Math.abs(Number(a.day) - targetDay)
      const bDayDiff = Math.abs(Number(b.day) - targetDay)
      return aDayDiff - bDayDiff
    })
    const nearestDay = Number(sorted[0].day)
    console.log(`[v1] 📅 Nearest weather data available: Day ${nearestDay} (requested: ${targetDay})`)
    return sorted.filter((w) => Number(w.day) === nearestDay)
  }

  // If still no match, find nearest month in same year
  const sameYear = weatherData.filter((w) => Number(w.year) === targetYear)
  if (sameYear.length > 0) {
    const sorted = sameYear.sort((a, b) => {
      const aMonthNum = MONTHS_ORDER.indexOf(String(a.month).trim().toUpperCase() as any) + 1
      const bMonthNum = MONTHS_ORDER.indexOf(String(b.month).trim().toUpperCase() as any) + 1
      const aMonthDiff = Math.abs(aMonthNum - targetMonth)
      const bMonthDiff = Math.abs(bMonthNum - targetMonth)
      return aMonthDiff - bMonthDiff
    })
    const nearestMonth = String(sorted[0].month).trim().toUpperCase()
    const nearestDay = Number(sorted[0].day)
    console.log(
      `[v1] 📅 Nearest weather data available: ${nearestMonth} ${nearestDay} (requested: Month ${targetMonth}, Day ${targetDay})`,
    )
    return sorted.slice(0, 5) // Return top 5 nearest records
  }

  console.log("[v1] ❌ No weather data found for year", targetYear)
  return []
}

function NotificationPopup({ notification, onClose }: { notification: Notification; onClose: () => void }) {
  if (notification.type === "prediction" && notification.predictionMonth) {
    const bgColor = notification.predictionColor || "bg-yellow-500/30 border-yellow-600/50"

    return (
      <div
        className={`${bgColor} fixed left-4 top-28 z-50 w-80 rounded-xl border-2 p-4 text-white shadow-2xl`}
        role="status"
        aria-live="polite"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <h3 className="text-sm font-bold">📊 Bird Strike Rate </h3>
            <p className="mt-2 text-xs opacity-90">Month: {notification.predictionDescription}</p>
            <p className="mt-1 text-xs font-semibold">Strike Accuracy : ~{notification.predictionPercentage}%</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close notification"
            className="mt-0 flex-shrink-0 text-lg font-bold hover:opacity-80"
          >
            ✕
          </button>
        </div>
      </div>
    )
  }

  const isAccident = notification.type === "accident"
  const bgColor = isAccident ? "bg-red-600/40 border-red-700/60" : "bg-blue-600/40 border-blue-700/60"
  const title = isAccident ? "🚨 ACCIDENT DETECTED" : "✅ NO ACCIDENT"

  return (
    <div
      className={`${bgColor} fixed left-4 top-48 z-50 w-80 rounded-lg border-2 p-4 text-white shadow-2xl`}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <h3 className="font-bold text-lg">{title}</h3>
          {isAccident && notification.data && (
            <div className="mt-3 space-y-2 text-sm">
              <p>
                <span className="font-semibold">Date:</span> {notification.data.dateString}
              </p>
              <p>
                <span className="font-semibold">Location:</span> {notification.data.LOCATION}
              </p>
              <p>
                <span className="font-semibold">Species:</span> {notification.data.SPECIES}
              </p>
              <p>
                <span className="font-semibold">Cause:</span> {notification.data.Cause1}
              </p>
            </div>
          )}
          {!isAccident && <p className="mt-2 text-sm">No accidents recorded for this date and location.</p>}
        </div>
        <button
          onClick={onClose}
          aria-label="Close notification"
          className="mt-1 flex-shrink-0 text-xl font-bold hover:opacity-80"
        >
          ✕
        </button>
      </div>
    </div>
  )
}

export default function BirdSlider({ onChange }: Props) {
  const [data, setData] = useState<BirdRecord[]>([])
  const [weatherData, setWeatherData] = useState<WeatherRecord[]>([])
  const [accidentData, setAccidentData] = useState<AccidentRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [yearIndex, setYearIndex] = useState(0)
  const [monthIndex, setMonthIndex] = useState(0)
  const [dayIndex, setDayIndex] = useState(0)
  const [timeIndex, setTimeIndex] = useState(0)

  const [notification, setNotification] = useState<Notification | null>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    let mounted = true
    setLoading(true)
    console.log("[v1] Loading bird, weather, and accident data from assets")

    try {
      // Safely access imported JSON data
      const birdsData = mergedOutputData && typeof mergedOutputData === 'object' ? mergedOutputData : []
      const weatherData = weatherDataFiltered && typeof weatherDataFiltered === 'object' ? weatherDataFiltered : []
      const accidentData = agraAccidentData && typeof agraAccidentData === 'object' ? agraAccidentData : []

      const birds = Array.isArray(birdsData) ? (birdsData as RawBird[]).map(normalize) : []
      const weather = Array.isArray(weatherData) ? replicateWeatherData(weatherData as WeatherRecord[]) : []
      const accidents = Array.isArray(accidentData) ? (accidentData as any[]).map(normalizeAccident) : []

      if (!mounted) return
      console.log("[v1] Data summary:", {
        birds: birds.length,
        weather: weather.length,
        accidents: accidents.length,
        sampleAccident: accidents[0],
      })
      setData(birds)
      setWeatherData(weather)
      setAccidentData(accidents)
      setLoading(false)
    } catch (e: any) {
      if (!mounted) return
      console.error("[v1] Error loading data:", e?.message || e)
      setError(e.message || "Failed to load data")
      setLoading(false)
      // Set empty arrays to prevent crashes
      setData([])
      setWeatherData([])
      setAccidentData([])
    }

    return () => {
      mounted = false
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [])

  const years = useMemo(
    () =>
      uniqueSorted(
        data.map((r) => r.year),
        (a, b) => a - b,
      ),
    [data],
  )

  const months = useMemo(() => {
    if (years.length === 0) return []
    const year = years[Math.min(yearIndex, years.length - 1)]
    const subset = data.filter((r) => r.year === year).map((r) => r.month)
    return uniqueSorted(subset, (a, b) => MONTHS_ORDER.indexOf(a as any) - MONTHS_ORDER.indexOf(b as any))
  }, [data, years, yearIndex])

  const days = useMemo(() => {
    if (years.length === 0 || months.length === 0) return []
    const year = years[Math.min(yearIndex, years.length - 1)]
    const month = months[Math.min(monthIndex, months.length - 1)]
    const subset = data.filter((r) => r.year === year && r.month === month).map((r) => r.day)
    return uniqueSorted(subset, (a, b) => a - b)
  }, [data, years, yearIndex, months, monthIndex])

  const times = useMemo(() => {
    if (years.length === 0 || months.length === 0 || days.length === 0) return []
    const year = years[Math.min(yearIndex, years.length - 1)]
    const month = months[Math.min(monthIndex, months.length - 1)]
    const day = days[Math.min(dayIndex, days.length - 1)]
    const subset = data.filter((r) => r.year === year && r.month === month && r.day === day).map((r) => r.time)
    return uniqueSorted(subset, (a, b) => (a < b ? -1 : a > b ? 1 : 0))
  }, [data, years, yearIndex, months, monthIndex, days, dayIndex])

  const filteredRows = useMemo(() => {
    if (years.length === 0 || months.length === 0 || days.length === 0 || times.length === 0) return []
    const year = years[Math.min(yearIndex, years.length - 1)]
    const month = months[Math.min(monthIndex, months.length - 1)]
    const day = days[Math.min(dayIndex, days.length - 1)]
    const time = times[Math.min(timeIndex, times.length - 1)]
    return data.filter(
      (r) =>
        r.year === year &&
        r.month === month &&
        r.day === day &&
        r.time === time &&
        r.count >= 0 &&
        ALLOWED_PLACES.has(r.place),
    )
  }, [data, years, yearIndex, months, monthIndex, days, dayIndex, times, timeIndex])

  const filteredWeather = useMemo(() => {
    if (years.length === 0 || months.length === 0 || days.length === 0) {
      console.log("[v1] ⚠️ Cannot filter weather: missing years/months/days")
      return []
    }

    const year = years[Math.min(yearIndex, years.length - 1)]
    const monthAbbrev = months[Math.min(monthIndex, months.length - 1)]
    const day = days[Math.min(dayIndex, days.length - 1)]
    const monthNum = MONTHS_ORDER.indexOf(monthAbbrev as any) + 1

    console.log("[v1] 🔍 Weather filter criteria:", { year, monthAbbrev, monthNum, day })
    console.log("[v1] 📊 Total weather records available:", weatherData.length)

    if (weatherData.length === 0) {
      console.log("[v1] ❌ No weather data loaded!")
      return []
    }

    console.log(
      "[v1] 📋 Sample weather records:",
      weatherData.slice(0, 3).map((w) => ({
        year: w.year,
        month: w.month,
        day: w.day,
        temp: w.temp,
        wx: w.wx,
      })),
    )

    // Try exact match first
    const result = weatherData.filter((w) => {
      const wYear = Number(w.year)
      const wDay = Number(w.day)
      const matchYear = !Number.isNaN(wYear) && wYear === year
      const matchMonth = monthMatches(w.month, monthAbbrev, monthNum)
      const matchDay = !Number.isNaN(wDay) && wDay === day

      return matchYear && matchMonth && matchDay
    })

    if (result.length > 0) {
      console.log("[v1] ✅ Exact weather match found:", result.length, "records")
      return result
    }

    console.log("[v1] ⚠️ No exact weather match, searching for nearest date...")
    const fallbackResult = findNearestWeatherDate(weatherData, year, monthNum, day)

    if (fallbackResult.length > 0) {
      console.log("[v1] 📍 Using fallback weather data:", fallbackResult.length, "records")
      return fallbackResult
    }

    console.log("[v1] ❌ No weather data found even with fallback")
    return []
  }, [weatherData, years, yearIndex, months, monthIndex, days, dayIndex])

  console.log("[v1] Filtered weather result:", filteredWeather.length, "records", filteredWeather.slice(0, 2))

  // Match accidents by same date
  const accidentMatch = useMemo(() => {
    if (years.length === 0 || months.length === 0 || days.length === 0) return null
    const year = years[Math.min(yearIndex, years.length - 1)]

    // If year is 2026, return null (we'll handle it separately in notification effect)
    if (year === 2026) return null

    const monthNum = MONTHS_ORDER.indexOf(months[Math.min(monthIndex, months.length - 1)] as any) + 1
    const day = days[Math.min(dayIndex, days.length - 1)]
    const match = accidentData.find((a) => a.year === year && a.month === monthNum && a.day === day)
    console.log("[v1] Accident match check:", { year, monthNum, day, match: !!match, record: match })
    return match || null
  }, [accidentData, years, yearIndex, months, monthIndex, days, dayIndex])

  useEffect(() => {
    // Clear any existing timer first
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }

    const year = years.length > 0 ? years[Math.min(yearIndex, years.length - 1)] : null

    let newNotification: Notification | null = null

    if (year === 2026 && months.length > 0) {
      const currentMonth = months[Math.min(monthIndex, months.length - 1)]
      const percentage = PREDICTION_2026[currentMonth] || 0
      const color = getPredictionColor(percentage)
      const fullMonthWithYear = `${MONTH_FULL_NAMES[currentMonth]} 2026`

      newNotification = {
        id: `prediction-2026-${currentMonth}`,
        type: "prediction",
        data: null,
        timestamp: Date.now(),
        predictionMonth: currentMonth,
        predictionPercentage: percentage,
        predictionColor: color,
        predictionDescription: fullMonthWithYear,
      }
    } else if (accidentMatch) {
      newNotification = {
        id: `${accidentMatch.dateString}-${accidentMatch.LOCATION}`,
        type: "accident",
        data: accidentMatch,
        timestamp: Date.now(),
      }
    }

    setNotification(newNotification)

    // Set timer to auto-dismiss after 5 seconds
    timerRef.current = setTimeout(() => {
      setNotification(null)
      timerRef.current = null
    }, AUTO_DISMISS_MS)

    // Cleanup function
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [accidentMatch, years, yearIndex, months, monthIndex])

  useEffect(() => {
    onChange?.(filteredRows, filteredWeather, accidentData, accidentMatch)
    if (accidentMatch) {
      console.log(`[v1] 🚨 Accident on ${accidentMatch.dateString} at ${accidentMatch.LOCATION}`)
    } else {
      console.log(`[v1] ✅ No accident found for selected date`)
    }
  }, [filteredRows, filteredWeather, accidentData, accidentMatch, onChange])

  const handleCloseNotification = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    setNotification(null)
  }

  return (
    <>
      {notification && <NotificationPopup notification={notification} onClose={handleCloseNotification} />}

      <div className="rounded-md border border-sky-400/50 bg-slate-900/80 text-white shadow-lg backdrop-blur">
        <div className="grid grid-cols-4 gap-6 p-6">
          {years.length > 0 && (
            <div className="flex flex-col gap-3">
              <label className="text-xs font-medium opacity-90">
                Year: {years[Math.min(yearIndex, years.length - 1)]}
              </label>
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
            <div className="flex flex-col gap-3">
              <label className="text-xs font-medium opacity-90">
                Month: {months[Math.min(monthIndex, months.length - 1)]}
              </label>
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
          {days.length > 0 && (
            <div className="flex flex-col gap-3">
              <label className="text-xs font-medium opacity-90">Day: {days[Math.min(dayIndex, days.length - 1)]}</label>
              <input
                type="range"
                min={0}
                max={Math.max(days.length - 1, 0)}
                step={1}
                value={dayIndex}
                onChange={(e) => setDayIndex(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/20 accent-cyan-400"
              />
            </div>
          )}
          <div className="flex flex-col gap-3">
            <label className="text-xs font-medium opacity-90">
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
    </>
  )
}
