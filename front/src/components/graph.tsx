"use client"

import React, { useState, useEffect, useMemo } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Loader2, Calendar, AlertCircle } from 'lucide-react'

interface BirdRecord {
  Time: string
  Species: string
  "No Of Birds": string
  Place: string
  Factor: string
  Height: string
  YEAR: string
  MONTH: string
  DAY: string | number  // Can be string or number
  LOCATION: string
}

interface HazardDataPoint {
  time: string
  totalWingspanDensity: number
  hazardLevel: 'Safe' | 'Moderate' | 'Hazardous' | 'Critical'
  birdCount: number
  speciesCount: number
  timeStart: string
  timeEnd: string
}

// WINGSPAN DATA INCLUDED DIRECTLY IN THE FILE
const birdWingspanData = [
  { name: "Alexandrine Parakeet", wingspan: 58 },
  { name: "Ashy Prinia", wingspan: 15 },
  { name: "Ashy-crowned Sparrow Lark", wingspan: 32 },
  { name: "Asian Koel", wingspan: 43 },
  { name: "Asian Palm Swift", wingspan: 34 },
  { name: "Bank Myna", wingspan: 38 },
  { name: "Barn Owl", wingspan: 88 },
  { name: "Barn Swallow", wingspan: 34 },
  { name: "Black Drongo", wingspan: 41 },
  { name: "Black Ibis", wingspan: 128 },
  { name: "Black Kite", wingspan: 148 },
  { name: "Black-eared Kite", wingspan: 152 },
  { name: "Black-shouldered Kite", wingspan: 80 },
  { name: "Blue-tailed Bee-eater", wingspan: 35 },
  { name: "Brahminy Kite", wingspan: 128 },
  { name: "Brown-headed Barbet", wingspan: 34 },
  { name: "Cattle Egret", wingspan: 90 },
  { name: "Comb Duck", wingspan: 130 },
  { name: "Common Crane", wingspan: 215 },
  { name: "Common Hawk Cuckoo", wingspan: 42 },
  { name: "Common Hoopoe", wingspan: 46 },
  { name: "Common Kestrel", wingspan: 75 },
  { name: "Common Kingfisher", wingspan: 25 },
  { name: "Common Myna", wingspan: 43 },
  { name: "Common Stonechat", wingspan: 20 },
  { name: "Egyptian Vulture", wingspan: 160 },
  { name: "Eurasian Collared Dove", wingspan: 51 },
  { name: "Eurasian Eagle Owl", wingspan: 175 },
  { name: "Eurasian Marsh Harrier", wingspan: 120 },
  { name: "Eurasian Spoonbill", wingspan: 128 },
  { name: "Great Coucal", wingspan: 48 },
  { name: "Great White Pelican", wingspan: 280 },
  { name: "Green Bee-eater", wingspan: 32 },
  { name: "Grey Francolin", wingspan: 48 },
  { name: "House Crow", wingspan: 93 },
  { name: "House Sparrow", wingspan: 21 },
  { name: "House Swift", wingspan: 42 },
  { name: "Indian Bushlark", wingspan: 28 },
  { name: "Indian Bustard", wingspan: 230 },
  {name:"INSECTIVOROUS BAT", wingspan: 30},
  { name: "Indian Grey Hornbill", wingspan: 80 },
  { name: "Indian Peafowl", wingspan: 170 },
  { name: "Indian Robin", wingspan: 22 },
  { name: "Indian Roller", wingspan: 70 },
  { name: "Jungle Babbler", wingspan: 34 },
  { name: "Large-billed Crow", wingspan: 105 },
  { name: "Laughing Dove", wingspan: 47 },
  { name: "Little Egret", wingspan: 105 },
  { name: "Montagu's Harrier", wingspan: 110 },
  { name: "Oriental Honey Buzzard", wingspan: 145 },
  { name: "Oriental Magpie Robin", wingspan: 24 },
  { name: "Oriental Skylark", wingspan: 35 },
  { name: "Paddyfield Pipit", wingspan: 27 },
  { name: "Plain Prinia", wingspan: 15 },
  { name: "Red-billed Chough", wingspan: 85 },
  { name: "Red-vented Bulbul", wingspan: 31 },
  { name: "Red-wattled Lapwing", wingspan: 90 },
  { name: "River Lapwing", wingspan: 105 },
  { name: "Rock Pigeon", wingspan: 67 },
  { name: "Rose-ringed Parakeet", wingspan: 47 },
  { name: "Rufous Treepie", wingspan: 80 },
  { name: "Rufous-tailed Lark", wingspan: 32 },
  { name: "Shikra", wingspan: 60 },
  { name: "Short-eared Owl", wingspan: 100 },
  { name: "Singing Bushlark", wingspan: 33 },
  { name: "Spot-billed Duck", wingspan: 85 },
  { name: "Spotted Dove", wingspan: 50 },
  { name: "Spotted Owlet", wingspan: 56 },
  { name: "White-browed Fantail", wingspan: 28 },
  { name: "White-throated Fantail", wingspan: 29 },
  { name: "White-throated Kingfisher", wingspan: 40 },
  { name: "Wire-tailed Swallow", wingspan: 27 },
  { name: "Yellow-footed Green Pigeon", wingspan: 75 },
  { name: "Yellow-wattled Lapwing", wingspan: 85 },
  { name: "Zitting Cisticola", wingspan: 16 }
]

