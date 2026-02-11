import { useEffect, useMemo, useState, useRef } from "react";
import stationsData from "../assets/18_stations_2019-20.json";
import { ChevronDown, Search, Bell, User } from "lucide-react";
import logo2 from "../assets/Logo2.png";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/auth-context";
import BirdStrikeHazardGraph from "./graph";
import BirdRiskVisualization from "./risk";
import Forecasting from "./forecasting";
// Types
export type StationRow = {
  stnCode: string;
  month: string;
  year: number;
  time: string;
  speciesCode: string;
  count: number;
};

type RawRow = {
  ["STN CODE"]: string;
  ["MONTH CODE"]: string;
  TIME: string;
  SPECIES: string;
  NUMBER: number;
  [k: string]: any;
};

type AnimatingBird = {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  species: string;
  speciesName: string;
  count: number;
  color: string;
  letter: string;
};

const STATIONS = [
  "Agra",
  "Ambala",
  "Sirsa",
  "Jammu",
  "Gorakhpur",
  "Pune",
  "Yelahanka",
  "Kalaikunda",
  "Jodhpur",
  "Jamnagar",
  "Sulur",
  "Gwalior",
  "Tezpur",
  "Srinagar",
  "Pathankot",
  "Hindon",
  "Chabua",
  "Car Nicobar",
];

const MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
] as const;

// UPDATED: Match the actual station codes from your dataset
const STATION_CODES_MAP: Record<string, string> = {
  "Car Nicobar": "CARNIC (CAR NICOBAR)",
  "Sulur": "SULUR",
  "Yelahanka": "YELAHANKA",
  "Pathankot": "PATHANKOT",
  "Pune": "PUNE",
  "Kalaikunda": "KALAIKUNDA",
  "Jamnagar": "JAMNAGAR",
  "Jodhpur": "JODHPUR",
  "Gwalior": "GWALIOR",
  "Tezpur": "TEZPUR",
  "Gorakhpur": "GORAKHPUR",
  "Agra": "AGRA",
  "Chabua": "CHABUA",
  "Hindon": "HINDAN",  // Note: Dataset has "HINDAN", not "HINDON"
  "Sirsa": "SIRSA",
  "Ambala": "AMBALA",
  "Jammu": "JAMMU",
  "Srinagar": "SRINAGAR",
};

// Color palette for different species
const SPECIES_COLORS = [
  "#ef4444", // Red
  "#3b82f6", // Blue
  "#10b981", // Green
  "#f59e0b", // Yellow
  "#8b5cf6", // Purple
  "#ec4899", // Pink
  "#14b8a6", // Teal
  "#f97316", // Orange
  "#6366f1", // Indigo
  "#84cc16", // Lime
  "#06b6d4", // Cyan
  "#a855f7", // Violet
  "#ef4444", // Red
  "#3b82f6", // Blue
  "#10b981", // Green
  "#f59e0b", // Yellow
  "#8b5cf6", // Purple
  "#ec4899", // Pink
  "#14b8a6", // Teal
  "#f97316", // Orange
];

// Utility Functions
function parseMonthCode(s: string): { month: string; year: number } {
  const t = (s || "").toUpperCase().replace(/\s+/g, " ").trim();
  const month = MONTHS.find((m) => t.startsWith(m)) ?? t.slice(0, 3);
  const m = t.match(/(\d{2})\s*$/);
  const yy = m ? Number.parseInt(m[1], 10) : Number.NaN;
  const year = !isNaN(yy) ? (yy >= 90 ? 1900 + yy : 2000 + yy) : 0;
  return { month, year };
}

function normalize(raw: RawRow): StationRow | null {
  const stn = (raw["STN CODE"] || "").toString().trim();
  if (!stn) return null;
  const { month, year } = parseMonthCode(raw["MONTH CODE"] || "");
  const time = (raw.TIME || "").toString().trim();
  const speciesCode = (raw.SPECIES || "").toString().trim().toUpperCase();
  const count = Number(raw.NUMBER || 0);
  if (!month || !year || !time || !speciesCode) return null;
  return { stnCode: stn, month, year, time, speciesCode, count };
}

// Station Side Component
interface StationSideProps {
  label: "Takeoff" | "Landing";
  selectedStation: string | null;
  onStationChange: (station: string) => void;
  filteredData: StationRow[];
  yearIndex: number;
  monthIndex: number;
  timeIndex: number;
  onYearChange: (index: number) => void;
  onMonthChange: (index: number) => void;
  onTimeChange: (index: number) => void;
  years: number[];
  months: string[];
  times: string[];
}

