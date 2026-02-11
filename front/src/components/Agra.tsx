"use client"

import type React from "react"

import { useState } from "react"
import { useNavigate } from "react-router-dom"
import AirportGrid from "../components/image"
import { ChevronDown, Search, Settings, Bell, User, LogOut, UserCircle, Shield } from "lucide-react"
import ViewRecords from "./viewrecords"
import { useAuth } from "../contexts/auth-context"
import logo2 from "../assets/Logo2.png"

const API_BASE_URL = "http://localhost:8000"

const birdActivityOptions = ["Increased", "Decreased", "No Change", "Slight Decrease", "Slight Increase"]

const dropdownOptions = {
  model: [
    "Dog Patrol / Dog Control Actions",
    "Grass Cutting / Habitat Management",
    "Pest Control Actions",
    "Pyrotechnics (Firecrackers / Gunshots)",
    "Bird Watcher",
    "Bird Scarer",
    "Ferro Traplight",
    "Acoustic Devices",
    "Zone Guns",
    "Any Other", // Added "Any Other" option
  ],

  // GRASS CUTTING OPTIONS
  grassHeightBefore: ["0-10 cm", "10-30 cm", "30-60 cm", "60-100 cm"],
  grassHeightAfter: ["0-10 cm", "10-30 cm", "30-60 cm", "60-100 cm"],
  technique: ["mower_ride_on", "brush_cutter", "tractor", "manual", "mechanical", "chemical", "mixed"],
  grassType: ["mixed-grass", "weed-dominant", "moisture-loving"],

  // PEST CONTROL OPTIONS
  targetPest: ["Rodents", "Insects", "Reptiles", "Waste-feeding pests", "Aquatic pests", "Birds", "Mammals"],
  chemicalUsed: [
    "Rodenticides",
    "Insecticides - Pyrethroids",
    "Insecticides - Organophosphates",
    "Larvicides",
    "Repellents",
    "Herbicides",
    "Fungicides",
    "Biocides",
  ],
  wasteRemoval: ["Yes", "No"],

  // DOG PATROL OPTIONS
  dogCount: [
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    "10",
    "11",
    "12",
    "13",
    "14",
    "15",
    "16",
    "17",
    "18",
    "19",
    "20",
  ],
  dogsWithHandler: ["Yes", "No"],

  // PYROTECHNICS OPTIONS
  pyrotechnicType: ["shell-cracker", "screamer", "gun-fire", "firecracker", "rocket-bird-scare", "blank-shot"],
  gunLauncherUsed: ["shotgun", "launcher", "head_thrown", "hand-held", "vehicle-mounted"],

  // FERRO TRAPLIGHT OPTIONS
  insectCount: ["1-10", "11-20", "21-30", "31-40", "41-50", "51-100", "101-200", "201+"],
  speciesFound: ["Moths", "Beetles", "Flies", "Mosquitoes", "Other Insects", "Mixed Species"],

  // ACOUSTIC DEVICES OPTIONS
  callType: ["distress", "predator", "mixed", "alert_signal", "territorial_call", "alarm_call"],
  callUsed: ["falcon", "hawk", "eagle", "owl", "crow", "multiple_birds"],
}

interface FormData {
  model: string
  dateFrom: string
  dateTo: string
  fromTimestamp: string
  toTimestamp: string
  selectedLocations: string[]

  // COMMON FIELDS
  areaCovered: string
  location: string
  operatorStaffName: string
  notesRemarks: string
  birdActivityAfter: string

  // GRASS CUTTING
  noOfLabour: string
  grassHeightBefore: string
  grassHeightAfter: string
  technique: string
  grassType: string

  // PEST CONTROL
  quantity: string
  targetPest: string
  chemicalUsed: string
  wasteRemoval: string

  // DOG PATROL
  dogCount: string
  dogsWithHandler: string
  patrolDurationMinutes: string
  birdsCaught: string
  eggsCaught: string

  // PYROTECHNICS
  pyrotechnicType: string
  sixShotGunQty: string
  crackersQty: string
  dbblPagGuns: string
  roundsFired: string
  gunLauncherUsed: string

  // BIRD WATCHER
  watchersDeployed: string

  // BIRD SCARER
  scarersDeployed: string

  // FERRO TRAPLIGHT
  insectCount: string
  speciesFound: string

  // ACOUSTIC DEVICES
  callType: string
  callUsed: string
  callDuration: string
  volumeIntensity: string

  // ZONE GUNS
  zoneGunCount: string