// Hazard thresholds (in total wingspan density for 15-minute intervals)
const HAZARD_THRESHOLDS = {
  SAFE: 5000,      // Below 5000 cm-birds per 15-min: Safe
  MODERATE: 15000, // 5000-15000 cm-birds: Moderate risk
  HAZARDOUS: 30000, // 15000-30000 cm-birds: Hazardous
  // Above 30000 cm-birds: Critical
}

// Sample data for fallback
// const SAMPLE_BIRD_DATA: BirdRecord[] = [
//   {
//     Time: "06:00 - 06:15",
//     Species: "Rock Pigeon",
//     "No Of Birds": "5",
//     Place: "Urban Area",
//     Factor: "Feeding",
//     Height: "Low",
//     YEAR: "2024",
//     MONTH: "JAN",
//     DAY: "21",
//     LOCATION: "City Center"
//   },
//   {
//     Time: "06:00 - 06:15",
//     Species: "House Crow",
//     "No Of Birds": "3",
//     Place: "Urban Area",
//     Factor: "Feeding",
//     Height: "Medium",
//     YEAR: "2024",
//     MONTH: "JAN",
//     DAY: "21",
//     LOCATION: "City Center"
//   },
//   {
//     Time: "06:15 - 06:30",
//     Species: "Common Myna",
//     "No Of Birds": "4",
//     Place: "Park",
//     Factor: "Feeding",
//     Height: "Low",
//     YEAR: "2024",
//     MONTH: "JAN",
//     DAY: "21",
//     LOCATION: "City Park"
//   },
//   {
//     Time: "06:30 - 06:45",
//     Species: "Black Kite",
//     "No Of Birds": "2",
//     Place: "Open Field",
//     Factor: "Hunting",
//     Height: "High",
//     YEAR: "2024",
//     MONTH: "JAN",
//     DAY: "21",
//     LOCATION: "Outskirts"
//   },
//   {
//     Time: "07:00 - 07:15",
//     Species: "Barn Swallow",
//     "No Of Birds": "8",
//     Place: "Water Body",
//     Factor: "Feeding",
//     Height: "Low",
//     YEAR: "2024",
//     MONTH: "JAN",
//     DAY: "21",
//     LOCATION: "Lake"
//   },
//   {
//     Time: "07:15 - 07:30",
//     Species: "Black Kite",
//     "No Of Birds": "3",
//     Place: "Open Field",
//     Factor: "Hunting",
//     Height: "High",
//     YEAR: "2024",
//     MONTH: "JAN",
//     DAY: "22",
//     LOCATION: "Outskirts"
//   },
//   {
//     Time: "07:30 - 07:45",
//     Species: "Common Myna",
//     "No Of Birds": "6",
//     Place: "Park",
//     Factor: "Feeding",
//     Height: "Low",
//     YEAR: "2024",
//     MONTH: "JAN",
//     DAY: "22",
//     LOCATION: "City Park"
//   }
// ]

// Month names for conversion
const MONTH_NAMES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

// Function to get current date info
const getCurrentDateInfo = () => {
  const now = new Date()
  return {
    year: now.getFullYear().toString(),
    month: MONTH_NAMES[now.getMonth()], // Get month in JAN, FEB format
    day: now.getDate().toString(), // Return as string without padding
    time: now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' })
  }
}

// Function to normalize day format (convert to string without leading zeros)
const normalizeDay = (day: string | number): string => {
  if (day === null || day === undefined || day === '') return ''
  
  // Convert to number first, then back to string to remove leading zeros
  const dayNumber = typeof day === 'string' ? parseInt(day, 10) : day
  if (isNaN(dayNumber)) return ''
  
  return dayNumber.toString()
}

