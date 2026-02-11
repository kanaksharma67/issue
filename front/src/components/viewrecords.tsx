"use client"

import { useEffect, useMemo, useState } from "react"
import * as XLSX from 'xlsx'

const API_BASE_URL = "http://localhost:8000"

type RecordType =
  | "all"
  | "dog-walking"
  | "grass-cutting"
  | "pest-control"
  | "pyrotechnics"
  | "bird-watcher"
  | "bird-scarer"
  | "ferro-traplight"
  | "acoustic-devices"
  | "zone-guns"

type Filters = {
  fromDate: string
  fromTime: string
  toDate: string
  toTime: string
}

type UserMap = {
  [userId: string]: {
    name: string
    designation: string
  }
}

function getAuthToken() {
  if (typeof window !== "undefined") {
    return localStorage.getItem("access_token")
  }
  return null
}

// Function to get current user's info from localStorage
function getCurrentUserInfo() {
  if (typeof window !== "undefined") {
    const userStr = localStorage.getItem("user")
    if (userStr) {
      try {
        return JSON.parse(userStr)
      } catch (e) {
        return null
      }
    }
  }
  return null
}

export default function ViewRecords() {
  const [records, setRecords] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedMethods, setSelectedMethods] = useState<RecordType[]>(["all"])
  const [error, setError] = useState("")
  const [filters, setFilters] = useState<Filters>({
    fromDate: "",
    fromTime: "",
    toDate: "",
    toTime: "",
  })
  const [exportLoading, setExportLoading] = useState(false)
  const [userMap, setUserMap] = useState<UserMap>({})
  const [currentUser, setCurrentUser] = useState<any>(null)

  // Available methods with display names
  const methods = [
    { id: "all", label: "All Methods" },
    { id: "dog-walking", label: "Dog Walking" },
    { id: "grass-cutting", label: "Grass Cutting" },
    { id: "pest-control", label: "Pest Control" },
    { id: "pyrotechnics", label: "Pyrotechnics" },
    { id: "bird-watcher", label: "Bird Watcher" },
    { id: "bird-scarer", label: "Bird Scarer" },
    { id: "ferro-traplight", label: "Ferro Traplight" },
    { id: "acoustic-devices", label: "Acoustic Devices" },
    { id: "zone-guns", label: "Zone Guns" }
  ]

  // Handle checkbox change
  const handleMethodChange = (methodId: RecordType) => {
    if (methodId === "all") {
      // If "All Methods" is selected, clear all other selections
      setSelectedMethods(["all"])
    } else {
      // Remove "all" from selections if any specific method is selected
      const newSelections = selectedMethods.filter(m => m !== "all")
      
      // Toggle the method
      if (selectedMethods.includes(methodId)) {
        // Remove the method if already selected
        setSelectedMethods(newSelections.filter(m => m !== methodId))
      } else {
        // Add the method if not selected
        setSelectedMethods([...newSelections, methodId])
      }
    }
  }

  // Fetch users to get designations
  const fetchUsers = async () => {
    try {
      const token = getAuthToken()
      if (!token) return

      // First try the /api/users endpoint
      try {
        const response = await fetch(`${API_BASE_URL}/api/users`, {
          headers: { Authorization: `Bearer ${token}` },
        })

        if (response.ok) {
          const users = await response.json()
          const map: UserMap = {}
          users.forEach((user: any) => {
            map[user.id] = {
              name: user.name,
              designation: user.designation || "Staff"
            }
          })
          setUserMap(map)
          console.log("✓ Users fetched successfully:", users.length)
          return
        }
      } catch (err) {
        console.log("Users endpoint not available, falling back to single user")
      }

      // Fallback: Get current user from localStorage
      const currentUserInfo = getCurrentUserInfo()
      if (currentUserInfo) {
        const map: UserMap = {
          [currentUserInfo.id]: {
            name: currentUserInfo.name,
            designation: currentUserInfo.designation || "Staff"
          }
        }
        setUserMap(map)
        console.log("✓ Using current user info")
      }
      
    } catch (err) {
      console.error("Failed to fetch users:", err)
    }
  }

  // Format operator name with designation
  const formatOperatorName = (record: any) => {
    const userId = record.user_id
    const operatorName = record.operator_staff_name || ""
    
    // If we have user info from userMap
    if (userId && userMap[userId]) {
      const user = userMap[userId]
      return `${user.name} (${user.designation})`
    }
    
    // Check if operator name already contains designation in parentheses
    if (operatorName.includes("(") && operatorName.includes(")")) {
      return operatorName
    }
    
    // If operator name exists but we don't have designation, return just the name
    if (operatorName) {
      return operatorName
    }
    
    // If no operator name, use current user info
    if (currentUser) {
      return `${currentUser.name} (${currentUser.designation || "Staff"})`
    }
    
    return "Unknown"
  }

  const fetchRecords = async () => {
    setLoading(true)
    setError("")

    try {
      const token = getAuthToken()
      if (!token) throw new Error("Authentication required")

      let allRecords: any[] = []
      
      if (selectedMethods.includes("all")) {
        // Fetch all records
        const response = await fetch(
          `${API_BASE_URL}/api/all-records`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        )

        if (response.status === 401) {
          localStorage.removeItem("access_token")
          localStorage.removeItem("user")
          throw new Error("Session expired. Please login again.")
        }

        if (!response.ok) {
          throw new Error(`Failed to fetch records: ${response.status}`)
        }

        const data = await response.json()
        allRecords = Array.isArray(data) ? data : []
      } else {
        // Fetch selected methods
        const fetchPromises = selectedMethods.map(method => 
          fetch(`${API_BASE_URL}/api/${method}`, {
            headers: { Authorization: `Bearer ${token}` },
          }).then(async response => {
            if (!response.ok) {
              console.error(`Failed to fetch ${method}: ${response.status}`)
              return []
            }
            const data = await response.json()
            // Add method type to each record for identification
            return Array.isArray(data) ? data.map(record => ({
              ...record,
              method_type: method
            })) : []
          })
        )

        const results = await Promise.all(fetchPromises)
        allRecords = results.flat()
      }
      
      // Transform records to include formatted operator names
      const transformedRecords = allRecords.map(record => ({
        ...record,
        operator_staff_name: formatOperatorName(record)
      }))
      
      setRecords(transformedRecords)
    } catch (err: any) {
      setError(err.message || "Failed to fetch records")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // Get current user info
    const userInfo = getCurrentUserInfo()
    setCurrentUser(userInfo)
    
    // Fetch users
    fetchUsers()
  }, [])

  useEffect(() => {
    fetchRecords()
  }, [selectedMethods, userMap])

  const filteredRecords = useMemo(() => {
    if (!filters.fromDate && !filters.toDate) return records

    const from = filters.fromDate
      ? new Date(`${filters.fromDate} ${filters.fromTime || "00:00"}`)
      : null
    const to = filters.toDate
      ? new Date(`${filters.toDate} ${filters.toTime || "23:59"}`)
      : null

    return records.filter((r) => {
      const ts = r.created_at || r.timestamp
      if (!ts) return true
      const d = new Date(ts)
      if (from && d < from) return false
      if (to && d > to) return false
      return true
    })
  }, [records, filters])

  const tableColumns = useMemo(() => {
    if (!filteredRecords.length) return []
    
    // Get all unique columns from all records
    const allColumns = new Set<string>()
    filteredRecords.forEach(record => {
      Object.keys(record).forEach(key => {
        allColumns.add(key)
      })
    })
    
    // Ensure operator_staff_name is included even if empty
    if (!allColumns.has('operator_staff_name')) {
      allColumns.add('operator_staff_name')
    }
    
    return Array.from(allColumns).sort()
  }, [filteredRecords])

  // Format table name for display
  const formatTableName = (tableName: string) => {
    return tableName
      .replace(/_/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase())
  }

  // Frontend export - fetches all tables and creates Excel with multiple sheets
  const onExportFrontend = async () => {
    setError("")
    setExportLoading(true)
    
    try {
      const token = getAuthToken()
      if (!token) throw new Error("Authentication required")

      // All tables from your backend
      const tables = [
        { name: "Dog Walking", endpoint: "dog-walking" },
        { name: "Grass Cutting", endpoint: "grass-cutting" },
        { name: "Pest Control", endpoint: "pest-control" },
        { name: "Pyrotechnics", endpoint: "pyrotechnics" },
        { name: "Bird Watcher", endpoint: "bird-watcher" },
        { name: "Bird Scarer", endpoint: "bird-scarer" },
        { name: "Ferro Traplight", endpoint: "ferro-traplight" },
        { name: "Acoustic Devices", endpoint: "acoustic-devices" },
        { name: "Zone Guns", endpoint: "zone-guns" }
      ]

      // Create Excel workbook
      const wb = XLSX.utils.book_new()

      // Fetch data for each table and add as separate sheet
      for (const table of tables) {
        try {
          const response = await fetch(
            `${API_BASE_URL}/api/${table.endpoint}`,
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          )

          if (response.ok) {
            const data = await response.json()
            if (Array.isArray(data) && data.length > 0) {
              // Transform data to include designations
              const transformedData = data.map((record: any) => {
                const userId = record.user_id
                const originalOperator = record.operator_staff_name || ""
                
                // Try to get user from userMap
                if (userId && userMap[userId]) {
                  const user = userMap[userId]
                  return {
                    ...record,
                    operator_staff_name: `${user.name} (${user.designation})`
                  }
                }
                
                // If no userMap entry, format with current user or original
                const formattedName = formatOperatorName(record)
                return {
                  ...record,
                  operator_staff_name: formattedName
                }
              })
              
              // Convert to worksheet
              const ws = XLSX.utils.json_to_sheet(transformedData)
              // Add to workbook
              XLSX.utils.book_append_sheet(wb, ws, table.name)
              console.log(`✓ Added sheet: ${table.name} with ${data.length} rows`)
            } else {
              // Create empty sheet with message
              const emptyData = [{ message: `No data found in ${table.name}` }]
              const ws = XLSX.utils.json_to_sheet(emptyData)
              XLSX.utils.book_append_sheet(wb, ws, table.name)
              console.log(`⚠ Empty sheet: ${table.name}`)
            }
          } else {
            throw new Error(`HTTP ${response.status}`)
          }
        } catch (err) {
          console.error(`Failed to fetch ${table.name}:`, err)
          // Create error sheet
          const errorData = [{ error: `Failed to load ${table.name} data: ${err}` }]
          const ws = XLSX.utils.json_to_sheet(errorData)
          XLSX.utils.book_append_sheet(wb, ws, `${table.name} (Error)`)
        }
      }

      // Generate Excel file
      const excelBuffer = XLSX.write(wb, { 
        bookType: 'xlsx', 
        type: 'array' 
      })
      
      // Create blob
      const blob = new Blob([excelBuffer], { 
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
      })
      
      // Create download link
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `bird_mitigation_report_${new Date().toISOString().slice(0, 10)}.xlsx`
      document.body.appendChild(a)
      a.click()
      
      // Cleanup
      setTimeout(() => {
        a.remove()
        window.URL.revokeObjectURL(url)
      }, 100)
      
      console.log("✓ Excel file generated successfully!")
      
    } catch (err: any) {
      console.error("Export error:", err)
      setError(`Export failed: ${err.message}`)
    } finally {
      setExportLoading(false)
    }
  }

  // Use backend export endpoint
  const onExportBackend = async () => {
    setError("")
    setExportLoading(true)
    
    try {
      const token = getAuthToken()
      if (!token) throw new Error("Authentication required")

      const response = await fetch(`${API_BASE_URL}/api/export`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        }
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Server error: ${response.status} - ${errorText}`)
      }

      // Get the blob from response
      const blob = await response.blob()
      
      // Extract filename from Content-Disposition header or use default
      let filename = `bird_mitigation_export_${new Date().toISOString().slice(0, 10)}.xlsx`
      const contentDisposition = response.headers.get('Content-Disposition')
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="?([^"]+)"?/)
        if (match && match[1]) {
          filename = match[1]
        }
      }
      
      // Create download link
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      
      // Cleanup
      setTimeout(() => {
        a.remove()
        window.URL.revokeObjectURL(url)
      }, 100)
      
      console.log("✓ Backend export successful!")
      
    } catch (err: any) {
      console.error("Backend export error:", err)
      setError(`Export failed: ${err.message}`)
      // Fallback to frontend export
      await onExportFrontend()
    } finally {
      setExportLoading(false)
    }
  }

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem("access_token")
    localStorage.removeItem("user")
    window.location.href = "/login"
  }

  // Format cell value for display
  const formatCellValue = (record: any, column: string) => {
    const value = record[column]
    
    // Special handling for operator_staff_name column
    if (column === 'operator_staff_name') {
      return formatOperatorName(record)
    }
    
    // Special handling for table_name column
    if (column === 'table_name') {
      return formatTableName(value || "")
    }
    
    // Format date columns
    if ((column.includes('date') || column.includes('timestamp') || column === 'created_at') && value) {
      try {
        const date = new Date(value)
        if (!isNaN(date.getTime())) {
          return date.toLocaleString()
        }
      } catch (e) {
        // If date parsing fails, return the original value
      }
    }
    
    // Return the value or empty string
    return value !== null && value !== undefined ? String(value) : "-"
  }

  // Get display name for selected methods
  const getSelectedMethodsDisplay = () => {
    if (selectedMethods.includes("all")) {
      return "All Methods"
    }
    if (selectedMethods.length === 0) {
      return "No methods selected"
    }
    return selectedMethods.map(method => 
      methods.find(m => m.id === method)?.label || formatTableName(method)
    ).join(", ")
  }

  return (
    <div className="p-6 bg-white rounded-lg border border-gray-200">
      <div className="flex flex-col gap-4">
        {/* Header with logout */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Bird Mitigation Records</h1>
            {currentUser && (
              <p className="text-sm text-gray-600">
                Logged in as: {currentUser.name} ({currentUser.designation || "Staff"})
              </p>
            )}
          </div>
          {/* <button
            onClick={handleLogout}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
          >
            Logout
          </button> */}
        </div>

        {/* Method Selection - Checkboxes */}
        <div className="border-b pb-4">
          <label className="block text-sm font-medium mb-3">Select Methods to View</label>
          <div className="flex flex-wrap gap-4">
            {methods.map((method) => (
              <div key={method.id} className="flex items-center">
                <input
                  type="checkbox"
                  id={`method-${method.id}`}
                  checked={selectedMethods.includes(method.id as RecordType)}
                  onChange={() => handleMethodChange(method.id as RecordType)}
                  className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label
                  htmlFor={`method-${method.id}`}
                  className="ml-2 text-sm text-gray-700"
                >
                  {method.label}
                </label>
              </div>
            ))}
            <button
              onClick={() => setSelectedMethods(["all"])}
              className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
            >
              Select All
            </button>
            <button
              onClick={() => setSelectedMethods([])}
              className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
            >
              Clear All
            </button>
          </div>
          <div className="mt-2 text-sm text-gray-600">
            Selected: {getSelectedMethodsDisplay()}
          </div>
        </div>

        {/* Filters and Controls */}
        <div className="flex flex-wrap gap-4 items-end border-b pb-4">
          <button
            onClick={() => {
              fetchUsers()
              fetchRecords()
            }}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 h-10"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>

          <div className="flex gap-2">
            <button
              onClick={onExportFrontend}
              disabled={exportLoading}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
            >
              {exportLoading ? "Generating..." : "Export All (Frontend)"}
            </button>

            <button
              onClick={onExportBackend}
              disabled={exportLoading}
              className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50"
            >
              {exportLoading ? "Generating..." : "Export All (Backend)"}
            </button>
          </div>
        </div>

        {/* Date Filters */}
        <div className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="block text-sm font-medium mb-1">From Date</label>
            <input
              type="date"
              value={filters.fromDate}
              onChange={(e) => setFilters({...filters, fromDate: e.target.value})}
              className="px-3 py-2 border rounded"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">From Time</label>
            <input
              type="time"
              value={filters.fromTime}
              onChange={(e) => setFilters({...filters, fromTime: e.target.value})}
              className="px-3 py-2 border rounded"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">To Date</label>
            <input
              type="date"
              value={filters.toDate}
              onChange={(e) => setFilters({...filters, toDate: e.target.value})}
              className="px-3 py-2 border rounded"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">To Time</label>
            <input
              type="time"
              value={filters.toTime}
              onChange={(e) => setFilters({...filters, toTime: e.target.value})}
              className="px-3 py-2 border rounded"
            />
          </div>
          <button
            onClick={() => setFilters({
              fromDate: "",
              fromTime: "",
              toDate: "",
              toTime: "",
            })}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
          >
            Clear Filters
          </button>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded text-red-700">
            <strong>Error:</strong> {error}
          </div>
        )}

        {/* Info Box */}
        {/* <div className="p-4 bg-blue-50 border border-blue-200 rounded text-blue-700 text-sm">
          <p className="font-medium mb-2">Operator Information:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Operator names show with designation in parentheses: e.g., "Kanak (Supervisor)"</li>
            <li>Designations are fetched from the user database or current session</li>
            <li>Export files will also include designations in the operator column</li>
            <li>Currently showing: {Object.keys(userMap).length} user(s) loaded</li>
          </ul>
        </div> */}

        {/* Records Summary */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="bg-blue-50 p-4 rounded border">
            <p className="text-sm text-blue-600">Total Records</p>
            <p className="text-2xl font-bold">{filteredRecords.length}</p>
          </div>
          <div className="bg-green-50 p-4 rounded border">
            <p className="text-sm text-green-600">Current View</p>
            <p className="text-lg font-bold truncate" title={getSelectedMethodsDisplay()}>
              {selectedMethods.length > 2 
                ? `${selectedMethods.length} Methods`
                : getSelectedMethodsDisplay()}
            </p>
          </div>
          <div className="bg-purple-50 p-4 rounded border">
            <p className="text-sm text-purple-600">Date Range</p>
            <p className="font-medium">
              {filters.fromDate ? filters.fromDate : "Start"} 
              {" → "}
              {filters.toDate ? filters.toDate : "Now"}
            </p>
          </div>
          <div className="bg-yellow-50 p-4 rounded border">
            <p className="text-sm text-yellow-600">Users Loaded</p>
            <p className="text-2xl font-bold">{Object.keys(userMap).length}</p>
          </div>
        </div>

        {/* Records Table */}
        {filteredRecords.length > 0 ? (
          <div className="overflow-x-auto border rounded mt-4">
            <div className="flex justify-between items-center p-4 bg-gray-50 border-b">
              <div>
                <span className="font-medium">
                  {getSelectedMethodsDisplay()}
                </span>
                <span className="text-sm text-gray-600 ml-2">
                  ({filteredRecords.length} records found)
                </span>
              </div>
              <div className="text-sm text-gray-500">
                Sorted by: Most recent first
              </div>
            </div>
            <div className="overflow-x-auto max-h-[500px]">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    {tableColumns.map((c) => (
                      <th 
                        key={c} 
                        className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider bg-gray-50"
                      >
                        {c.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredRecords.map((r, i) => (
                    <tr 
                      key={i} 
                      className={`hover:bg-gray-50 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
                    >
                      {tableColumns.map((c) => (
                        <td 
                          key={c} 
                          className="px-4 py-3 text-sm text-gray-900 max-w-xs truncate"
                          title={formatCellValue(r, c)}
                        >
                          {formatCellValue(r, c)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-gray-500 border rounded">
            {loading ? (
              <div className="flex flex-col items-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
                <p>Loading records...</p>
              </div>
            ) : (
              <div>
                <p className="text-lg mb-2">No records found</p>
                <p className="text-sm text-gray-600">
                  {selectedMethods.length === 0 
                    ? "Please select at least one method to view records"
                    : "No records match your filters. Try clearing the date filters or selecting different methods."}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Footer Info */}
        <div className="text-xs text-gray-500 mt-4 pt-4 border-t">
          {/* <p>Note: Records are fetched in real-time from the database. Export files contain data from all tables.</p> */}
          <p>Backend URL: {API_BASE_URL} | Last updated: {new Date().toLocaleTimeString()}</p>
        </div>
      </div>
    </div>
  )
}