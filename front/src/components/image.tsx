"use client"

import { useState } from "react"
import mapImage from "../assets/map.png"

const ROWS = 7
const COLS = 17

interface Props {
  onGridSelect?: (selectedGrids: string[]) => void
}

const highlighted = ["A2", "C6", "D5", "E10"]

export default function AirportGrid({ onGridSelect }: Props) {
  const [selectedGrids, setSelectedGrids] = useState<string[]>([])

  const gridCells: string[] = []

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const id = String.fromCharCode(65 + r) + (c + 1)
      gridCells.push(id)
    }
  }

  const handleGridClick = (id: string) => {
    setSelectedGrids((prev) => {
      const updated = prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
      onGridSelect && onGridSelect(updated)
      return updated
    })
  }

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        maxWidth: "1200px",
        margin: "auto",
        height: "100%",
      }}
    >
      <img
        src={mapImage}
        alt="Airport Map"
        style={{
          width: "100%",
          height: "100%",
          objectFit: "contain",
          borderRadius: "10px",
        }}
      />

      <div
        style={{
          position: "absolute",
          top: "8%",
          left: "3%",
          right: "3%",
          bottom: "6%",
          display: "grid",
          gridTemplateColumns: `repeat(${COLS}, 1fr)`,
          gridTemplateRows: `repeat(${ROWS}, 1fr)`,
        }}
      >
        {gridCells.map((id) => {
          const isSelected = selectedGrids.includes(id)
          return (
            <div
              key={id}
              style={{
                border: "1.8px solid red",
                position: "relative",
                cursor: "pointer",
                backgroundColor: isSelected ? "rgba(255, 255, 0, 0.6)" : "transparent",
                transition: "background-color 0.2s",
              }}
              onClick={() => handleGridClick(id)}
            >
              <span
                style={{
                  position: "absolute",
                  top: "3px",
                  left: "3px",
                  color: "yellow",
                  fontWeight: "bold",
                  fontSize: "0.8rem",
                  textShadow: "0 0 4px black",
                }}
              >
                {id}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