  // ANY OTHER MODEL
  anyOtherModel: string
}

export default function Agra() {
  const { user, logout, token } = useAuth()
  const navigate = useNavigate()

  const initialFormData: FormData = {
    model: "Dog Patrol / Dog Control Actions",
    dateFrom: "",
    dateTo: "",
    fromTimestamp: "",
    toTimestamp: "",
    selectedLocations: [],

    // COMMON FIELDS
    areaCovered: "",
    location: "",
    operatorStaffName: user?.name || "",
    notesRemarks: "",
    birdActivityAfter: "",

    // GRASS CUTTING
    noOfLabour: "",
    grassHeightBefore: "",
    grassHeightAfter: "",
    technique: "",
    grassType: "",

    // PEST CONTROL
    quantity: "",
    targetPest: "",
    chemicalUsed: "",
    wasteRemoval: "",

    // DOG PATROL
    dogCount: "",
    dogsWithHandler: "",
    patrolDurationMinutes: "",
    birdsCaught: "0",
    eggsCaught: "0",

    // PYROTECHNICS
    pyrotechnicType: "",
    sixShotGunQty: "",
    crackersQty: "",
    dbblPagGuns: "",
    roundsFired: "",
    gunLauncherUsed: "",

    // BIRD WATCHER
    watchersDeployed: "",

    // BIRD SCARER
    scarersDeployed: "",

    // FERRO TRAPLIGHT
    insectCount: "",
    speciesFound: "",

    // ACOUSTIC DEVICES
    callType: "",
    callUsed: "",
    callDuration: "",
    volumeIntensity: "",

    // ZONE GUNS
    zoneGunCount: "",

    // ANY OTHER MODEL
    anyOtherModel: "",
  }

  const [formData, setFormData] = useState<FormData>(initialFormData)
  const [openDropdown, setOpenDropdown] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [showViewRecords, setShowViewRecords] = useState(false)
  const [showUserDropdown, setShowUserDropdown] = useState(false)

  const handleLogout = () => {
    logout()
    navigate("/login")
  }

  const handleDropdownChange = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setOpenDropdown(null)
  }

  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  // Calculate area in square meters (each grid = 200 sq m)
  const calculateArea = (grids: string[]) => {
    const gridCount = grids.length
    return gridCount * 200
  }

  const handleGridSelect = (selectedGrids: string[]) => {
    const areaInMeters = calculateArea(selectedGrids)
    
    // Format the area covered text with area calculation
    const locationsText = selectedGrids.join(", ")
    const areaCoveredText = selectedGrids.length > 0 
      ? `${locationsText} (${areaInMeters} m²)`
      : ""

    setFormData((prev) => ({
      ...prev,
      selectedLocations: selectedGrids,
      areaCovered: areaCoveredText,
      location: locationsText,
    }))
  }

  const toggleDropdown = (dropdown: string) => {
    setOpenDropdown(openDropdown === dropdown ? null : dropdown)
  }

  const toggleUserDropdown = () => {
    setShowUserDropdown(!showUserDropdown)
  }

  const closeUserDropdown = () => {
    setShowUserDropdown(false)
  }

  const isFormValid = () => {
    // Common validation for all forms
    if (!formData.dateFrom || !formData.dateTo || !formData.fromTimestamp || !formData.toTimestamp) {
      return false
    }
    if (!formData.selectedLocations.length) return false
    if (!formData.birdActivityAfter) return false

    // If "Any Other" is selected, validate the custom model name
    if (formData.model === "Any Other") {
      return !!formData.anyOtherModel?.trim()
    }

    // Model-specific validation for predefined models
    switch (formData.model) {
      case "Dog Patrol / Dog Control Actions":
        return !!formData.dogCount && !!formData.dogsWithHandler

      case "Grass Cutting / Habitat Management":
        return !!formData.grassHeightBefore && !!formData.grassHeightAfter

      case "Pest Control Actions":
        return !!formData.targetPest && !!formData.chemicalUsed

      case "Pyrotechnics (Firecrackers / Gunshots)":
        return !!formData.pyrotechnicType

      case "Bird Watcher":
        return !!formData.watchersDeployed

      case "Bird Scarer":
        return !!formData.scarersDeployed

      case "Ferro Traplight":
        return !!formData.insectCount

      case "Acoustic Devices":
        return !!formData.callType && !!formData.callUsed

      case "Zone Guns":
        return !!formData.zoneGunCount

      default:
        return false
    }
  }

  // Format date to YYYY-MM-DD
  const formatDate = (dateStr: string) => {
    if (!dateStr) return new Date().toISOString().split("T")[0]

    // Handle DD-MM-YYYY format
    const parts = dateStr.split("-")
    if (parts.length === 3) {
      const day = parts[0].padStart(2, "0")
      const month = parts[1].padStart(2, "0")
      const year = parts[2].length === 2 ? `20${parts[2]}` : parts[2]
      return `${year}-${month}-${day}`
    }

    return dateStr
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(null)

    try {
      if (!token) {
        throw new Error("Authentication required. Please login first.")
      }

      // Calculate area for database
      const areaInMeters = calculateArea(formData.selectedLocations)
      const locationsText = formData.selectedLocations.join(", ")

      // Prepare common data for all models - include area in meters
      const commonData = {
        date_from: formatDate(formData.dateFrom),
        date_to: formatDate(formData.dateTo),
        from_timestamp: formData.fromTimestamp || "00:00",
        to_timestamp: formData.toTimestamp || "00:00",
        area_covered: `${locationsText} (${areaInMeters} m²)`, // Include area in meters
        location: locationsText,
        area_in_meters: areaInMeters, // Add separate field for area in meters
        operator_staff_name: formData.operatorStaffName || user?.name,
        notes_remarks: formData.notesRemarks || "",
        bird_activity_after: formData.birdActivityAfter || "",
      }

      let endpoint = ""
      let payload = {}

      // Determine which model to use (custom or predefined)
      const modelToUse = formData.model === "Any Other" ? formData.anyOtherModel : formData.model

      switch (modelToUse) {
        case "Dog Patrol / Dog Control Actions":
          endpoint = "/api/dog-walking"
          payload = {
            ...commonData,
            dog_count: formData.dogCount ? Number.parseInt(formData.dogCount) : null,
            dogs_with_handler: formData.dogsWithHandler.toLowerCase(),
            patrol_duration_minutes: formData.patrolDurationMinutes
              ? Number.parseInt(formData.patrolDurationMinutes)
              : null,
            birds_caught: formData.birdsCaught ? Number.parseInt(formData.birdsCaught) : 0,
            eggs_caught: formData.eggsCaught ? Number.parseInt(formData.eggsCaught) : 0,
          }
          break

        case "Grass Cutting / Habitat Management":
          endpoint = "/api/grass-cutting"
          payload = {
            ...commonData,
            no_of_labour: formData.noOfLabour ? Number.parseInt(formData.noOfLabour) : null,
            grass_height_before: formData.grassHeightBefore,
            grass_height_after: formData.grassHeightAfter,
            technique: formData.technique,
            grass_type: formData.grassType,
          }
          break

        case "Pest Control Actions":
          endpoint = "/api/pest-control"
          payload = {
            ...commonData,
            quantity: formData.quantity || "",
            target_pest: formData.targetPest,
            chemical_used: formData.chemicalUsed,
            waste_removal: formData.wasteRemoval.toLowerCase(),
            technique: formData.technique || "",
          }
          break

        case "Pyrotechnics (Firecrackers / Gunshots)":
          endpoint = "/api/pyrotechnics"
          payload = {
            ...commonData,
            pyrotechnic_type: formData.pyrotechnicType,
            six_shot_gun_qty: formData.sixShotGunQty ? Number.parseInt(formData.sixShotGunQty) : null,
            crackers_qty: formData.crackersQty ? Number.parseInt(formData.crackersQty) : null,
            dbbl_pag_guns: formData.dbblPagGuns ? Number.parseInt(formData.dbblPagGuns) : null,
            rounds_fired: formData.roundsFired ? Number.parseInt(formData.roundsFired) : null,
            gun_launcher_used: formData.gunLauncherUsed,
          }
          break

        case "Bird Watcher":
          endpoint = "/api/bird-watcher"
          payload = {
            ...commonData,
            watchers_deployed: formData.watchersDeployed ? Number.parseInt(formData.watchersDeployed) : null,
          }
          break

        case "Bird Scarer":
          endpoint = "/api/bird-scarer"
          payload = {
            ...commonData,
            scarers_deployed: formData.scarersDeployed ? Number.parseInt(formData.scarersDeployed) : null,
          }
          break

        case "Ferro Traplight":
          endpoint = "/api/ferro-traplight"
          payload = {
            ...commonData,
            insect_count: formData.insectCount ? Number.parseInt(formData.insectCount.split("-")[0]) : null,
            species_found: formData.speciesFound,
          }
          break

        case "Acoustic Devices":
          endpoint = "/api/acoustic-devices"
          payload = {
            ...commonData,
            call_used: formData.callUsed,
            call_type: formData.callType,
            call_duration: formData.callDuration,
            volume_intensity: formData.volumeIntensity ? Number.parseInt(formData.volumeIntensity) : null,
          }
          break

        case "Zone Guns":
          endpoint = "/api/zone-guns"
          payload = {
            ...commonData,
            zone_gun_count: formData.zoneGunCount ? Number.parseInt(formData.zoneGunCount) : null,
          }
          break

        default:
          // For custom models, use a generic endpoint
          endpoint = "/api/generic-model"
          payload = {
            ...commonData,
            model_name: modelToUse,
            custom_data: {
              // Include any relevant form data for custom models
              notes: formData.notesRemarks,
            },
          }
      }

      const fullUrl = `${API_BASE_URL}${endpoint}`
      console.log("Submitting to:", fullUrl)
      console.log("Payload:", payload)
      console.log("Token available:", !!token)

      // Test if backend is accessible first
      try {
        const healthCheck = await fetch(`${API_BASE_URL}/health`, {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
        })

        if (!healthCheck.ok) {
          throw new Error(`Backend health check failed. Status: ${healthCheck.status}`)
        }

        const healthData = await healthCheck.json()
        console.log("Backend health:", healthData)
      } catch (healthError) {
        console.error("Backend health check error:", healthError)
        throw new Error("Backend server is not accessible. Please make sure it's running on http://localhost:8000")
      }

      const response = await fetch(fullUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      })

      console.log("Response status:", response.status)
      console.log("Response headers:", Object.fromEntries(response.headers.entries()))

      const responseText = await response.text()
      console.log("Response body:", responseText)

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error(
            `API endpoint not found: ${fullUrl}. Please check if the backend is running and has this endpoint.`,
          )
        }

        let errorMessage = `Failed to submit ${modelToUse} data (Status: ${response.status})`

        try {
          const errorData = JSON.parse(responseText)
          console.log("Error data:", errorData)

          if (Array.isArray(errorData.detail)) {
            errorMessage = errorData.detail
              .map((err: any) => err.msg || err.loc?.join(".") || JSON.stringify(err))
              .join(", ")
          } else if (typeof errorData.detail === "string") {
            errorMessage = errorData.detail
          } else if (errorData.message) {
            errorMessage = errorData.message
          }
        } catch (parseError) {
          errorMessage = responseText || errorMessage
        }

        throw new Error(errorMessage)
      }

      const result = JSON.parse(responseText)
      setSuccess(`${modelToUse} record created successfully! Record ID: ${result.id}`)

      // Reset form after successful submission
      setFormData({ ...initialFormData, operatorStaffName: user?.name || "" })
    } catch (err: any) {
      setError(err.message || "Failed to submit form. Please try again.")
      console.error("Submission error details:", {
        message: err.message,
        stack: err.stack,
        formData: formData,
      })
    } finally {
      setLoading(false)
    }
  }

  const renderDropdown = (label: string, field: keyof FormData, options: string[]) => (
    <div>
      <label className="block text-sm font-semibold text-gray-800 mb-2 font-sans">{label}</label>
      <div className="relative">
        <button
          type="button"
          onClick={() => toggleDropdown(field)}
          className="w-full px-4 py-2.5 border border-gray-300 rounded bg-white text-gray-700 flex items-center justify-between hover:bg-gray-50 text-sm font-sans"
        >
          <span>{formData[field] || "Select an option"}</span>
          <ChevronDown size={18} />
        </button>

        {openDropdown === field && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded shadow-lg z-10 max-h-48 overflow-y-auto">
            {options.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => handleDropdownChange(field, option)}
                className="w-full px-4 py-2 text-left hover:bg-blue-50 text-gray-700 text-sm font-sans"
              >
                {option}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )

  const renderTextInput = (label: string, field: keyof FormData, placeholder = "", type = "text") => (
    <div>
      <label className="block text-sm font-semibold text-gray-800 mb-2 font-sans">{label}</label>
      <input
        type={type}
        placeholder={placeholder}
        value={formData[field]}
        onChange={(e) => handleInputChange(field, e.target.value)}
        className="w-full px-4 py-2.5 border border-gray-300 rounded text-gray-700 placeholder-gray-400 text-sm font-sans"
        readOnly={field === "areaCovered"} // Make areaCovered read-only
      />
    </div>
  )

  const renderNumberInput = (label: string, field: keyof FormData, placeholder = "") => (
    <div>
      <label className="block text-sm font-semibold text-gray-800 mb-2 font-sans">{label}</label>
      <input
        type="number"
        placeholder={placeholder}
        value={formData[field]}
        onChange={(e) => handleInputChange(field, e.target.value)}
        className="w-full px-4 py-2.5 border border-gray-300 rounded text-gray-700 placeholder-gray-400 text-sm font-sans"
        min="0"
      />
    </div>
  )

  // Render the specific form fields based on selected model
  const renderModelSpecificForm = () => {
    // If "Any Other" is selected, don't show any predefined model form
    if (formData.model === "Any Other") {
      return null
    }

    switch (formData.model) {
      case "Dog Patrol / Dog Control Actions":
        return (
          <div className="mb-8 p-6 bg-blue-50 rounded border border-blue-200">
            <h2 className="text-lg font-semibold text-gray-900 mb-6 font-sans">Dog Patrol / Dog Control Actions</h2>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>{renderDropdown("Dog Count", "dogCount", dropdownOptions.dogCount)}</div>
              <div>{renderDropdown("Dogs with Handler", "dogsWithHandler", dropdownOptions.dogsWithHandler)}</div>
            </div>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>
                {renderNumberInput("Patrol Duration (minutes)", "patrolDurationMinutes", "Enter duration in minutes")}
              </div>
              <div>{renderNumberInput("Birds Caught", "birdsCaught", "Enter number of birds caught")}</div>
            </div>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>{renderNumberInput("Eggs Caught", "eggsCaught", "Enter number of eggs caught")}</div>
            </div>
          </div>
        )

      case "Grass Cutting / Habitat Management":
        return (
          <div className="mb-8 p-6 bg-green-50 rounded border border-green-200">
            <h2 className="text-lg font-semibold text-gray-900 mb-6 font-sans">Grass Cutting / Habitat Management</h2>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>{renderNumberInput("Number of Labour", "noOfLabour", "Enter number of labour")}</div>
              <div>{renderDropdown("Grass Type", "grassType", dropdownOptions.grassType)}</div>
            </div>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>
                {renderDropdown("Grass Height Before Cutting", "grassHeightBefore", dropdownOptions.grassHeightBefore)}
              </div>
              <div>
                {renderDropdown("Grass Height After Cutting", "grassHeightAfter", dropdownOptions.grassHeightAfter)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>{renderDropdown("Technique", "technique", dropdownOptions.technique)}</div>
            </div>
          </div>
        )

      case "Pest Control Actions":
        return (
          <div className="mb-8 p-6 bg-red-50 rounded border border-red-200">
            <h2 className="text-lg font-semibold text-gray-900 mb-6 font-sans">Pest Control Actions</h2>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>{renderTextInput("Quantity", "quantity", "e.g., 5 kg, 10 liters")}</div>
              <div>{renderDropdown("Target Pest", "targetPest", dropdownOptions.targetPest)}</div>
            </div>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>{renderDropdown("Chemical Used", "chemicalUsed", dropdownOptions.chemicalUsed)}</div>
              <div>{renderDropdown("Waste Removal", "wasteRemoval", dropdownOptions.wasteRemoval)}</div>
            </div>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>{renderTextInput("Technique", "technique", "e.g., spraying, baiting")}</div>
            </div>
          </div>
        )

      case "Pyrotechnics (Firecrackers / Gunshots)":
        return (
          <div className="mb-8 p-6 bg-yellow-50 rounded border border-yellow-200">
            <h2 className="text-lg font-semibold text-gray-900 mb-6 font-sans">
              Pyrotechnics (Firecrackers / Gunshots)
            </h2>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>{renderDropdown("Pyrotechnic Type", "pyrotechnicType", dropdownOptions.pyrotechnicType)}</div>
              <div>{renderDropdown("Gun/Launcher Used", "gunLauncherUsed", dropdownOptions.gunLauncherUsed)}</div>
            </div>

            <div className="grid grid-cols-3 gap-8 mb-8">
              <div>{renderNumberInput("6-Shot Gun Quantity", "sixShotGunQty", "Enter quantity")}</div>
              <div>{renderNumberInput("Crackers Quantity", "crackersQty", "Enter quantity")}</div>
              <div>{renderNumberInput("DBBL/Pag Guns", "dbblPagGuns", "Enter quantity")}</div>
            </div>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>{renderNumberInput("Rounds Fired", "roundsFired", "Enter number of rounds")}</div>
            </div>
          </div>
        )

      case "Bird Watcher":
        return (
          <div className="mb-8 p-6 bg-purple-50 rounded border border-purple-200">
            <h2 className="text-lg font-semibold text-gray-900 mb-6 font-sans">Bird Watcher</h2>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>{renderNumberInput("Watchers Deployed", "watchersDeployed", "Enter number of watchers")}</div>
            </div>
          </div>
        )

      case "Bird Scarer":
        return (
          <div className="mb-8 p-6 bg-indigo-50 rounded border border-indigo-200">
            <h2 className="text-lg font-semibold text-gray-900 mb-6 font-sans">Bird Scarer</h2>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>{renderNumberInput("Scarers Deployed", "scarersDeployed", "Enter number of scarers")}</div>
            </div>
          </div>
        )

      case "Ferro Traplight":
        return (
          <div className="mb-8 p-6 bg-teal-50 rounded border border-teal-200">
            <h2 className="text-lg font-semibold text-gray-900 mb-6 font-sans">Ferro Traplight</h2>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>{renderDropdown("Insect Count", "insectCount", dropdownOptions.insectCount)}</div>
              <div>{renderDropdown("Species Found", "speciesFound", dropdownOptions.speciesFound)}</div>
            </div>
          </div>
        )

      case "Acoustic Devices":
        return (
          <div className="mb-8 p-6 bg-pink-50 rounded border border-pink-200">
            <h2 className="text-lg font-semibold text-gray-900 mb-6 font-sans">Acoustic Devices</h2>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>{renderDropdown("Call Type", "callType", dropdownOptions.callType)}</div>
              <div>{renderDropdown("Call Used", "callUsed", dropdownOptions.callUsed)}</div>
            </div>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>{renderTextInput("Call Duration", "callDuration", "e.g., 30 seconds, 1 minute")}</div>
              <div>{renderNumberInput("Volume Intensity (1-10)", "volumeIntensity", "Enter 1-10")}</div>
            </div>
          </div>
        )

      case "Zone Guns":
        return (
          <div className="mb-8 p-6 bg-orange-50 rounded border border-orange-200">
            <h2 className="text-lg font-semibold text-gray-900 mb-6 font-sans">Zone Guns</h2>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>{renderNumberInput("Zone Gun Count", "zoneGunCount", "Enter number of zone guns")}</div>
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-white font-sans">
      {/* HEADER */}
      <div className="bg-gray-50 border-b border-gray-200 px-8 bg-white  py-4">
        <div className="flex items-center justify-center gap-6 max-w-full">
          <div className="flex-1 max-w-md ml-100 ">
            <div className="relative">
              <Search className="absolute right-3 top-3 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Search alerts, birds, or reports"
                className="w-full pl-10 pr-4 py-2.5 bg-gray-100 rounded text-gray-700 placeholder-gray-500 text-sm font-sans"
              />
            </div>
          </div>

          <div className="flex items-center gap-6  ml-120  ">
          <div className=" flex w-10 h-3items-center  justify-center overflow-hidden">
              <img
                src={logo2}
                alt="OmniBirdX Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <Bell size={20} className="text-gray-600 cursor-pointer hover:text-gray-800" />

            {/* USER DROPDOWN */}
            <div className="relative">
              <button
                type="button"
                onClick={toggleUserDropdown}
                className="flex items-center gap-2 bg-blue-600 rounded-full px-4 py-2 cursor-pointer hover:bg-blue-700 transition-colors"
                aria-expanded={showUserDropdown}
                aria-haspopup="true"
              >
                <User size={18} className="text-white" />
                <span className="text-white text-sm font-semibold">
                  {user?.name || "User"}
                </span>
                <ChevronDown size={16} className="text-white" />
              </button>

              {/* USER DROPDOWN MENU */}
              {showUserDropdown && (
                <>
                  {/* Backdrop */}
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={closeUserDropdown}
                    aria-hidden="true"
                  />
                  
                  {/* Dropdown Content */}
                  <div className="absolute top-full right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                    <div className="py-1">
                      {/* User Info */}
                      {/* <div className="px-4 py-3 border-b border-gray-100">
                        <p className="text-sm font-semibold text-gray-800">{user?.name || "User"}</p>
                        <p className="text-xs text-gray-500 mt-1">{user?.email || ""}</p>
                        {user?.designation && (
                          <p className="text-xs text-blue-600 mt-1">{user.designation}</p>
                        )}
                      </div> */}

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
                        className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-gray-50  transition-colors"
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

      {/* Close dropdown when clicking outside */}
      {showUserDropdown && (
        <div
          className="fixed inset-0 z-40"
          onClick={closeUserDropdown}
        />
      )}

      {/* MAIN CONTENT */}
      <div className="p-8 max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-semibold text-gray-900 mb-6 font-sans">Preventive Measures</h1>

          <div className="flex items-center justify-between mb-8">
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowViewRecords(false)}
                className={`px-6 py-2.5 rounded font-medium text-sm font-sans ${showViewRecords ? "bg-white text-gray-400 border border-gray-300 hover:bg-gray-50" : "bg-blue-600 text-white hover:bg-blue-700"}`}
              >
                Add Details
              </button>
              <button
                type="button"
                onClick={() => setShowViewRecords(true)}
                className={`px-6 py-2.5 rounded font-medium text-sm font-sans ${showViewRecords ? "bg-blue-600 text-white hover:bg-blue-700" : "bg-white text-gray-400 border border-gray-300 hover:bg-gray-50"}`}
              >
                View Details
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Search"
                className="px-4 py-2 bg-gray-100 border-gray-100 rounded text-gray-700 text-sm font-sans"
              />
              <button className="px-9 py-2 bg-blue-600 text-white rounded font-medium hover:bg-blue-700 text-sm font-sans">
                Search
              </button>
              <button className="px-4 py-2.5 bg-blue-600 text-white rounded font-medium hover:bg-blue-700 text-sm font-sans">
                ⚙️
              </button>
            </div>
          </div>
        </div>

        {/* Success/Error Messages */}
        {!showViewRecords && success && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded">
            <p className="text-green-700 font-medium">{success}</p>
          </div>
        )}

        {!showViewRecords && error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded">
            <p className="text-red-700 font-medium">{error}</p>
          </div>
        )}

        {/* MAIN SECTION */}
        {showViewRecords ? (
          <ViewRecords />
        ) : (
          /* FORM */
          <form onSubmit={handleSubmit} className="bg-white">
            {/* MODEL SECTION - Updated with label on the left */}
            <div className="mb-8 flex items-center gap-4">
              <label className="block text-xl font-semibold text-gray-800 font-sans whitespace-nowrap">
                Choose Model
              </label>
              <div className="flex-1 relative">
                <button
                  type="button"
                  onClick={() => toggleDropdown("model")}
                  className="w-60 px-4 py-2.5 border border-gray-300 rounded bg-blue-600 text-white flex items-center justify-between hover:bg-blue-700 text-sm font-sans font-medium"
                >
                  <span>{formData.model}</span>
                  <ChevronDown size={18} />
                </button>

                {openDropdown === "model" && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded shadow-lg z-10 max-h-96 overflow-y-auto">
                    {dropdownOptions.model.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => handleDropdownChange("model", option)}
                        className="w-full px-4 py-2 text-left hover:bg-blue-50 text-gray-700 text-sm font-sans"
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* ADD ANY OTHER MODEL INPUT - Only shown when "Any Other" is selected */}
            {formData.model === "Any Other" && (
              <div className="mb-8">
                <label className="block text-sm font-semibold text-gray-800 mb-2 font-sans">
                  Add any other model
                </label>
                <input
                  type="text"
                  placeholder="Enter your custom model name"
                  value={formData.anyOtherModel}
                  onChange={(e) => handleInputChange("anyOtherModel", e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded text-gray-700 placeholder-gray-400 text-sm font-sans"
                />
                <p className="text-xs text-gray-500 mt-2">
                  Please describe your custom model in detail. You can add specific fields in the notes section below.
                </p>
              </div>
            )}

            {/* DATE + TIME */}
            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-3 font-sans">Date</label>

                <div className="flex items-center gap-4">
                  {/* From */}
                  <div>
                    <label className="block text-m text-gray-600 mb-2 font-sans">From </label>
                    <input
                      type="text"
                      placeholder="DD-MM-YYYY"
                      value={formData.dateFrom}
                      onChange={(e) => handleInputChange("dateFrom", e.target.value)}
                      className="w-60 px-4 py-2.5 border border-gray-300 rounded text-gray-700 placeholder-gray-400 text-sm font-sans"
                    />
                  </div>

                  {/* To */}
                  <div>
                    <label className="block text-m text-gray-600 mb-2 font-sans">To </label>
                    <input
                      type="text"
                      placeholder="DD-MM-YYYY"
                      value={formData.dateTo}
                      onChange={(e) => handleInputChange("dateTo", e.target.value)}
                      className="w-60 px-4 py-2.5 border border-gray-300 rounded text-gray-700 placeholder-gray-400 text-sm font-sans"
                    />
                  </div>
                </div>
              </div>

              {/* TIME */}
              <div>
                <label className="block text-xxl font-semibold text-gray-800 mb-3 font-sans">Time </label>

                <div className="flex items-center gap-4">
                  {/* From */}
                  <div>
                    <label className="block text-m text-gray-600 mb-2 font-sans">From</label>
                    <input
                      type="text"
                      placeholder="HH:MM:SS"
                      value={formData.fromTimestamp}
                      onChange={(e) => handleInputChange("fromTimestamp", e.target.value)}
                      className="w-60 px-4 py-2.5 border border-gray-300 rounded text-gray-700 placeholder-gray-400 text-sm font-sans"
                    />
                  </div>

                  {/* To */}
                  <div>
                    <label className="block text-m text-gray-600 mb-2 font-sans">To</label>
                    <input
                      type="text"
                      placeholder="HH:MM:SS"
                      value={formData.toTimestamp}
                      onChange={(e) => handleInputChange("toTimestamp", e.target.value)}
                      className="w-60 px-4 py-2.5 border border-gray-300 rounded text-gray-700 placeholder-gray-400 text-sm font-sans"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* OPERATOR NAME */}
            <div className="mb-8">
              {renderTextInput("Operator/Staff Name", "operatorStaffName", user?.name || "Enter name")}
            </div>

            {/* AREA COVERED - Now shows calculated area */}
            <div className="mb-8">
              <label className="block text-sm font-semibold text-gray-800 mb-2 font-sans">Area Covered</label>
              <input
                type="text"
                placeholder="e.g., Runway 09/27, Apron Area"
                value={formData.areaCovered}
                readOnly
                className="w-full px-4 py-2.5 border border-gray-300 rounded text-gray-700 bg-gray-50 text-sm font-sans"
              />
              <p className="text-xs text-gray-500 mt-2">
                Note: Each grid represents 200 m². Selected grids: {formData.selectedLocations.length > 0 ? formData.selectedLocations.join(", ") : "None"} ({calculateArea(formData.selectedLocations)} m² total)
              </p>
            </div>

            {/* MAP SECTION */}
            <div className="mb-8">
              <label className="block text-sm font-semibold text-gray-800 mb-3 font-sans">
                Select Location on the grid box where you have done the work
              </label>
              <div className="w-[1105px] h-[] border border-gray-300 rounded overflow-hidden shadow-sm">
                <AirportGrid onGridSelect={handleGridSelect} />
              </div>
            </div>

            {/* SELECTED LOCATIONS */}
            <div className="mb-8">
              <label className="block text-sm font-semibold text-gray-800 mb-2 font-sans">Selected Locations</label>
              <input
                type="text"
                placeholder="Ex: A2, B6"
                readOnly
                value={formData.selectedLocations.join(", ")}
                className="w-full px-4 py-2.5 border border-gray-300 rounded text-gray-700 bg-gray-50 text-sm font-sans"
              />
            </div>

            {/* NOTES/REMARKS */}
            <div className="mb-8">
              {renderTextInput("Notes/Remarks", "notesRemarks", "Enter any additional notes or remarks")}
            </div>

            {/* BIRD ACTIVITY AFTER */}
            <div className="mb-8">
              {renderDropdown("Bird Activity After", "birdActivityAfter", birdActivityOptions)}
            </div>

            {/* MODEL SPECIFIC FORM */}
            {renderModelSpecificForm()}

            {/* FORM ACTIONS */}
            <div className="flex justify-end gap-4 pt-8 border-t border-gray-200">
              <button
                type="button"
                onClick={() => setFormData({ ...initialFormData, operatorStaffName: user?.name || "" })}
                className="px-8 py-2.5 bg-gray-400 text-white rounded font-medium hover:bg-gray-500 text-sm font-sans"
              >
                Clear
              </button>
              <button
                type="submit"
                disabled={loading || !isFormValid()}
                className={`px-8 py-2.5 rounded font-medium text-sm font-sans transition-colors ${
                  loading || !isFormValid()
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                }`}
              >
                {loading ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}