// Function to normalize month format
const normalizeMonth = (month: string): string => {
  if (!month || typeof month !== 'string') return ''
  
  const monthUpper = month.trim().toUpperCase()
  // Check if it's already a 3-letter month code
  if (MONTH_NAMES.includes(monthUpper)) {
    return monthUpper
  }
  
  // Try to convert month names
  const monthMap: Record<string, string> = {
    'JANUARY': 'JAN',
    'FEBRUARY': 'FEB',
    'MARCH': 'MAR',
    'APRIL': 'APR',
    'MAY': 'MAY',
    'JUNE': 'JUN',
    'JULY': 'JUL',
    'AUGUST': 'AUG',
    'SEPTEMBER': 'SEP',
    'OCTOBER': 'OCT',
    'NOVEMBER': 'NOV',
    'DECEMBER': 'DEC',
    'JAN.': 'JAN',
    'FEB.': 'FEB',
    'MAR.': 'MAR',
    'APR.': 'APR',
    'MAY.': 'MAY',
    'JUN.': 'JUN',
    'JUL.': 'JUL',
    'AUG.': 'AUG',
    'SEP.': 'SEP',
    'OCT.': 'OCT',
    'NOV.': 'NOV',
    'DEC.': 'DEC'
  }
  
  return monthMap[monthUpper] || monthUpper.substring(0, 3).toUpperCase()
}

// Function to normalize year format
const normalizeYear = (year: string | number): string => {
  if (year === null || year === undefined || year === '') return ''
  
  const yearStr = typeof year === 'string' ? year : year.toString()
  return yearStr.trim()
}

// Function to find wingspan for a bird species
const getWingspanForSpecies = (speciesName: string): number => {
  if (!speciesName || typeof speciesName !== 'string') return 35
  
  const cleanName = speciesName.trim().toLowerCase()
  
  // Try exact match first
  const exactMatch = birdWingspanData.find(bird => 
    bird.name.toLowerCase() === cleanName
  )
  
  if (exactMatch) {
    return exactMatch.wingspan
  }
  
  // Try removing special characters and try again
  const simplifiedName = cleanName.replace(/[^\w\s]/g, '')
  const simplifiedMatch = birdWingspanData.find(bird => 
    bird.name.toLowerCase().replace(/[^\w\s]/g, '') === simplifiedName
  )
  
  if (simplifiedMatch) {
    return simplifiedMatch.wingspan
  }
  
  // Try partial match (for cases with extra descriptors)
  const partialMatch = birdWingspanData.find(bird => {
    const birdWords = bird.name.toLowerCase().split(' ')
    const speciesWords = cleanName.split(' ')
    
    // Check if any bird word is in species name or vice versa
    return birdWords.some(word => 
      word.length > 3 && speciesWords.includes(word)
    ) || speciesWords.some(word => 
      word.length > 3 && birdWords.includes(word)
    )
  })
  
  if (partialMatch) {
    console.log(`Found partial match for ${speciesName}: ${partialMatch.name} (${partialMatch.wingspan}cm)`)
    return partialMatch.wingspan
  }
  
  // Common name variations mapping
  const nameVariations: Record<string, string> = {
    'common kestrel': 'Common Kestrel',
    'kestrel': 'Common Kestrel',
    'common myna': 'Common Myna',
    'myna': 'Common Myna',
    'common kingfisher': 'Common Kingfisher',
    'kingfisher': 'White-throated Kingfisher',
    'pigeon': 'Rock Pigeon',
    'dove': 'Spotted Dove',
    'parakeet': 'Rose-ringed Parakeet',
    'lapwing': 'Red-wattled Lapwing',
    'crow': 'House Crow',
    'sparrow': 'House Sparrow',
    'owl': 'Barn Owl',
    'swallow': 'Barn Swallow',
    'egret': 'Little Egret',
    'kite': 'Black Kite',
    'vulture': 'Egyptian Vulture',
    'hornbill': 'Indian Grey Hornbill',
    'peafowl': 'Indian Peafowl',
    'barbet': 'Brown-headed Barbet',
    'bulbul': 'Red-vented Bulbul',
    'prinia': 'Ashy Prinia',
    'lark': 'Ashy-crowned Sparrow Lark',
    'bee-eater': 'Green Bee-eater',
    'swift': 'Asian Palm Swift',
    'cuckoo': 'Common Hawk Cuckoo',
    'robin': 'Indian Robin',
    'roller': 'Indian Roller',
    'babbler': 'Jungle Babbler',
    'harrier': 'Eurasian Marsh Harrier',
    'duck': 'Spot-billed Duck',
    'pelican': 'Great White Pelican',
    'crane': 'Common Crane',
    'stork': 'Black Ibis',
    'ibis': 'Black Ibis',
    'francolin': 'Grey Francolin',
    'hoopoe': 'Common Hoopoe',
    'stonechat': 'Common Stonechat',
    'fantail': 'White-throated Fantail',
    'pipit': 'Paddyfield Pipit',
    'treepie': 'Rufous Treepie',
    'bushlark': 'Indian Bushlark',
    'owlet': 'Spotted Owlet',
    'chough': 'Red-billed Chough',
    'cisticola': 'Zitting Cisticola'
  }
  
  // Check for common name variations
  for (const [variation, mappedName] of Object.entries(nameVariations)) {
    if (cleanName.includes(variation) || cleanName === variation) {
      const match = birdWingspanData.find(bird => 
        bird.name.toLowerCase() === mappedName.toLowerCase()
      )
      if (match) {
        console.log(`Mapped ${speciesName} to ${mappedName} (${match.wingspan}cm)`)
        return match.wingspan
      }
    }
  }
  
  // If still not found, use average based on bird size clues
  const sizeIndicators = {
    small: ['prinia', 'cisticola', 'sparrow', 'swift', 'swallow', 'robin', 'warbler'],
    medium: ['myna', 'dove', 'pigeon', 'parakeet', 'kingfisher', 'bulbul', 'babbler'],
    large: ['kite', 'eagle', 'vulture', 'owl', 'heron', 'egret', 'crane', 'pelican']
  }
  
  // Determine size based on name
  let estimatedSize = 35 // Default medium-small
  
  if (sizeIndicators.small.some(indicator => cleanName.includes(indicator))) {
    estimatedSize = 25 // Small birds
  } else if (sizeIndicators.medium.some(indicator => cleanName.includes(indicator))) {
    estimatedSize = 45 // Medium birds
  } else if (sizeIndicators.large.some(indicator => cleanName.includes(indicator))) {
    estimatedSize = 120 // Large birds
  }
  
  console.warn(`Wingspan not found for species: "${speciesName}", using estimated ${estimatedSize}cm`)
  return estimatedSize
}

