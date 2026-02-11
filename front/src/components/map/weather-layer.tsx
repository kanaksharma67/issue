"use client"

import { useEffect, useState } from "react"
import { useMap } from "react-leaflet"
import L from "leaflet"
import type { WeatherRecord } from "@/lib/weather-loader"

interface WeatherLayerProps {
  weather: WeatherRecord | null
  gridCorners: Record<string, [number, number]> // cell name -> corner coordinate
  isVisible: boolean
}

export default function WeatherLayer({ weather, gridCorners, isVisible }: WeatherLayerProps) {
  const map = useMap()
  const [layerGroup, setLayerGroup] = useState<L.LayerGroup | null>(null)

  useEffect(() => {
    if (!map || !isVisible || !weather) {
      if (layerGroup) {
        map.removeLayer(layerGroup)
        setLayerGroup(null)
      }
      return
    }

    // Create a new layer group for weather visualization
    const group = L.layerGroup()

    // Parse visibility (in meters, convert to km)
    const visibilityMeters = Number.parseInt(weather.visibility || "0", 10)
    const visibilityKm = visibilityMeters / 1000

    // Get Agra grid corner (OL - outer left, typically northwest corner)
    const agraCorner = gridCorners["OL"]
    if (!agraCorner) {
      console.warn("[v0] Agra grid corner not found")
      return
    }

    const [lat, lng] = agraCorner

    // 1. Add visibility icon at grid corner
    if (visibilityKm > 0) {
      const visibilityIcon = L.divIcon({
        className: "weather-visibility-icon",
        html: `
          <div style="
            position: relative;
            width: 32px;
            height: 32px;
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="#60a5fa" stroke="#0ea5e9" strokeWidth="2">
              <circle cx="16" cy="16" r="8" fill="none" />
              <circle cx="16" cy="16" r="3" fill="#0ea5e9" />
              <path d="M 16 2 Q 24 8 24 16 Q 24 24 16 30 Q 8 24 8 16 Q 8 8 16 2" fill="none" stroke="#0ea5e9" strokeWidth="1.5" opacity="0.6" />
            </svg>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -16],
      })

      const marker = L.marker([lat, lng], { icon: visibilityIcon })
      marker.bindPopup(`
        <div style="font-size: 12px;">
          <strong>Visibility</strong><br/>
          ${visibilityKm.toFixed(1)} km
        </div>
      `)
      marker.addTo(group)
    }

    // 2. Add visibility blur circle (blurred area extending from corner)
    if (visibilityKm > 0) {
      // Convert km to approximate map units (rough approximation)
      const radiusInDegrees = visibilityKm / 111 // 1 degree ≈ 111 km

      // Create a circle with blur effect
      const circle = L.circle([lat, lng], {
        radius: radiusInDegrees * 111000, // convert back to meters for Leaflet
        color: "#0ea5e9",
        weight: 2,
        opacity: 0.3,
        fillColor: "#0ea5e9",
        fillOpacity: 0.08,
        dashArray: "5, 5",
      })
      circle.addTo(group)

      // Add a blurred overlay effect using SVG filter
      const svgOverlay = L.divIcon({
        className: "weather-visibility-blur",
        html: `
          <svg style="position: absolute; width: 100%; height: 100%; pointer-events: none;">
            <defs>
              <filter id="visibility-blur">
                <feGaussianBlur in="SourceGraphic" stdDeviation="3" />
              </filter>
            </defs>
          </svg>
        `,
        iconSize: [0, 0],
      })
    }

    // 3. Add rainfall icon and animation if rainfall > 0
    const rainfall = Number.parseFloat(weather.rainfall || "0")
    if (rainfall > 0) {
      const rainIcon = L.divIcon({
        className: "weather-rain-icon",
        html: `
          <div style="
            position: relative;
            width: 40px;
            height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
            animation: rainDrop 1.5s ease-in-out infinite;
          ">
            <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" fill="#3b82f6" stroke="#1e40af" strokeWidth="1.5">
              <!-- Cloud -->
              <path d="M 8 20 Q 8 12 14 10 Q 16 6 20 6 Q 24 6 26 10 Q 32 12 32 20 Z" fill="#3b82f6" opacity="0.8" />
              <!-- Rain drops -->
              <line x1="12" y1="24" x2="10" y2="32" stroke="#1e40af" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
              <line x1="20" y1="24" x2="18" y2="32" stroke="#1e40af" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
              <line x1="28" y1="24" x2="26" y2="32" stroke="#1e40af" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
            </svg>
          </div>
          <style>
            @keyframes rainDrop {
              0%, 100% { transform: translateY(0px); opacity: 1; }
              50% { transform: translateY(4px); opacity: 0.6; }
            }
          </style>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
        popupAnchor: [0, -20],
      })

      // Offset rain icon slightly from visibility icon
      const rainLat = lat + 0.01
      const rainLng = lng + 0.01
      const rainMarker = L.marker([rainLat, rainLng], { icon: rainIcon })
      rainMarker.bindPopup(`
        <div style="font-size: 12px;">
          <strong>Rainfall</strong><br/>
          ${rainfall.toFixed(1)} mm
        </div>
      `)
      rainMarker.addTo(group)
    }

    // Add the layer group to the map
    group.addTo(map)
    setLayerGroup(group)

    return () => {
      if (group) {
        map.removeLayer(group)
      }
    }
  }, [map, weather, gridCorners, isVisible, layerGroup])

  return null
}
