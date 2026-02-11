"use client"

import { useEffect, useRef, useState } from "react"
import L from "leaflet"
import gridmapGeoJSON from "../assets/gridmap.geojson?url"

interface GridBox {
  id: string
  coordinates: [number, number][]
}

interface MapProps {
  onGridSelect: (gridId: string) => void
}

export default function MapComponent({ onGridSelect }: MapProps) {
  const mapRef = useRef<L.Map | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [gridData, setGridData] = useState<GridBox[]>([])
  const [selectedGrids, setSelectedGrids] = useState<Set<string>>(new Set())
  const drawnItemsRef = useRef<L.FeatureGroup | null>(null)

  // Fixed map settings
  const ZOOM = 15
  const CENTER: [number, number] = [27.18, 78.01] // Agra coordinates

  useEffect(() => {
    fetch(gridmapGeoJSON)
      .then((response) => response.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setGridData(data)
        } else {
          console.warn("[v0] Grid data is not an array")
          setGridData([])
        }
      })
      .catch((error) => {
        console.log("[v0] Error loading grid data:", error)
        setGridData([])
      })
  }, [])

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    // Create map instance
    const map = L.map(containerRef.current).setView(CENTER, ZOOM)

    // Disable zoom controls
    map.scrollWheelZoom.disable()
    map.doubleClickZoom.disable()
    map.touchZoom.disable()
    map.keyboard.disable()

    L.tileLayer("/IndiaMap/{z}/{x}/{y}.png", {
      minZoom: ZOOM,
      maxZoom: ZOOM,
      tms: false,
      attribution: "",
    }).addTo(map)

    // Create feature group for grid boxes
    const drawnItems = L.featureGroup()
    drawnItems.addTo(map)
    drawnItemsRef.current = drawnItems

    // Set fixed view
    map.setMaxBounds(map.getBounds())

    mapRef.current = map

    return () => {
      // Cleanup
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (!mapRef.current || !drawnItemsRef.current) return

    // Clear existing layers
    drawnItemsRef.current.clearLayers()

    gridData.forEach((gridBox) => {
      if (!gridBox.coordinates || gridBox.coordinates.length === 0) return

      // Convert coordinates to Leaflet format
      const latlngs = gridBox.coordinates.map(([lon, lat]) => [lat, lon] as [number, number])

      // Create polygon
      const polygon = L.polygon(latlngs, {
        color: "#EF4444",
        weight: 1.5,
        fillColor: selectedGrids.has(gridBox.id) ? "#ffa500" : "#FBF124",
        fillOpacity: selectedGrids.has(gridBox.id) ? 0.5 : 0.3,
      })

      // Add click handler
      polygon.on("click", () => {
        const newSelected = new Set(selectedGrids)
        if (newSelected.has(gridBox.id)) {
          newSelected.delete(gridBox.id)
        } else {
          newSelected.add(gridBox.id)
        }
        setSelectedGrids(newSelected)
        onGridSelect(gridBox.id)
      })

      drawnItemsRef.current?.addLayer(polygon)
    })
  }, [gridData, selectedGrids, onGridSelect])

  return <div ref={containerRef} className="w-full h-full" style={{ minHeight: "400px", position: "relative" }} />
}
