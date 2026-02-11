"use client"

import type { WeatherRecord } from "@/lib/weather-loader"

interface WeatherLegendProps {
  weather: WeatherRecord | null
  isDataReplicated: boolean
}

export default function WeatherLegend({ weather, isDataReplicated }: WeatherLegendProps) {
  if (!weather) return null

  const visibility = Number.parseInt(weather.visibility || "0", 10)
  const visibilityKm = visibility / 1000
  const rainfall = Number.parseFloat(weather.rainfall || "0")
  const temp = Number.parseFloat(weather.temp || "0")
  const windSpeed = Number.parseInt(weather.speed || "0", 10)

  return (
    <div className="pointer-events-auto absolute bottom-3 left-3 z-[1100]">
      <div className="rounded-md border border-amber-400/50 bg-slate-900/80 text-white shadow-lg backdrop-blur px-3 py-2 min-w-[280px]">
        <div className="mb-2 text-xs text-amber-200 font-semibold">
          Weather Data • {weather.month}/{weather.day}/{weather.year} • {weather.time}
          {isDataReplicated && weather.year !== "2018" && weather.year !== "2019" && (
            <span className="ml-1 text-amber-300 text-[10px]">(2019 data replicated)</span>
          )}
        </div>

        <div className="space-y-1.5 text-xs">
          {/* Visibility */}
          <div className="flex items-center justify-between">
            <span className="text-amber-100">Visibility:</span>
            <span className="text-white font-medium">{visibilityKm.toFixed(1)} km</span>
          </div>

          {/* Rainfall */}
          <div className="flex items-center justify-between">
            <span className="text-amber-100">Rainfall:</span>
            <span className={`font-medium ${rainfall > 0 ? "text-blue-300" : "text-white"}`}>
              {rainfall.toFixed(1)} mm
            </span>
          </div>

          {/* Temperature */}
          <div className="flex items-center justify-between">
            <span className="text-amber-100">Temperature:</span>
            <span className="text-white font-medium">{temp.toFixed(1)}°C</span>
          </div>

          {/* Wind Speed */}
          <div className="flex items-center justify-between">
            <span className="text-amber-100">Wind Speed:</span>
            <span className="text-white font-medium">{windSpeed} knots</span>
          </div>

          {/* Wind Direction */}
          <div className="flex items-center justify-between">
            <span className="text-amber-100">Wind Dir:</span>
            <span className="text-white font-medium">{weather.windDir}</span>
          </div>

          {/* Weather Condition */}
          <div className="flex items-center justify-between">
            <span className="text-amber-100">Condition:</span>
            <span className="text-white font-medium">{weather.wx || "Clear"}</span>
          </div>

          {/* Cloud Amount */}
          <div className="flex items-center justify-between">
            <span className="text-amber-100">Cloud Cover:</span>
            <span className="text-white font-medium">{weather.cloudAmount}/9</span>
          </div>

          {/* QNH */}
          <div className="flex items-center justify-between">
            <span className="text-amber-100">QNH:</span>
            <span className="text-white font-medium">{weather.qnh} mb</span>
          </div>
        </div>

        {isDataReplicated && weather.year !== "2018" && weather.year !== "2019" && (
          <div className="mt-2 pt-2 border-t border-amber-400/30 text-[10px] text-amber-300">
            ⚠ Weather data for {weather.year} not available. Showing 2019 data.
          </div>
        )}
      </div>
    </div>
  )
}