export default function BirdStrikeHazardGraph() {
  const [loading, setLoading] = useState(true)
  const [birdData, setBirdData] = useState<BirdRecord[]>([])
  const [filteredData, setFilteredData] = useState<BirdRecord[]>([])
  
  // Filter states - initialized with current date
  const currentDate = getCurrentDateInfo()
  const [selectedYear, setSelectedYear] = useState(currentDate.year)
  const [selectedMonth, setSelectedMonth] = useState(currentDate.month)
  const [selectedDay, setSelectedDay] = useState(currentDate.day)
  const [selectedTimeRange, setSelectedTimeRange] = useState('All')
  
  const [hazardData, setHazardData] = useState<HazardDataPoint[]>([])
  const [totalHazard, setTotalHazard] = useState(0)
  const [hazardBreakdown, setHazardBreakdown] = useState({
    Safe: 0,
    Moderate: 0,
    Hazardous: 0,
    Critical: 0
  })
  
  const [dataSource, setDataSource] = useState<'api' | 'sample'>('sample')
  const [dataLoadError, setDataLoadError] = useState<string | null>(null)

  // Load bird observation data
  useEffect(() => {
    const loadBirdData = async () => {
      setLoading(true)
      setDataLoadError(null)
      
      try {
        // Try multiple possible paths for the JSON file
        const possiblePaths = [
          '/assets/merged_output.json',
          '/merged_output.json',
          '/data/merged_output.json',
          '/public/assets/merged_output.json'
        ]
        
        let loadedData: BirdRecord[] = []
        let apiUsed = false
        
        // Try each possible path
        for (const path of possiblePaths) {
          try {
            console.log(`Trying to load data from: ${path}`)
            const response = await fetch(path)
            
            if (!response.ok) {
              console.log(`Path ${path} returned status: ${response.status}`)
              continue
            }
            
            // Check if response is JSON by trying to parse it
            const text = await response.text()
            
            // Try to parse as JSON
            try {
              const parsedData = JSON.parse(text)
              
              if (Array.isArray(parsedData) && parsedData.length > 0) {
                // Process the data to ensure all date fields are normalized
                loadedData = parsedData.map(record => ({
                  ...record,
                  // Normalize all date fields
                  YEAR: normalizeYear(record.YEAR),
                  MONTH: normalizeMonth(record.MONTH),
                  DAY: normalizeDay(record.DAY)
                }))
                setDataSource('api')
                apiUsed = true
                console.log(`Successfully loaded ${parsedData.length} records from ${path}`)
                console.log('Sample records after normalization:', 
                  loadedData.slice(0, 5).map(r => ({ 
                    YEAR: r.YEAR, 
                    MONTH: r.MONTH, 
                    DAY: r.DAY 
                  })))
                break // Stop trying other paths once we find the data
              } else {
                console.log(`Path ${path} returned non-array or empty data`)
              }
            } catch (parseError) {
              console.log(`Path ${path} did not contain valid JSON:`, parseError)
              continue
            }
          } catch (fetchError) {
            console.log(`Error fetching from ${path}:`, fetchError)
            continue
          }
        }
        
        // If no API data was loaded, use sample data
        if (!apiUsed) {
          console.log('No API data found, using sample data')
          
          setDataSource('sample')
          setDataLoadError('Bird observation data file not found. Using sample data for demonstration.')
        }
        
        setBirdData(loadedData)
        
      } catch (error) {
        console.error('Error loading bird data:', error)
        // Use sample data as fallback
        
        setDataSource('sample')
        setDataLoadError('Failed to load bird data. Using sample data for demonstration.')
      } finally {
        setLoading(false)
      }
    }
    
    loadBirdData()
  }, [])

  // Get unique values for filters
  const uniqueYears = useMemo(() => {
    const years = Array.from(new Set(birdData.map(record => record.YEAR).filter(y => y && y.trim())))
    return [...new Set([currentDate.year, ...years])].sort()
  }, [birdData, currentDate.year])

  const uniqueMonths = useMemo(() => {
    const months = Array.from(new Set(birdData.map(record => record.MONTH).filter(m => m && m.trim())))
    return [...new Set([currentDate.month, ...months])].sort((a, b) => {
      // Sort months in calendar order
      const indexA = MONTH_NAMES.indexOf(a)
      const indexB = MONTH_NAMES.indexOf(b)
      return indexA - indexB
    })
  }, [birdData, currentDate.month])

  const uniqueDays = useMemo(() => {
    // Extract all days from data
    const daysFromData = birdData
      .map(record => record.DAY)
      .filter(day => day && day.toString().trim() !== '')
      .map(day => normalizeDay(day))
    
    // Also include current day (already normalized)
    const currentDayNormalized = normalizeDay(currentDate.day)
    
    // Combine, remove duplicates, and sort numerically
    const allDays = [...new Set([currentDayNormalized, ...daysFromData])]
    
    return allDays.sort((a, b) => {
      const numA = parseInt(a) || 0
      const numB = parseInt(b) || 0
      return numA - numB
    })
  }, [birdData, currentDate.day])

  const uniqueTimeRanges = useMemo(() => {
    const times = Array.from(new Set(birdData.map(record => record.Time).filter(t => t && t.trim())))
    return ['All', ...times].sort((a, b) => {
      if (a === 'All') return -1
      if (b === 'All') return 1
      // Extract start time for sorting
      const getStartTime = (timeStr: string) => {
        const match = timeStr.match(/(\d+):(\d+)/)
        if (match) {
          return parseInt(match[1]) * 60 + parseInt(match[2])
        }
        return 0
      }
      return getStartTime(a) - getStartTime(b)
    })
  }, [birdData])

  // Filter data based on selections - DEBUG VERSION
  useEffect(() => {
    let filtered = [...birdData]
    
    console.log('=== STARTING FILTER ===')
    console.log('Total records:', birdData.length)
    console.log('Selected filters:', { 
      selectedYear, 
      selectedMonth, 
      selectedDay, 
      selectedTimeRange 
    })
    
    // Filter by year
    if (selectedYear !== 'All') {
      const beforeYearFilter = filtered.length
      filtered = filtered.filter(record => {
        const recordYear = normalizeYear(record.YEAR)
        return recordYear === selectedYear
      })
      console.log(`Year filter: ${beforeYearFilter} -> ${filtered.length} records`)
      
      // Debug: Show some sample years
      if (filtered.length > 0) {
        const sampleYears = [...new Set(filtered.slice(0, 10).map(r => r.YEAR))]
        console.log('Sample years after filter:', sampleYears)
      }
    }
    
    // Filter by month
    if (selectedMonth !== 'All') {
      const beforeMonthFilter = filtered.length
      filtered = filtered.filter(record => {
        const recordMonth = normalizeMonth(record.MONTH)
        return recordMonth === selectedMonth
      })
      console.log(`Month filter: ${beforeMonthFilter} -> ${filtered.length} records`)
      
      // Debug: Show some sample months
      if (filtered.length > 0) {
        const sampleMonths = [...new Set(filtered.slice(0, 10).map(r => r.MONTH))]
        console.log('Sample months after filter:', sampleMonths)
      }
    }
    
    // Filter by day - CRITICAL FIX
    if (selectedDay !== 'All') {
      const beforeDayFilter = filtered.length
      const selectedDayNormalized = normalizeDay(selectedDay)
      
      filtered = filtered.filter(record => {
        const recordDayNormalized = normalizeDay(record.DAY)
        const match = recordDayNormalized === selectedDayNormalized
        
        // Debug individual record if needed
        if (filtered.length < 10) {
          console.log(`Record: DAY=${record.DAY}, normalized=${recordDayNormalized}, selected=${selectedDayNormalized}, match=${match}`)
        }
        
        return match
      })
      console.log(`Day filter: ${beforeDayFilter} -> ${filtered.length} records`)
      console.log(`Looking for day: ${selectedDayNormalized}`)
      
      // Debug: Show some sample days
      if (filtered.length > 0) {
        const sampleDays = [...new Set(filtered.slice(0, 10).map(r => ({ 
          original: r.DAY, 
          normalized: normalizeDay(r.DAY) 
        })))]
        console.log('Sample days after filter:', sampleDays)
      }
    }
    
    // Filter by time range
    if (selectedTimeRange !== 'All') {
      const beforeTimeFilter = filtered.length
      filtered = filtered.filter(record => record.Time === selectedTimeRange)
      console.log(`Time filter: ${beforeTimeFilter} -> ${filtered.length} records`)
    }
    
    console.log('=== FILTER COMPLETE ===')
    console.log('Final filtered count:', filtered.length)
    
    if (filtered.length > 0) {
      console.log('First few filtered records:', filtered.slice(0, 3).map(r => ({
        YEAR: r.YEAR,
        MONTH: r.MONTH,
        DAY: r.DAY,
        Time: r.Time
      })))
    }
    
    setFilteredData(filtered)
  }, [birdData, selectedYear, selectedMonth, selectedDay, selectedTimeRange])

  // Calculate hazard data
  useEffect(() => {
    if (filteredData.length === 0) {
      setHazardData([])
      setTotalHazard(0)
      setHazardBreakdown({
        Safe: 0,
        Moderate: 0,
        Hazardous: 0,
        Critical: 0
      })
      return
    }

    // Group by time interval
    const timeGroups = filteredData.reduce((groups, record) => {
      const time = record.Time
      if (!time) return groups
      
      if (!groups[time]) {
        groups[time] = []
      }
      groups[time].push(record)
      return groups
    }, {} as Record<string, BirdRecord[]>)

    // Calculate hazard for each time interval
    const calculatedHazardData: HazardDataPoint[] = Object.entries(timeGroups).map(([time, records]) => {
      let totalWingspanDensity = 0
      const birdCount = records.reduce((sum, record) => {
        const count = parseInt(record["No Of Birds"] || '0')
        return sum + (isNaN(count) ? 0 : count)
      }, 0)
      
      const speciesSet = new Set<string>()
      
      // Calculate for each record in this time interval
      records.forEach(record => {
        const speciesName = record.Species
        const birdCount = parseInt(record["No Of Birds"] || '0')
        
        if (isNaN(birdCount) || birdCount <= 0) return
        
        // Get wingspan for this species
        const wingspan = getWingspanForSpecies(speciesName)
        
        // Calculate wingspan density: wingspan (cm) × number of birds
        const density = wingspan * birdCount
        totalWingspanDensity += density
        
        if (speciesName) {
          speciesSet.add(speciesName)
        }
      })

      // Parse time for proper sorting
      let timeStart = ''
      let timeEnd = ''
      if (time && time.includes('-')) {
        const [start, end] = time.split('-').map(t => t.trim())
        timeStart = start
        timeEnd = end
      }
      
      // Determine hazard level
      let hazardLevel: 'Safe' | 'Moderate' | 'Hazardous' | 'Critical' = 'Safe'
      
      if (totalWingspanDensity > HAZARD_THRESHOLDS.HAZARDOUS) {
        hazardLevel = 'Critical'
      } else if (totalWingspanDensity > HAZARD_THRESHOLDS.MODERATE) {
        hazardLevel = 'Hazardous'
      } else if (totalWingspanDensity > HAZARD_THRESHOLDS.SAFE) {
        hazardLevel = 'Moderate'
      } else {
        hazardLevel = 'Safe'
      }

      return {
        time,
        timeStart,
        timeEnd,
        totalWingspanDensity,
        hazardLevel,
        birdCount,
        speciesCount: speciesSet.size
      }
    })

    // Sort by time (chronologically)
    calculatedHazardData.sort((a, b) => {
      if (!a.timeStart || !b.timeStart) return 0
      return a.timeStart.localeCompare(b.timeStart)
    })

    // Calculate hazard breakdown
    const breakdown = {
      Safe: 0,
      Moderate: 0,
      Hazardous: 0,
      Critical: 0
    }
    
    calculatedHazardData.forEach(point => {
      if (breakdown.hasOwnProperty(point.hazardLevel)) {
        breakdown[point.hazardLevel as keyof typeof breakdown]++
      }
    })

    setHazardData(calculatedHazardData)
    setHazardBreakdown(breakdown)
    
    // Calculate total hazard for the period
    const total = calculatedHazardData.reduce((sum, point) => 
      sum + point.totalWingspanDensity, 0
    )
    setTotalHazard(total)

  }, [filteredData])

  // Calculate overall status
  const overallStatus = useMemo(() => {
    if (hazardData.length === 0) return 'No Data'
    
    const averageDensity = hazardData.reduce((sum, point) => 
      sum + point.totalWingspanDensity, 0
    ) / hazardData.length
    
    if (averageDensity > HAZARD_THRESHOLDS.HAZARDOUS) return 'Critical Hazard'
    if (averageDensity > HAZARD_THRESHOLDS.MODERATE) return 'Hazardous'
    if (averageDensity > HAZARD_THRESHOLDS.SAFE) return 'Moderate Risk'
    return 'Safe'
  }, [hazardData])

  // Get status color
  const getStatusColor = (status: string) => {
    if (!status) return 'bg-gray-500';
    
    switch (status) {
      case 'Safe': return 'bg-green-500'
      case 'Moderate Risk': return 'bg-yellow-500'
      case 'Hazardous': return 'bg-orange-500'
      case 'Critical Hazard': return 'bg-red-500'
      default: return 'bg-gray-500'
    }
  }

  // Custom tooltip for the chart
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      
      return (
        <div className="bg-white p-4 border border-gray-300 rounded-lg shadow-lg">
          <p className="font-bold text-gray-800">{data.time}</p>
          <div className="space-y-1 mt-2">
            <p className="text-gray-600">
              <span className="font-semibold">Bird Count:</span> {data.birdCount} birds
            </p>
            <p className="text-gray-600">
              <span className="font-semibold">Hazard Level:</span> 
              <span className={`ml-2 px-2 py-1 text-xs font-semibold rounded-full ${
                data.hazardLevel === 'Safe' ? 'bg-green-100 text-green-800' :
                data.hazardLevel === 'Moderate' ? 'bg-yellow-100 text-yellow-800' :
                data.hazardLevel === 'Hazardous' ? 'bg-orange-100 text-orange-800' :
                'bg-red-100 text-red-800'
              }`}>
                {data.hazardLevel}
              </span>
            </p>
            <p className="text-gray-600">
              <span className="font-semibold">Species:</span> {data.speciesCount} species
            </p>
          </div>
        </div>
      )
    }
    return null
  }

  // Reset to today's date
  const resetToToday = () => {
    setSelectedYear(currentDate.year)
    setSelectedMonth(currentDate.month)
    setSelectedDay(currentDate.day)
    setSelectedTimeRange('All')
  }

  // Add "All" option to filters
  const allYears = ['All', ...uniqueYears]
  const allMonths = ['All', ...uniqueMonths]
  const allDays = ['All', ...uniqueDays]
  const allTimeRanges = ['All', ...uniqueTimeRanges.slice(1)] // Already has 'All' at beginning

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Bird Strike Hazard Analysis</h1>
          <p className="text-gray-600">Calculate flight safety based on bird wingspan density</p>
        </div>
        <div className="mt-4 md:mt-0 flex items-center space-x-3">
          <div className="flex items-center text-sm text-gray-600">
            <Calendar className="w-4 h-4 mr-2" />
            <span>Today: {currentDate.day} {currentDate.month} {currentDate.year}</span>
          </div>
          <button
            onClick={resetToToday}
            className="px-4 py-2 bg-blue-500 text-white text-sm font-medium rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Reset to Today
          </button>
        </div>
      </div>

      {/* Data Source Indicator */}
      {dataSource === 'sample' && (
        <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start">
          <AlertCircle className="w-5 h-5 text-yellow-600 mr-3 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-medium text-yellow-800">Using Sample Data</h3>
            <p className="text-xs text-yellow-700 mt-1">
              {dataLoadError || 'The bird observation data file was not found. The application is currently using sample data for demonstration purposes.'}
            </p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
          <select 
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {allYears.map(year => (
              <option key={`year-${year}`} value={year}>{year}</option>
            ))}
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Month</label>
          <select 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {allMonths.map(month => (
              <option key={`month-${month}`} value={month}>{month}</option>
            ))}
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Day</label>
          <select 
            value={selectedDay}
            onChange={(e) => setSelectedDay(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {allDays.map(day => (
              <option key={`day-${day}`} value={day}>{day}</option>
            ))}
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Time Range</label>
          <select 
            value={selectedTimeRange}
            onChange={(e) => setSelectedTimeRange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {allTimeRanges.map(time => (
              <option key={`time-${time}`} value={time}>{time}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className={`p-4 rounded-lg border ${getStatusColor(overallStatus)} border-opacity-30`}>
          <h3 className="text-sm font-medium text-gray-800">Overall Status</h3>
          <p className="text-2xl font-bold text-gray-900">{overallStatus}</p>
          <p className="text-xs text-gray-600 mt-1">Flight safety assessment</p>
        </div>
        
        <div className="p-4 rounded-lg border border-gray-200">
          <h3 className="text-sm font-medium text-gray-800">Total Records</h3>
          <p className="text-2xl font-bold text-gray-900">{filteredData.length}</p>
          <p className="text-xs text-gray-600 mt-1">Filtered observations</p>
        </div>
        
        <div className="p-4 rounded-lg border border-gray-200">
          <h3 className="text-sm font-medium text-gray-800">Time Intervals</h3>
          <p className="text-2xl font-bold text-gray-900">{hazardData.length}</p>
          <p className="text-xs text-gray-600 mt-1">15-min intervals analyzed</p>
        </div>
        
        <div className="p-4 rounded-lg border border-gray-200">
          <h3 className="text-sm font-medium text-gray-800">Total Birds</h3>
          <p className="text-2xl font-bold text-gray-900">
            {hazardData.reduce((sum, point) => sum + point.birdCount, 0)}
          </p>
          <p className="text-xs text-gray-600 mt-1">Total birds counted</p>
        </div>
      </div>

      {/* Hazard Level Distribution */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-3">Hazard Level Distribution</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-green-100 p-3 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="font-medium text-green-800">Safe</span>
              <span className="text-lg font-bold text-green-900">{hazardBreakdown.Safe}</span>
            </div>
            <p className="text-xs text-green-600 mt-1">Intervals: {hazardBreakdown.Safe}</p>
          </div>
          
          <div className="bg-yellow-100 p-3 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="font-medium text-yellow-800">Moderate</span>
              <span className="text-lg font-bold text-yellow-900">{hazardBreakdown.Moderate}</span>
            </div>
            <p className="text-xs text-yellow-600 mt-1">Intervals: {hazardBreakdown.Moderate}</p>
          </div>
          
          <div className="bg-orange-100 p-3 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="font-medium text-orange-800">Hazardous</span>
              <span className="text-lg font-bold text-orange-900">{hazardBreakdown.Hazardous}</span>
            </div>
            <p className="text-xs text-orange-600 mt-1">Intervals: {hazardBreakdown.Hazardous}</p>
          </div>
          
          <div className="bg-red-100 p-3 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="font-medium text-red-800">Critical</span>
              <span className="text-lg font-bold text-red-900">{hazardBreakdown.Critical}</span>
            </div>
            <p className="text-xs text-red-600 mt-1">Intervals: {hazardBreakdown.Critical}</p>
          </div>
        </div>
      </div>

      {/* Main Chart */}
      <div className="h-[500px] mb-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-3">Bird Activity Over Time</h2>
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            <span className="ml-2 text-gray-600">Loading bird data...</span>
          </div>
        ) : hazardData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={hazardData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="time" 
                stroke="#6b7280"
                angle={-45}
                textAnchor="end"
                height={60}
              />
              <YAxis 
                stroke="#6b7280"
                label={{
                  value: 'Bird Count',
                  angle: -90,
                  position: 'insideLeft',
                  style: { textAnchor: 'middle' }
                }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              
              {/* Actual Data Line */}
              <Line
                type="monotone"
                dataKey="birdCount"
                stroke="#3b82f6"
                strokeWidth={3}
                name="Bird Count"
                dot={{ stroke: '#3b82f6', strokeWidth: 2, r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-full border-2 border-dashed border-gray-300 rounded-lg">
            <div className="text-center">
              <p className="text-gray-500">No bird data available for the selected filters</p>
              <p className="text-sm text-gray-400 mt-1">
                {selectedDay !== 'All' 
                  ? `Try selecting a different day or check data for ${selectedDay} ${selectedMonth} ${selectedYear}`
                  : 'Try selecting different date filters'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Detailed Table */}
      {hazardData.length > 0 && (
        <div className="mt-8">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-semibold text-gray-800">Detailed Hazard Analysis</h2>
            <span className="text-sm text-gray-500">
              {selectedDay !== 'All' 
                ? `Data for ${selectedDay} ${selectedMonth} ${selectedYear}`
                : `Data for ${selectedMonth} ${selectedYear}`}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bird Count</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hazard Level</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Species</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Flight Safety</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {hazardData.map((point, index) => (
                  <tr key={`hazard-${index}`} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{point.time}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {point.birdCount} birds
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                        point.hazardLevel === 'Safe' ? 'bg-green-100 text-green-800' :
                        point.hazardLevel === 'Moderate' ? 'bg-yellow-100 text-yellow-800' :
                        point.hazardLevel === 'Hazardous' ? 'bg-orange-100 text-orange-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {point.hazardLevel}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">{point.speciesCount}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                        point.hazardLevel === 'Safe' || point.hazardLevel === 'Moderate' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {point.hazardLevel === 'Safe' || point.hazardLevel === 'Moderate' 
                          ? 'Safe to Fly' 
                          : 'Delay Flight'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}