function StationSide({
  label,
  selectedStation,
  onStationChange,
  filteredData,
  yearIndex,
  monthIndex,
  timeIndex,
  onYearChange,
  onMonthChange,
  onTimeChange,
  years,
  months,
  times,
}: StationSideProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animatingBirdsRef = useRef<AnimatingBird[]>([]);
  const animationFrameRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Species legend data
  const speciesSummary = useMemo(() => {
    const summary: Record<string, { count: number; color: string; letter: string }> = {};
    
    filteredData.forEach((row) => {
      if (!summary[row.speciesCode]) {
        const speciesIndex = Object.keys(summary).length;
        const color = SPECIES_COLORS[speciesIndex % SPECIES_COLORS.length];
        const letter = row.speciesCode.charAt(0);
        summary[row.speciesCode] = {
          count: 0,
          color,
          letter
        };
      }
      summary[row.speciesCode].count += row.count;
    });
    
    return summary;
  }, [filteredData]);

  // Initialize animated birds
  useEffect(() => {
    if (!selectedStation || !filteredData.length) {
      animatingBirdsRef.current = [];
      return;
    }

    const newBirds: AnimatingBird[] = [];
    let id = 0;
    
    // Get unique species with colors
    const speciesMap: Record<string, { color: string; letter: string }> = {};
    filteredData.forEach((row, index) => {
      if (!speciesMap[row.speciesCode]) {
        const speciesIndex = Object.keys(speciesMap).length;
        speciesMap[row.speciesCode] = {
          color: SPECIES_COLORS[speciesIndex % SPECIES_COLORS.length],
          letter: row.speciesCode.charAt(0)
        };
      }
    });

    // Create birds based on the filtered data
    filteredData.forEach((row) => {
      const speciesInfo = speciesMap[row.speciesCode];
      // Create birds based on count, but limit for performance
      const birdCount = Math.min(Math.max(row.count, 1), Math.min(Math.floor(500 / filteredData.length), 30)); // Dynamic limit
      for (let i = 0; i < birdCount; i++) {
        newBirds.push({
          id: `${label}-${selectedStation}-${row.speciesCode}-${id++}`,
          x: Math.random() * (containerRef.current?.offsetWidth || 500),
          y: Math.random() * 400,
          vx: (Math.random() - 0.5) * 0.8, // Slower movement
          vy: (Math.random() - 0.5) * 0.8, // Slower movement
          species: row.speciesCode,
          speciesName: row.speciesCode,
          count: row.count,
          color: speciesInfo.color,
          letter: speciesInfo.letter
        });
      }
    });

    animatingBirdsRef.current = newBirds;
    console.log(`[${label}] Created ${newBirds.length} birds from ${filteredData.length} records`);
  }, [selectedStation, filteredData, label]);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas size to match container
    const updateCanvasSize = () => {
      if (containerRef.current) {
        canvas.width = containerRef.current.offsetWidth;
        canvas.height = containerRef.current.offsetHeight;
      }
    };

    updateCanvasSize();

    const animate = () => {
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Update and draw birds
      animatingBirdsRef.current.forEach((bird) => {
        // Update position (slower movement)
        bird.x += bird.vx * 0.7;
        bird.y += bird.vy * 0.7;

        // Bounce off walls with dampening
        if (bird.x <= 0 || bird.x >= canvas.width) {
          bird.vx *= -0.9; // Dampen on bounce
          bird.x = Math.max(10, Math.min(canvas.width - 10, bird.x));
        }
        if (bird.y <= 0 || bird.y >= canvas.height) {
          bird.vy *= -0.9; // Dampen on bounce
          bird.y = Math.max(10, Math.min(canvas.height - 10, bird.y));
        }

        // Keep within bounds
        bird.x = Math.max(15, Math.min(canvas.width - 15, bird.x));
        bird.y = Math.max(15, Math.min(canvas.height - 15, bird.y));

        // Draw bird as a circular particle with species-specific color
        ctx.fillStyle = bird.color;
        ctx.beginPath();
        ctx.arc(bird.x, bird.y, 14, 0, Math.PI * 2); // Larger circle
        ctx.fill();

        // Draw white border
        ctx.strokeStyle = "white";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw species letter
        ctx.fillStyle = "white";
        ctx.font = "bold 12px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(bird.letter, bird.x, bird.y);
      });

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    if (animatingBirdsRef.current.length > 0) {
      animate();
    }

    const handleResize = () => {
      updateCanvasSize();
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [filteredData.length]);

  const getStationImageName = (station: string): string => {
    return station.toLowerCase().replace(/\s+/g, "_");
  };

  return (
    <div className="flex flex-1 flex-col gap-4 rounded-lg border border-slate-300 bg-white p-6 shadow-md">
      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-bold text-slate-800">{label} Location</h2>

        {/* Station Dropdown */}
        <select
          value={selectedStation || ""}
          onChange={(e) => onStationChange(e.target.value)}
          className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-slate-800 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
        >
          <option value="">Select {label} Station</option>
          {STATIONS.map((station) => (
            <option key={station} value={station}>
              {station}
            </option>
          ))}
        </select>
      </div>

      {/* Station Image Container */}
      {selectedStation && (
        <div 
          ref={containerRef}
          className="relative w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
          style={{ height: "400px" }}
        >
          {/* Background Image */}
          <img
            src={`/src/assets/${getStationImageName(selectedStation)}.png`}
            alt={`${selectedStation} Airbase`}
            className="h-full w-full object-cover"
            onError={(e) => {
              console.warn(
                `[${label}] Image not found for ${selectedStation}. Using placeholder.`
              );
              // Create a colored placeholder
              const target = e.target as HTMLImageElement;
              target.style.backgroundColor = "#e5e7eb";
              target.style.display = "flex";
              target.style.alignItems = "center";
              target.style.justifyContent = "center";
              target.innerHTML = `<div class="text-slate-600 font-bold text-xl">${selectedStation}</div>`;
            }}
          />

          {/* Bird Animation Canvas Overlay */}
          {filteredData.length > 0 && (
            <canvas
              ref={canvasRef}
              className="absolute inset-0 h-full w-full"
            />
          )}

          {/* Data Overlay */}
          {selectedStation && (
            <div className="absolute bottom-4 left-4 right-4 bg-black/70 text-white p-3 rounded-lg">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm font-semibold">
                    {filteredData.length > 0 
                      ? `${filteredData.reduce((acc, r) => acc + r.count, 0)} birds detected` 
                      : "No data for selected filters"}
                  </p>
                  <p className="text-xs">
                    {filteredData.length > 0 ? `${filteredData.length} species` : "Select filters"}
                  </p>
                </div>
                <div className="text-right">
                  {years.length > 0 && months.length > 0 && times.length > 0 && (
                    <p className="text-xs">
                      {years[Math.min(yearIndex, years.length - 1)]} | 
                      {months[Math.min(monthIndex, months.length - 1)]} | 
                      {times[Math.min(timeIndex, times.length - 1)]}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {!selectedStation && (
        <div className="flex h-96 items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50">
          <p className="text-center text-slate-500">
            Select a {label.toLowerCase()} station to view image
          </p>
        </div>
      )}

      {/* Sliders - Only show when station is selected */}
      {selectedStation && (
        <div className="flex flex-col gap-4 rounded-lg bg-slate-50 p-4">
          {years.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-slate-700">
                  Year
                </label>
                <span className="text-sm font-bold text-slate-800">
                  {years[Math.min(yearIndex, years.length - 1)]}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(years.length - 1, 0)}
                step={1}
                value={yearIndex}
                onChange={(e) => onYearChange(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-300 accent-blue-600"
              />
              <div className="flex justify-between text-xs text-slate-500">
                <span>{years[0]}</span>
                <span>{years[years.length - 1]}</span>
              </div>
            </div>
          )}

          {months.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-slate-700">
                  Month
                </label>
                <span className="text-sm font-bold text-slate-800">
                  {months[Math.min(monthIndex, months.length - 1)]}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(months.length - 1, 0)}
                step={1}
                value={monthIndex}
                onChange={(e) => onMonthChange(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-300 accent-blue-600"
              />
              <div className="flex justify-between text-xs text-slate-500">
                <span>{months[0]}</span>
                <span>{months[months.length - 1]}</span>
              </div>
            </div>
          )}

          {times.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-slate-700">
                  Time
                </label>
                <span className="text-sm font-bold text-slate-800">
                  {times[Math.min(timeIndex, times.length - 1)]}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(times.length - 1, 0)}
                step={1}
                value={timeIndex}
                onChange={(e) => onTimeChange(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-300 accent-blue-600"
              />
              <div className="flex justify-between text-xs text-slate-500">
                <span>{times[0]}</span>
                <span>{times[times.length - 1]}</span>
              </div>
            </div>
          )}

          {/* Data Summary with Species Legend */}
          <div className="mt-2 rounded bg-white p-4 border border-slate-200">
            {/* <p className="font-medium text-slate-800 mb-3">Data Summary</p> */}
            {/* <div className="grid grid-cols-2 gap-3 text-sm mb-3">
              <div>
                <p className="text-slate-600">Total Birds:</p>
                <p className="font-bold text-blue-600 text-lg">
                  {filteredData.reduce((acc, r) => acc + r.count, 0)}
                </p>
              </div>
              <div>
                <p className="text-slate-600">Species Count:</p>
                <p className="font-bold text-blue-600 text-lg">{filteredData.length}</p>
              </div>
              {years.length > 0 && (
                <div>
                  <p className="text-slate-600">Current Year:</p>
                  <p className="font-bold text-slate-800">
                    {years[Math.min(yearIndex, years.length - 1)]}
                  </p>
                </div>
              )}
              {months.length > 0 && (
                <div>
                  <p className="text-slate-600">Current Month:</p>
                  <p className="font-bold text-slate-800">
                    {months[Math.min(monthIndex, months.length - 1)]}
                  </p>
                </div>
              )}
            </div> */}
            
            {/* Species Legend Box */}
            {Object.keys(speciesSummary).length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-200">
                <p className="font-medium text-slate-800 mb-2">Species Distribution:</p>
                <div className="max-h-32 overflow-y-auto pr-2">
                  {Object.entries(speciesSummary).map(([species, data]) => (
                    <div key={species} className="flex items-center justify-between mb-2 p-2 hover:bg-slate-50 rounded">
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold border-2 border-white shadow-sm"
                          style={{ backgroundColor: data.color }}
                        >
                          {data.letter}
                        </div>
                        <span className="text-sm text-slate-700 truncate max-w-[120px]">{species}</span>
                      </div>
                      <span className="text-sm font-bold text-slate-800">{data.count} birds</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  Each colored circle represents a species. Letter shows first character of species code.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Main Base Component
export default function Base() {
  const [allData, setAllData] = useState<StationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const { user, logout } = useAuth();
  
  // Takeoff state
  const [takeoffStation, setTakeoffStation] = useState<string | null>(null);
  const [takeoffYearIndex, setTakeoffYearIndex] = useState(0);
  const [takeoffMonthIndex, setTakeoffMonthIndex] = useState(0);
  const [takeoffTimeIndex, setTakeoffTimeIndex] = useState(0);

  // Landing state
  const [landingStation, setLandingStation] = useState<string | null>(null);
  const [landingYearIndex, setLandingYearIndex] = useState(0);
  const [landingMonthIndex, setLandingMonthIndex] = useState(0);
  const [landingTimeIndex, setLandingTimeIndex] = useState(0);
  
  const navigate = useNavigate();

  const toggleUserDropdown = () => {
    setShowUserDropdown(!showUserDropdown);
  };

  const closeUserDropdown = () => {
    setShowUserDropdown(false);
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };
  const handleChangeProfilePicture = () => {
    closeUserDropdown()
    console.log("Change profile picture clicked")
  }

  const handleUpdateBatch = () => {
    closeUserDropdown()
    console.log("Update batch clicked")
  }
  // Load station data
  useEffect(() => {
    console.log("[Base] Starting to load station data...");
    try {
      if (stationsData && Array.isArray(stationsData)) {
        console.log("[Base] Raw data loaded, length:", stationsData.length);
        
        const normalized = (stationsData as RawRow[])
          .map(normalize)
          .filter((row): row is StationRow => row !== null);
        
        console.log("[Base] Normalized data:", normalized.length, "records");
        
        // Debug: Show unique station codes
        const uniqueStations = [...new Set(normalized.map(row => row.stnCode))];
        console.log("[Base] Actual station codes in data:", uniqueStations);
        
        // Check what data we have for mapped stations
        Object.entries(STATION_CODES_MAP).forEach(([displayName, dataCode]) => {
          const stationData = normalized.filter(row => row.stnCode === dataCode);
          if (stationData.length > 0) {
            console.log(`[Base] Found ${stationData.length} records for ${displayName} (maps to ${dataCode})`);
            // Show sample data
            if (stationData.length > 0) {
              const sampleSpecies = [...new Set(stationData.slice(0, 5).map(d => d.speciesCode))];
              console.log(`[Base] Sample species for ${displayName}:`, sampleSpecies);
            }
          }
        });
        
        setAllData(normalized);
      } else {
        console.error("[Base] stationsData is not an array:", typeof stationsData);
      }
    } catch (error) {
      console.error("[Base] Error loading station data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Get the actual station code from display name
  const getStationCode = (stationName: string | null): string | null => {
    if (!stationName) return null;
    return STATION_CODES_MAP[stationName] || null;
  };

  // Helper to get filtered data for a station
  const getFilteredData = (
    stationName: string | null,
    yearIndex: number,
    monthIndex: number,
    timeIndex: number,
    years: number[],
    months: string[],
    times: string[]
  ): StationRow[] => {
    const stationCode = getStationCode(stationName);
    
    if (!stationCode || !allData.length) {
      console.log(`[Filter] No valid station code: ${stationName} -> ${stationCode}, data length: ${allData.length}`);
      return [];
    }

    const stationData = allData.filter((r) => r.stnCode === stationCode);
    console.log(`[Filter] Found ${stationData.length} total records for ${stationName} (${stationCode})`);

    if (stationData.length === 0) {
      console.log(`[Filter] No data for station ${stationName} (${stationCode})`);
      return [];
    }

    if (years.length === 0 || months.length === 0 || times.length === 0) {
      console.log(`[Filter] Missing filter values: years=${years.length}, months=${months.length}, times=${times.length}`);
      return [];
    }

    const y = years[Math.min(yearIndex, years.length - 1)];
    const m = months[Math.min(monthIndex, months.length - 1)];
    const t = times[Math.min(timeIndex, times.length - 1)];

    const filtered = stationData.filter(
      (r) => r.year === y && r.month === m && r.time === t && r.count > 0
    );
    
    console.log(`[Filter] Filtered to ${filtered.length} records for ${stationName}: ${y}-${m} ${t}`);
    
    if (filtered.length > 0) {
      console.log(`[Filter] Sample filtered data:`, filtered.slice(0, 3));
    }
    
    return filtered;
  };

  // Helper to get unique sorted values
  const getYears = (stationName: string | null): number[] => {
    const stationCode = getStationCode(stationName);
    
    if (!stationCode || !allData.length) {
      console.log(`[Years] No valid station code: ${stationName} -> ${stationCode}`);
      return [];
    }
    
    const years = Array.from(
      new Set(
        allData
          .filter((r) => r.stnCode === stationCode)
          .map((r) => r.year)
      )
    );
    
    years.sort((a, b) => a - b);
    console.log(`[Years] Available years for ${stationName}:`, years);
    return years;
  };

  const getMonths = (
    stationName: string | null,
    yearIndex: number,
    years: number[]
  ): string[] => {
    const stationCode = getStationCode(stationName);
    
    if (!stationCode || !allData.length || years.length === 0) {
      console.log(`[Months] Missing data: station=${stationName}, code=${stationCode}, data=${allData.length}, years=${years.length}`);
      return [];
    }
    
    const y = years[Math.min(yearIndex, years.length - 1)];
    const months = Array.from(
      new Set(
        allData
          .filter((r) => r.stnCode === stationCode && r.year === y)
          .map((r) => r.month)
      )
    );
    
    months.sort(
      (a, b) => MONTHS.indexOf(a as any) - MONTHS.indexOf(b as any)
    );
    
    console.log(`[Months] Available months for ${stationName} in ${y}:`, months);
    return months;
  };

  const getTimes = (
    stationName: string | null,
    yearIndex: number,
    monthIndex: number,
    years: number[],
    months: string[]
  ): string[] => {
    const stationCode = getStationCode(stationName);
    
    if (!stationCode || !allData.length || years.length === 0) {
      console.log(`[Times] Missing data: station=${stationName}, code=${stationCode}, data=${allData.length}, years=${years.length}`);
      return [];
    }
    
    if (months.length === 0) {
      console.log(`[Times] No months available for ${stationName}`);
      return [];
    }

    const y = years[Math.min(yearIndex, years.length - 1)];
    const m = months[Math.min(monthIndex, months.length - 1)];

    const times = Array.from(
      new Set(
        allData
          .filter(
            (r) =>
              r.stnCode === stationCode &&
              r.year === y &&
              r.month === m
          )
          .map((r) => r.time)
      )
    );
    
    times.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    
    console.log(`[Times] Available times for ${stationName} in ${y}-${m}:`, times);
    return times;
  };

  // Calculate derived values for takeoff
  const takeoffYears = getYears(takeoffStation);
  const takeoffMonths = getMonths(takeoffStation, takeoffYearIndex, takeoffYears);
  const takeoffTimes = getTimes(
    takeoffStation,
    takeoffYearIndex,
    takeoffMonthIndex,
    takeoffYears,
    takeoffMonths
  );
  const takeoffFiltered = getFilteredData(
    takeoffStation,
    takeoffYearIndex,
    takeoffMonthIndex,
    takeoffTimeIndex,
    takeoffYears,
    takeoffMonths,
    takeoffTimes
  );

  // Calculate derived values for landing
  const landingYears = getYears(landingStation);
  const landingMonths = getMonths(landingStation, landingYearIndex, landingYears);
  const landingTimes = getTimes(
    landingStation,
    landingYearIndex,
    landingMonthIndex,
    landingYears,
    landingMonths
  );
  const landingFiltered = getFilteredData(
    landingStation,
    landingYearIndex,
    landingMonthIndex,
    landingTimeIndex,
    landingYears,
    landingMonths,
    landingTimes
  );

  // Reset indices when station changes
  useEffect(() => {
    if (takeoffStation) {
      const newYears = getYears(takeoffStation);
      if (newYears.length > 0) {
        if (takeoffYearIndex >= newYears.length) {
          setTakeoffYearIndex(0);
        }
        // Reset month and time when year changes
        setTakeoffMonthIndex(0);
        setTakeoffTimeIndex(0);
      }
    }
  }, [takeoffStation]);

  useEffect(() => {
    if (takeoffYears.length > 0 && takeoffYearIndex >= takeoffYears.length) {
      setTakeoffYearIndex(Math.max(0, takeoffYears.length - 1));
    }
  }, [takeoffYears, takeoffYearIndex]);

  useEffect(() => {
    if (landingStation) {
      const newYears = getYears(landingStation);
      if (newYears.length > 0) {
        if (landingYearIndex >= newYears.length) {
          setLandingYearIndex(0);
        }
        // Reset month and time when year changes
        setLandingMonthIndex(0);
        setLandingTimeIndex(0);
      }
    }
  }, [landingStation]);

  useEffect(() => {
    if (landingYears.length > 0 && landingYearIndex >= landingYears.length) {
      setLandingYearIndex(Math.max(0, landingYears.length - 1));
    }
  }, [landingYears, landingYearIndex]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-900">
        <div className="text-center">
          <div className="mb-4 h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"></div>
          <p className="text-xl text-white">Loading station data...</p>
          <p className="text-sm text-gray-400 mt-2">191,119 records found</p>
        </div>
      </div>
    );
  }

  return (
    <div className=" bg-gray-100 ">
      {/* Header - RESPONSIVE */}
      <div className="bg-white border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6">
          {/* Search Bar - Full width on mobile, flex on larger screens */}
          <div className="w-full sm:flex-1 sm:max-w-md">
            <div className="relative">
              <Search className="absolute right-3 top-3 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Search alerts, birds, or reports"
                className="w-full pl-10 pr-4 py-2.5 bg-gray-100 rounded text-gray-700 placeholder-gray-500 text-sm font-sans"
              />
            </div>
          </div>

          {/* Right Section - Logo, Bell, User */}
          <div className="flex items-center gap-4 sm:gap-6 ml-auto">
            <div className="w-8 h-8 flex items-center justify-center overflow-hidden">
              <img src={logo2 || "/placeholder.svg"} alt="OmniBirdX Logo" className="w-full h-full object-contain" />
            </div>
            <Bell size={20} className="text-gray-600 h-12 cursor-pointer hover:text-gray-800 flex-shrink-0" />

            {/* USER DROPDOWN */}
            <div className="relative">
              <button
                type="button"
                onClick={toggleUserDropdown}
                className="flex items-center gap-2 bg-blue-600 rounded-full px-3 sm:px-4 py-2 cursor-pointer hover:bg-blue-700 transition-colors flex-shrink-0"
                aria-expanded={showUserDropdown}
                aria-haspopup="true"
              >
                <User size={18} className="text-white" />
                <span className="text-white text-sm font-semibold hidden sm:inline">{user?.name || "User"}</span>
                <ChevronDown size={16} className="text-white" />
              </button>

              {/* USER DROPDOWN MENU */}
              {showUserDropdown && (
                <>
                  {/* Backdrop */}
                  <div className="fixed inset-0 z-40" onClick={closeUserDropdown} aria-hidden="true" />

                  {/* Dropdown Content */}
                  <div className="absolute top-full right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                    <div className="py-1">
                      <button
                        type="button"
                        onClick={handleChangeProfilePicture}
                        className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-gray-50 text-gray-700 transition-colors"
                      >
                        <div>
                          <p className="text-sm font-medium">Change Profile Picture</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={handleUpdateBatch}
                        className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-gray-50 text-gray-700 transition-colors"
                      >
                        <div>
                          <p className="text-sm font-medium">Update Batch</p>
                        </div>
                      </button>

                      <div className="border-t border-gray-100 my-1"></div>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-gray-50 transition-colors"
                      >
                        <div>
                          <p className="text-sm font-medium">Logout</p>
                        </div>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto p-6">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-800 md:text-4xl">
            Bird Migration Tracking
          </h1>
          <p className="mt-2 text-gray-600">
            Compare bird activities between takeoff and landing locations
          </p>
        </div>

        {/* Data Status */}
        {/* <div className="mb-6 rounded-lg bg-blue-50 p-4">
          <p className="text-center text-blue-700">
            Loaded {allData.length.toLocaleString()} bird observation records from 18 stations
          </p>
          <p className="text-center text-sm text-blue-600 mt-1">
            Each colored circle represents a different bird species with its first letter
          </p>
        </div> */}

        {/* Main Layout */}
        <div className="flex flex-col gap-6 lg:flex-row">
          {/* Takeoff Section */}
          <StationSide
            label="Takeoff"
            selectedStation={takeoffStation}
            onStationChange={setTakeoffStation}
            filteredData={takeoffFiltered}
            yearIndex={takeoffYearIndex}
            monthIndex={takeoffMonthIndex}
            timeIndex={takeoffTimeIndex}
            onYearChange={setTakeoffYearIndex}
            onMonthChange={setTakeoffMonthIndex}
            onTimeChange={setTakeoffTimeIndex}
            years={takeoffYears}
            months={takeoffMonths}
            times={takeoffTimes}
          />

          {/* VS Divider */}
          <div className="flex items-center justify-center">
            <div className="rounded-full border-4 border-white bg-slate-700 px-4 py-3 text-xl font-bold text-white md:px-6 md:py-4 md:text-2xl">
              
            </div>
          </div>

          {/* Landing Section */}
          <StationSide
            label="Landing"
            selectedStation={landingStation}
            onStationChange={setLandingStation}
            filteredData={landingFiltered}
            yearIndex={landingYearIndex}
            monthIndex={landingMonthIndex}
            timeIndex={landingTimeIndex}
            onYearChange={setLandingYearIndex}
            onMonthChange={setLandingMonthIndex}
            onTimeChange={setLandingTimeIndex}
            years={landingYears}
            months={landingMonths}
            times={landingTimes}
          />
        </div>
       <div className="mt-10"></div>
        <BirdRiskVisualization/>
        <div className="mt-10"> </div>
        

        {/* Legend Explanation */}
        {/* <div className="mt-8 rounded-lg bg-gradient-to-r from-blue-50 to-green-50 p-4 border border-blue-200">
          <h3 className="mb-3 font-bold text-gray-800">Visualization Legend:</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-700 mb-2">
                <span className="font-bold">Colored Circles:</span> Each color represents a different bird species
              </p>
              <p className="text-sm text-gray-700 mb-2">
                <span className="font-bold">Letter inside circle:</span> First character of the species code
              </p>
              <p className="text-sm text-gray-700">
                <span className="font-bold">Movement:</span> Birds move slowly and continuously in random directions
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-700 mb-2">
                <span className="font-bold">Species Legend Box:</span> Shows all detected species with their counts
              </p>
              <p className="text-sm text-gray-700 mb-2">
                <span className="font-bold">Data Summary:</span> Shows total birds and species count for selected filters
              </p>
              <p className="text-sm text-gray-700">
                <span className="font-bold">Use Sliders:</span> Adjust Year, Month, and Time to see different data
              </p>
            </div>
          </div>
        </div> */}
      </div>
    </div>
  );
}