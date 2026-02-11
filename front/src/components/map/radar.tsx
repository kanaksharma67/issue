"use client"

import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet"
import L from "leaflet"
import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import "leaflet/dist/leaflet.css"
import radar1ImgSrc from "../../assets/species/radar1.png"
import radar2ImgSrc from "../../assets/species/radar2.png"
import radarIconSrc from "../../assets/species/radar-icon.jpg"
import afsStationsGeoJSON from "../../assets/afs_stations.geojson?url"

interface Species {
  x: number
  y: number
  vx: number
  vy: number
  type: "radar1" | "radar2"
}
interface Station {
  name: string
  coordinates: [number, number]
}

// ✅ Component to handle zooming on click
function StationMarker({
  station,
  icon,
  onSelect,
}: {
  station: Station
  icon: L.Icon
  onSelect: (name: string) => void
}) {
  const map = useMap()

  const handleClick = () => {
    // Smooth zoom-in animation
    map.flyTo(station.coordinates, 15, {
      animate: true,
      duration: 1.5, // seconds
    })

    // Trigger bird animation logic
    onSelect(station.name)
  }

  return (
    <Marker position={station.coordinates} icon={icon} eventHandlers={{ click: handleClick }}>
      <Popup>{station.name}</Popup>
    </Marker>
  )
}

export default function RadarVisualization() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const navigate = useNavigate()

  const [stations, setStations] = useState<Station[]>([])
  const [showBirds, setShowBirds] = useState(false)
  const [isRadarMode, setIsRadarMode] = useState(true)

  useEffect(() => {
    fetch(afsStationsGeoJSON)
      .then((res) => res.json())
      .then((data) => {
        const loadedStations: Station[] = data.features.map((f: any) => ({
          name: f.properties.Name,
          coordinates: [f.geometry.coordinates[1], f.geometry.coordinates[0]], // lat,lng
        }))
        setStations(loadedStations)
      })
      .catch((error) => {
        console.error("Error loading stations:", error)
      })
  }, [])

  const handleToggle = () => {
    const newMode = !isRadarMode
    setIsRadarMode(newMode)

    if (newMode === false) {
      // Switching to Live view, navigate to home
      navigate("/map")
    }
  }

  // Bird animation
  useEffect(() => {
    if (!showBirds) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const screenWidth = window.innerWidth
    const screenHeight = window.innerHeight
    canvas.width = screenWidth
    canvas.height = screenHeight

    const birds: Species[] = []
    const radar1Img = new Image()
    radar1Img.src = radar1ImgSrc
    const radar2Img = new Image()
    radar2Img.src = radar2ImgSrc

    for (let i = 0; i < 100; i++)
      birds.push({
        x: Math.random() * screenWidth,
        y: Math.random() * screenHeight,
        vx: (Math.random() - 0.5) * 0.15,
        vy: (Math.random() - 0.5) * 0.15,
        type: i < 100 ? "radar1" : "radar2",
      })

    let animationId: number
    const animate = () => {
      ctx.clearRect(0, 0, screenWidth, screenHeight)
      birds.forEach((b) => {
        b.x += b.vx
        b.y += b.vy
        if (b.x < 0 || b.x > screenWidth) b.vx *= -1
        if (b.y < 0 || b.y > screenHeight) b.vy *= -1
        const img = b.type === "radar1" ? radar1Img : radar2Img
        ctx.drawImage(img, b.x - 8, b.y - 8, 16, 16)
      })
      animationId = requestAnimationFrame(animate)
    }
    animate()
    return () => cancelAnimationFrame(animationId)
  }, [showBirds])

  // Simple radar dot icon
  const radarIcon = new L.Icon({
    iconUrl: radarIconSrc,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  })

  return (
    <div className="w-full h-screen relative overflow-hidden">
      <MapContainer
        center={[20.5937, 78.9629]}
        zoom={5}
        className="w-full h-full"
        style={{ filter: "grayscale(50%) brightness(0.6) contrast(1.1)" }}
      >
        <TileLayer url="https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png" attribution="" />

        {stations.map((station, idx) => (
          <StationMarker
            key={idx}
            station={station}
            icon={radarIcon}
            onSelect={(name) => setShowBirds(name === "Agra Airport")}
          />
        ))}
      </MapContainer>

      {showBirds && <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-20" />}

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
  )
}
