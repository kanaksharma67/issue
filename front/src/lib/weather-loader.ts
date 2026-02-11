export type WeatherRecord = {
  stn: string
  day: string
  month: string
  year: string
  time: string
  windDir: string
  speed: string
  visibility: string
  wx: string
  cloudAmount: string
  clouds: string
  temp: string
  qnh: string
  rainfall: string
  trend: string
}

type RawWeatherRecord = {
  STN: string
  DAY: string
  MONTH: string
  YEAR: string
  TIME: string
  "WIND DIR": string
  SPEED: string
  VISIBILITY: string
  WX: string
  "CLOUD AMOUNT": string
  CLOUDS: string
  TEMP: string
  QNH: string
  RAINFALL: string
  TREND: string
}

function normalizeWeather(raw: RawWeatherRecord): WeatherRecord {
  return {
    stn: (raw.STN || "").toString().trim().toUpperCase(),
    day: (raw.DAY || "").toString().trim(),
    month: (raw.MONTH || "").toString().trim(),
    year: (raw.YEAR || "").toString().trim(),
    time: (raw.TIME || "").toString().trim(),
    windDir: (raw["WIND DIR"] || "").toString().trim(),
    speed: (raw.SPEED || "").toString().trim(),
    visibility: (raw.VISIBILITY || "").toString().trim(),
    wx: (raw.WX || "").toString().trim(),
    cloudAmount: (raw["CLOUD AMOUNT"] || "").toString().trim(),
    clouds: (raw.CLOUDS || "").toString().trim(),
    temp: (raw.TEMP || "").toString().trim(),
    qnh: (raw.QNH || "").toString().trim(),
    rainfall: (raw.RAINFALL || "").toString().trim(),
    trend: (raw.TREND || "").toString().trim(),
  }
}

import weatherDataJson from "../assets/weather_data.json"

export async function loadWeatherData(): Promise<WeatherRecord[]> {
  try {
    console.log("[v0] Loading weather data from assets")
    if (!weatherDataJson || typeof weatherDataJson !== 'object') {
      console.warn("[v0] Weather data is not loaded")
      return []
    }
    const rawData = Array.isArray(weatherDataJson) ? (weatherDataJson as RawWeatherRecord[]) : []
    console.log("[v0] Raw weather records loaded:", rawData.length)

    const normalized = rawData.map(normalizeWeather)

    // Extract available years from data
    const availableYears = new Set(normalized.map((r) => r.year))
    console.log("[v0] Available weather years:", Array.from(availableYears).sort())

    // Get 2019 data as template for missing years
    const data2019 = normalized.filter((r) => r.year === "2019")
    console.log("[v0] 2019 weather records found:", data2019.length)

    // For years 2020-2026, replicate 2019 data
    const replicatedData: WeatherRecord[] = [...normalized]
    const yearsToReplicate = ["2020", "2021", "2022", "2023", "2024", "2025", "2026"]

    for (const year of yearsToReplicate) {
      if (!availableYears.has(year)) {
        const replicatedRecords = data2019.map((record) => ({
          ...record,
          year,
        }))
        replicatedData.push(...replicatedRecords)
        console.log(`[v0] Replicated 2019 data for year ${year}: ${replicatedRecords.length} records`)
      }
    }

    console.log("[v0] Total weather records after replication:", replicatedData.length)
    return replicatedData
  } catch (error) {
    console.error("[v0] Error loading weather data:", error)
    return []
  }
}

export function getWeatherForDateTime(
  records: WeatherRecord[],
  year: string,
  month: string,
  day: string,
  time: string,
  station = "AGRA",
): WeatherRecord | null {
  const record = records.find(
    (r) => r.stn === station && r.year === year && r.month === month && r.day === day && r.time === time,
  )
  return record || null
}

export function getWeatherForDateTimeRange(
  records: WeatherRecord[],
  year: string,
  month: string,
  day: string,
  station = "AGRA",
): WeatherRecord[] {
  return records.filter((r) => r.stn === station && r.year === year && r.month === month && r.day === day)
}
