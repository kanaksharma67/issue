"use client"

import { Marker, Tooltip } from "react-leaflet"
import L from "leaflet"

type MapIconProps = {
  coords: [number, number]
  label?: string
}

const redDotIcon = L.divIcon({
  className: "custom-red-dot",
  html: '<div style="width:14px;height:14px;background:#dc2626;border:2px solid #ffffff;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,0.35)"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
})

export default function MapIcon({ coords, label }: MapIconProps) {
  return (
    <Marker position={coords} icon={redDotIcon}>
      {label ? (
        <Tooltip direction="top" opacity={0.95}>
          <div>
            <strong>{label}</strong>
            <br />
            Lat: {coords[0].toFixed(3)}, Lng: {coords[1].toFixed(3)}
          </div>
        </Tooltip>
      ) : null}
    </Marker>
  )
}
