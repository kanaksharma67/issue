"use client"

import React, { useState, useEffect, useMemo } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Loader2, Calendar, AlertCircle, TrendingUp, AlertTriangle, BarChart3, ShieldAlert, ShieldCheck } from 'lucide-react'

interface BirdRiskRecord {
  place: string
  day: number
  factor: string
  location: string
  month: string
  species: string
  height: string
  year: number
  "no of birds": number
  time: string
  wingspan_cm: number
  wingspan_density_cm: number
  daywise_probability: number
  status: string
}

interface TimeSlotData {
  time: string
  timeStart: string
  timeEnd: string
  totalBirds: number
  status: string
  recordsCount: number
}

// Month names for conversion
const MONTH_NAMES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

// Function to get current date info
const getCurrentDateInfo = () => {
  const now = new Date()
  const currentYear = now.getFullYear()
  
  // For 2026 data, we only show 2026
  const displayYear = currentYear === 2026 ? 2026 : 2026
  
  return {
    year: displayYear.toString(),
    month: MONTH_NAMES[now.getMonth()], // Get month in JAN, FEB format
    day: now.getDate().toString(), // Return as string without padding
    time: now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' })
  }
}

// Function to normalize time format (convert from "0646-0700" to "06:46 - 07:00")
const normalizeTimeDisplay = (timeStr: string): string => {
  if (!timeStr || !timeStr.includes('-')) return timeStr
  
  const [start, end] = timeStr.split('-').map(t => t.trim())
  
  // Format start time
  const startHours = start.substring(0, 2)
  const startMinutes = start.substring(2, 4)
  const formattedStart = `${startHours}:${startMinutes}`
  
  // Format end time
  const endHours = end.substring(0, 2)
  const endMinutes = end.substring(2, 4)
  const formattedEnd = `${endHours}:${endMinutes}`
  
  return `${formattedStart} - ${formattedEnd}`
}

// Function to extract start time for sorting
const getStartTimeValue = (timeStr: string): number => {
  if (!timeStr || !timeStr.includes('-')) return 0
  
  const [start] = timeStr.split('-').map(t => t.trim())
  const hours = parseInt(start.substring(0, 2)) || 0
  const minutes = parseInt(start.substring(2, 4)) || 0
  
  return hours * 60 + minutes
}

// Function to determine overall status for a time slot
const getTimeSlotStatus = (records: BirdRiskRecord[]): string => {
  if (records.length === 0) return 'Unknown'
  
  // Count occurrences of each status
  const statusCounts = records.reduce((counts, record) => {
    const status = record.status || 'Unknown'
    counts[status] = (counts[status] || 0) + 1
    return counts
  }, {} as Record<string, number>)
  
  // Priority: Hazardous > Moderate Risk > Safe
  if (statusCounts['Hazardous'] && statusCounts['Hazardous'] > 0) {
    return 'Hazardous'
  }
  if (statusCounts['Moderate Risk'] && statusCounts['Moderate Risk'] > 0) {
    return 'Moderate Risk'
  }
  if (statusCounts['Safe'] && statusCounts['Safe'] > 0) {
    return 'Safe'
  }
  
  return 'Unknown'
}

