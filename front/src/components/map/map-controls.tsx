"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useMap } from "react-leaflet"
import { Compass } from "lucide-react"

export default function MapControls() {
  const map = useMap()
  const [zoom, setZoom] = useState(map.getZoom())
  const minZoom = 3
  const maxZoom = 18

  useEffect(() => {
    const onZoom = () => setZoom(map.getZoom())
    map.on("zoomend", onZoom)
    return () => {
      map.off("zoomend", onZoom)
    }
  }, [map])

  const handleZoomIn = () => map.setZoom(Math.min(zoom + 1, maxZoom))
  const handleZoomOut = () => map.setZoom(Math.max(zoom - 1, minZoom))
  const handleSlider = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value)
    setZoom(next)
    map.setZoom(next)
  }

  return (<>
   
    <div className="pointer-events-auto absolute right-2 top-2 z-[1000]">

      {/* Compass (Leaflet doesn't rotate by default; shows cardinal reference) */}
      <div className="panel flex h-12 w-12  bg-white rounded-xl items-center justify-center p-0">
        <Compass className="h-5 w-5 text-gray-700 " aria-hidden="true" />
        <span className="sr-only">Compass</span>
      </div>
    </div>
    </>
  )
}