export default function BirdRiskVisualization() {
  const [loading, setLoading] = useState(true)
  const [birdRiskData, setBirdRiskData] = useState<BirdRiskRecord[]>([])
  const [filteredData, setFilteredData] = useState<BirdRiskRecord[]>([])
  
  // Filter states - initialized with current date
  const currentDate = getCurrentDateInfo()
  const [selectedMonth, setSelectedMonth] = useState(currentDate.month)
  const [selectedDay, setSelectedDay] = useState(currentDate.day)
  const [selectedTimeRange, setSelectedTimeRange] = useState('All')
  
  const [timeSlotData, setTimeSlotData] = useState<TimeSlotData[]>([])
  const [riskStatistics, setRiskStatistics] = useState({
    totalRecords: 0,
    totalBirds: 0,
    averageRisk: 0,
    hazardousCount: 0,
    highRiskCount: 0,
    safeCount: 0,
    overallStatus: 'Safe' // New field for overall status
  })
  
  const [dataSource, setDataSource] = useState<'api' | 'sample'>('api')
  const [dataLoadError, setDataLoadError] = useState<string | null>(null)

  // Load bird risk data
  useEffect(() => {
    const loadBirdRiskData = async () => {
      setLoading(true)
      setDataLoadError(null)
      
      try {
        // Try multiple possible paths for the JSON file
        const possiblePaths = [
         
          '/assets/bird_risk_2026_min_max_logic.json',
          '/bird_risk_2026_min_max_logic.json',
          '/public/bird_risk_2026_min_max_logic.json',
        ]
        
        let loadedData: BirdRiskRecord[] = []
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
                loadedData = parsedData
                setDataSource('api')
                apiUsed = true
                console.log(`Successfully loaded ${parsedData.length} risk records from ${path}`)
                console.log('Sample risk records:', loadedData.slice(0, 3))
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
        
        // If no API data was loaded
        if (!apiUsed) {
          console.log('No API data found')
          setDataLoadError('Bird risk data file not found. Please ensure bird_risk_2026_with_status.json is in the assets folder.')
        }
        
        setBirdRiskData(loadedData)
        
      } catch (error) {
        console.error('Error loading bird risk data:', error)
        setDataLoadError('Failed to load bird risk data. Please check the console for details.')
      } finally {
        setLoading(false)
      }
    }
    
    loadBirdRiskData()
  }, [])

  // Get unique values for filters
  const uniqueMonths = useMemo(() => {
    const months = Array.from(new Set(birdRiskData.map(record => record.month).filter(m => m && m.trim())))
    return [...new Set([currentDate.month, ...months])].sort((a, b) => {
      // Sort months in calendar order
      const indexA = MONTH_NAMES.indexOf(a)
      const indexB = MONTH_NAMES.indexOf(b)
      return indexA - indexB
    })
  }, [birdRiskData, currentDate.month])

  const uniqueDays = useMemo(() => {
    // Get days for the selected month
    const daysForSelectedMonth = birdRiskData
      .filter(record => record.month === selectedMonth || selectedMonth === 'All')
      .map(record => record.day.toString())
    
    // Also include current day
    const allDays = [...new Set([currentDate.day, ...daysForSelectedMonth])]
    
    return allDays.sort((a, b) => {
      const numA = parseInt(a) || 0
      const numB = parseInt(b) || 0
      return numA - numB
    })
  }, [birdRiskData, selectedMonth, currentDate.day])

  const uniqueTimeRanges = useMemo(() => {
    const times = Array.from(new Set(birdRiskData
      .filter(record => 
        (record.month === selectedMonth || selectedMonth === 'All') &&
        (record.day.toString() === selectedDay || selectedDay === 'All')
      )
      .map(record => record.time)
      .filter(t => t && t.trim())
    ))
    
    // Normalize time display and sort chronologically
    const normalizedTimes = times.map(time => ({
      original: time,
      normalized: normalizeTimeDisplay(time),
      sortValue: getStartTimeValue(time)
    }))
    
    normalizedTimes.sort((a, b) => a.sortValue - b.sortValue)
    
    return ['All', ...normalizedTimes.map(t => t.normalized)]
  }, [birdRiskData, selectedMonth, selectedDay])

  // Filter data based on selections
  useEffect(() => {
    let filtered = [...birdRiskData]
    
    console.log('=== STARTING FILTER ===')
    console.log('Total records:', birdRiskData.length)
    console.log('Selected filters:', { 
      selectedMonth, 
      selectedDay, 
      selectedTimeRange 
    })
    
    // Filter by month
    if (selectedMonth !== 'All') {
      const beforeMonthFilter = filtered.length
      filtered = filtered.filter(record => record.month === selectedMonth)
      console.log(`Month filter: ${beforeMonthFilter} -> ${filtered.length} records`)
    }
    
    // Filter by day
    if (selectedDay !== 'All') {
      const beforeDayFilter = filtered.length
      filtered = filtered.filter(record => record.day.toString() === selectedDay)
      console.log(`Day filter: ${beforeDayFilter} -> ${filtered.length} records`)
    }
    
    // Filter by time range
    if (selectedTimeRange !== 'All') {
      const beforeTimeFilter = filtered.length
      // Convert selected time back to original format for filtering
      const originalTime = birdRiskData.find(record => 
        normalizeTimeDisplay(record.time) === selectedTimeRange
      )?.time
      
      if (originalTime) {
        filtered = filtered.filter(record => normalizeTimeDisplay(record.time) === selectedTimeRange)
      }
      console.log(`Time filter: ${beforeTimeFilter} -> ${filtered.length} records`)
    }
    
    console.log('=== FILTER COMPLETE ===')
    console.log('Final filtered count:', filtered.length)
    
    setFilteredData(filtered)
  }, [birdRiskData, selectedMonth, selectedDay, selectedTimeRange])

  // Calculate time slot data
  useEffect(() => {
    if (filteredData.length === 0) {
      setTimeSlotData([])
      setRiskStatistics({
        totalRecords: 0,
        totalBirds: 0,
        averageRisk: 0,
        hazardousCount: 0,
        highRiskCount: 0,
        safeCount: 0,
        overallStatus: 'Safe'
      })
      return
    }

    // Group by time interval
    const timeGroups = filteredData.reduce((groups, record) => {
      const timeDisplay = normalizeTimeDisplay(record.time)
      if (!timeDisplay) return groups
      
      if (!groups[timeDisplay]) {
        groups[timeDisplay] = []
      }
      groups[timeDisplay].push(record)
      return groups
    }, {} as Record<string, BirdRiskRecord[]>)

    // Calculate statistics for each time interval
    const calculatedTimeSlotData: TimeSlotData[] = Object.entries(timeGroups).map(([timeDisplay, records]) => {
      const totalBirds = records.reduce((sum, record) => sum + (record["no of birds"] || 0), 0)
      
      // Determine overall status for this time slot
      const status = getTimeSlotStatus(records)
      
      // Parse original time for sorting
      const originalTime = records[0]?.time || ''
      const [start, end] = originalTime.split('-').map(t => t.trim())
      
      return {
        time: timeDisplay,
        timeStart: start,
        timeEnd: end,
        totalBirds,
        status,
        recordsCount: records.length
      }
    })

    // Sort by time (chronologically)
    calculatedTimeSlotData.sort((a, b) => {
      return getStartTimeValue(a.timeStart + '-' + a.timeEnd) - getStartTimeValue(b.timeStart + '-' + b.timeEnd)
    })

    // Calculate overall statistics
    const totalRecords = filteredData.length
    const totalBirds = filteredData.reduce((sum, record) => sum + (record["no of birds"] || 0), 0)
    const averageRisk = filteredData.reduce((sum, record) => sum + record.daywise_probability, 0) / totalRecords
    
    const statusCounts = filteredData.reduce((counts, record) => {
      const status = record.status || 'Unknown'
      counts[status] = (counts[status] || 0) + 1
      return counts
    }, {} as Record<string, number>)

    // Calculate overall status based on hazardous count
    const hazardousCount = statusCounts['Hazardous'] || 0
    let overallStatus = 'Safe'
    
    // If hazardous records are more than 4, set overall status to Hazardous
    if (hazardousCount > 4) {
      overallStatus = 'Hazardous'
    }

    setTimeSlotData(calculatedTimeSlotData)
    setRiskStatistics({
      totalRecords,
      totalBirds,
      averageRisk: parseFloat(averageRisk.toFixed(4)),
      hazardousCount: statusCounts['Hazardous'] || 0,
      highRiskCount: statusCounts['Moderate Risk'] || 0,
      safeCount: statusCounts['Safe'] || 0,
      overallStatus
    })

  }, [filteredData])

  // Get status color
  const getStatusColor = (status: string) => {
    if (!status) return 'bg-gray-500';
    
    switch (status) {
      case 'Safe': return 'bg-green-500'
      case 'Moderate Risk': return 'bg-yellow-500'
      case 'Hazardous': return 'bg-red-500'
      default: return 'bg-gray-500'
    }
  }

  // Custom tooltip for the chart
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      
      return (
        <div className="bg-white p-4 border border-gray-300 rounded-lg shadow-lg max-w-xs">
          <p className="font-bold text-gray-800">{data.time}</p>
          <div className="space-y-2 mt-2">
            <div className="flex justify-between">
              <span className="font-semibold text-gray-600">Status:</span>
              <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                data.status === 'Safe' ? 'bg-green-100 text-green-800' :
                data.status === 'Moderate Risk' ? 'bg-yellow-100 text-yellow-800' :
                'bg-red-100 text-red-800'
              }`}>
                {data.status}
              </span>
            </div>
            <p className="text-gray-600">
              <span className="font-semibold">Bird Count:</span> {data.totalBirds} birds
            </p>
            <p className="text-gray-600">
              <span className="font-semibold">Records:</span> {data.recordsCount} entries
            </p>
          </div>
        </div>
      )
    }
    return null
  }

  // Reset to today's date
  const resetToToday = () => {
    setSelectedMonth(currentDate.month)
    setSelectedDay(currentDate.day)
    setSelectedTimeRange('All')
  }

  // Add "All" option to filters
  const allMonths = ['All', ...uniqueMonths]
  const allDays = ['All', ...uniqueDays]
  const allTimeRanges = ['All', ...uniqueTimeRanges.slice(1)] // Already has 'All' at beginning

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Bird Strike Risk Analysis 2026</h1>
          <p className="text-gray-600">Visualization of pre-calculated bird strike risk probabilities and status</p>
        </div>
        <div className="mt-4 md:mt-0 flex items-center space-x-3">
          <div className="flex items-center text-sm text-gray-600">
            <Calendar className="w-4 h-4 mr-2" />
            <span>Today: {currentDate.day} {currentDate.month} 2026</span>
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
      {dataLoadError && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start">
          <AlertCircle className="w-5 h-5 text-red-600 mr-3 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-medium text-red-800">Data Loading Error</h3>
            <p className="text-xs text-red-700 mt-1">
              {dataLoadError}
            </p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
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
  <div className="p-4 rounded-lg border border-gray-200">
    <div className="flex items-center">
      <BarChart3 className="w-5 h-5 text-blue-500 mr-2" />
      <div>
        <h3 className="text-sm font-medium text-gray-800">Total Records</h3>
        <p className="text-2xl font-bold text-gray-900">{riskStatistics.totalRecords}</p>
      </div>
    </div>
    <p className="text-xs text-gray-600 mt-1">Filtered observations</p>
  </div>
  
  <div className="p-4 rounded-lg border border-gray-200">
    <div className="flex items-center">
      <TrendingUp className="w-5 h-5 text-purple-500 mr-2" />
      <div>
        <h3 className="text-sm font-medium text-gray-800">Avg Risk</h3>
        <p className="text-2xl font-bold text-gray-900">{(riskStatistics.averageRisk * 100).toFixed(1)}%</p>
      </div>
    </div>
    <p className="text-xs text-gray-600 mt-1">Average probability</p>
  </div>
  
  <div className="p-4 rounded-lg border border-gray-200">
    <div className="flex items-center">
      <AlertTriangle className="w-5 h-5 text-orange-500 mr-2" />
      <div>
        <h3 className="text-sm font-medium text-gray-800">Total Birds</h3>
        <p className="text-2xl font-bold text-gray-900">{riskStatistics.totalBirds}</p>
      </div>
    </div>
    <p className="text-xs text-gray-600 mt-1">Birds counted</p>
  </div>
  
  {/* New Fourth Card - Overall Status */}
  <div className={`p-4 rounded-lg border ${
    riskStatistics.overallStatus === 'Hazardous' 
      ? 'border-red-300 bg-red-50' 
      : 'border-green-300 bg-green-50'
  }`}>
    <div className="flex items-center">
      {riskStatistics.overallStatus === 'Hazardous' ? (
        <ShieldAlert className="w-5 h-5 text-red-600 mr-2" />
      ) : (
        <ShieldCheck className="w-5 h-5 text-green-600 mr-2" />
      )}
      <div>
        <h3 className="text-sm font-medium text-gray-800">Overall Status</h3>
        <p className={`text-2xl font-bold ${
          riskStatistics.overallStatus === 'Hazardous' 
            ? 'text-red-700' 
            : 'text-green-700'
        }`}>
          {riskStatistics.overallStatus === 'Hazardous' ? 'Hazardous' : 'Safe'}
        </p>
      </div>
    </div>
    <div className="mt-2">
      <p className="text-xs text-gray-600">
        {riskStatistics.overallStatus === 'Hazardous' 
          ? `⚠️ ${riskStatistics.hazardousCount} hazardous records`
          : `✓ ${riskStatistics.hazardousCount} hazardous records`
        }
      </p>
      <div className="mt-1">
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className={`h-2 rounded-full ${
              riskStatistics.overallStatus === 'Hazardous' 
                ? 'bg-red-500' 
                : 'bg-green-500'
            }`}
            style={{ 
              width: `${Math.min(100, (riskStatistics.hazardousCount / 4) * 100)}%` 
            }}
          ></div>
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-xs text-gray-500">Safe</span>
          <span className="text-xs text-gray-500">Threshold: 4</span>
          <span className={`text-xs font-medium ${
            riskStatistics.hazardousCount > 4 ? 'text-red-600' : 'text-gray-600'
          }`}>
            {riskStatistics.hazardousCount}/4
          </span>
        </div>
      </div>
    </div>
  </div>
</div>

      {/* Risk Level Distribution */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-3">Risk Level Distribution</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-green-100 p-4 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="font-medium text-green-800">Safe</span>
              <span className="text-lg font-bold text-green-900">{riskStatistics.safeCount}</span>
            </div>
            <p className="text-xs text-green-600 mt-1">Records: {riskStatistics.safeCount}</p>
            {riskStatistics.totalRecords > 0 && (
              <div className="mt-2">
                <div className="w-full bg-green-200 rounded-full h-2">
                  <div 
                    className="bg-green-600 h-2 rounded-full" 
                    style={{ width: `${(riskStatistics.safeCount / riskStatistics.totalRecords) * 100}%` }}
                  ></div>
                </div>
                <p className="text-xs text-green-700 mt-1 text-right">
                  {((riskStatistics.safeCount / riskStatistics.totalRecords) * 100).toFixed(1)}%
                </p>
              </div>
            )}
          </div>
          
          <div className="bg-yellow-100 p-4 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="font-medium text-yellow-800">Moderate Risk</span>
              <span className="text-lg font-bold text-yellow-900">{riskStatistics.highRiskCount}</span>
            </div>
            <p className="text-xs text-yellow-600 mt-1">Records: {riskStatistics.highRiskCount}</p>
            {riskStatistics.totalRecords > 0 && (
              <div className="mt-2">
                <div className="w-full bg-yellow-200 rounded-full h-2">
                  <div 
                    className="bg-yellow-600 h-2 rounded-full" 
                    style={{ width: `${(riskStatistics.highRiskCount / riskStatistics.totalRecords) * 100}%` }}
                  ></div>
                </div>
                <p className="text-xs text-yellow-700 mt-1 text-right">
                  {((riskStatistics.highRiskCount / riskStatistics.totalRecords) * 100).toFixed(1)}%
                </p>
              </div>
            )}
          </div>
          
          <div className="bg-red-100 p-4 rounded-lg relative">
            <div className="flex justify-between items-center">
              <span className="font-medium text-red-800">Hazardous</span>
              <span className="text-lg font-bold text-red-900">{riskStatistics.hazardousCount}</span>
            </div>
            <p className="text-xs text-red-600 mt-1">
              Records: {riskStatistics.hazardousCount} 
              {riskStatistics.hazardousCount > 4 && (
                <span className="ml-2 font-bold">(Threshold Exceeded!)</span>
              )}
            </p>
            {riskStatistics.totalRecords > 0 && (
              <div className="mt-2">
                <div className="w-full bg-red-200 rounded-full h-2">
                  <div 
                    className="bg-red-600 h-2 rounded-full" 
                    style={{ width: `${(riskStatistics.hazardousCount / riskStatistics.totalRecords) * 100}%` }}
                  ></div>
                </div>
                <p className="text-xs text-red-700 mt-1 text-right">
                  {((riskStatistics.hazardousCount / riskStatistics.totalRecords) * 100).toFixed(1)}%
                  {riskStatistics.hazardousCount > 4 && (
                    <span className="ml-1 font-bold">⚠️</span>
                  )}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Chart */}
      <div className="h-[500px] mb-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-3">Bird Activity Over Time</h2>
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            <span className="ml-2 text-gray-600">Loading risk data...</span>
          </div>
        ) : timeSlotData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={timeSlotData}>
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
              
              {/* Bird Count Line Only */}
              <Line
                type="monotone"
                dataKey="totalBirds"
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
              <p className="text-gray-500">No risk data available for the selected filters</p>
              <p className="text-sm text-gray-400 mt-1">
                {selectedDay !== 'All' 
                  ? `Try selecting a different day or check data for ${selectedDay} ${selectedMonth} 2026`
                  : 'Try selecting different date filters'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Detailed Table in Scrollable Container */}
      {timeSlotData.length > 0 && (
        <div className="mt-8">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-semibold text-gray-800">Time Slot Risk Analysis</h2>
            <span className="text-sm text-gray-500">
              {selectedDay !== 'All' 
                ? `Data for ${selectedDay} ${selectedMonth} 2026`
                : `Data for ${selectedMonth} 2026`}
            </span>
          </div>
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto max-h-[400px]">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50 sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time Slot</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Birds</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Records</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {timeSlotData.map((slot, index) => (
                    <tr key={`slot-${index}`} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{slot.time}</td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {slot.totalBirds} birds
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          slot.status === 'Safe' ? 'bg-green-100 text-green-800' :
                          slot.status === 'Moderate Risk' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {slot.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">{slot.recordsCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}