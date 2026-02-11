"use client"

import type React from "react"

import { useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  Search,
  Bell,
  User,
  ChevronDown,
  Bird,
  AlertTriangle,
  Plane,
  Clock,
  Maximize2,
  RefreshCcw,
  CheckCircle2,
  Info,
  ShieldAlert,
  ArrowRight,
  MessageCircle,
} from "lucide-react"
import { useAuth } from "../contexts/auth-context"
import { Link } from "react-router-dom"
import logo2 from "../assets/Logo2.png"
import map2 from "../assets/map2.png"
import agramap from "../assets/agra.png"


const Dashboard = () => {
  const [showUserDropdown, setShowUserDropdown] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const toggleUserDropdown = () => {
    setShowUserDropdown(!showUserDropdown)
  }
const [searchQuery, setSearchQuery] = useState("")
  const [isSearchFocused, setIsSearchFocused] = useState(false)

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value)
  }

  const handleSearchFocus = () => {
    setIsSearchFocused(true)
  }

  const handleSearchBlur = () => {
    setIsSearchFocused(false)
  }

  const closeUserDropdown = () => {
    setShowUserDropdown(false)
  }

  const handleLogout = () => {
    logout()
    navigate("/login")
  }

  const handleChangeProfilePicture = () => {
    closeUserDropdown()
    console.log("Change profile picture clicked")
  }

  const handleUpdateBatch = () => {
    closeUserDropdown()
    console.log("Update batch clicked")
  }

  const handleOpenChatbot = () => {
    window.open("http://192.168.1.44:3000/", "_blank", "noopener,noreferrer")
  }

  return (
    <div className="min-h-screen bg-[#f1f5f9] font-sans text-slate-900">
      {/* Header - RESPONSIVE */}
<div className="bg-white border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-3">
  <div className="flex items-center justify-between gap-4">
    
    {/* Search Bar - Always centered and responsive */}
    <div className="flex-1 max-w-2xl mx-auto">
      <div className="relative ">
       <div className={`
                absolute right-3 top-1/2 transform -translate-y-1/2 
                h-10 w-10 flex items-center justify-center
                rounded-lg transition-all duration-300
                ${searchQuery.trim() === "" 
                  ? "bg-blue-50  " 
                  : "bg-blue-700 "
                }
                ${isSearchFocused ? " ring-blue-200 ring-offset-1" : ""}
              `}>
                <Search 
                  className={`
                    ${searchQuery.trim() === "" 
                      ? "text-blue-500" 
                      : "text-white"
                    }
                    transition-colors duration-300
                  `} 
                  size={18} 
                />
              </div>
              
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                onFocus={handleSearchFocus}
                onBlur={handleSearchBlur}
                placeholder="Search alerts, birds, or reports"
                className="w-full pl-4 pr-14 py-3.5 bg-gray-100 rounded-lg text-gray-700 placeholder-gray-500 text-sm focus:outline-none  focus:ring-blue-800 focus:bg-white transition-all duration-300"
              />
      </div>
    </div>

    {/* Right Section - Always aligned to the right */}
    <div className="flex items-center gap-3 sm:gap-4 lg:gap-6 flex-shrink-0">
      {/* Logo - Hidden on mobile, shown on tablet and up */}
      <div className="hidden sm:flex w-8 h-8 items-center justify-center overflow-hidden">
        <img 
          src={logo2 || "/placeholder.svg"} 
          alt="OmniBirdX Logo" 
          className="w-full h-full object-contain" 
        />
      </div>
      
      {/* Bell Icon */}
      <button className="relative p-2 text-gray-600 hover:text-gray-800 transition-colors">
        <Bell size={20} className="flex-shrink-0" />
        <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></span>
      </button>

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
          <span className="text-white text-sm font-semibold hidden sm:inline">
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

      <main className="p-4 sm:p-6 lg:p-8 space-y-6 lg:space-y-8">
        {/* Page Title */}
        <h1 className="text-2xl font-bold ml-2 text-slate-800">Dashboard</h1>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Left Column - Full width on mobile, 2/3 on desktop */}
          <div className="lg:col-span-2 space-y-8 lg:space-y-10">
            {/* 4 Cards - Stacked horizontally */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
              <StatCard
                icon={<Bird className="text-blue-600 w-5 h-5" />}
                iconBg="bg-blue-50"
                label="Active Birds"
                value="24"
                trend="+5%"
                trendColor="text-green-500"
              />
              <StatCard
                icon={<AlertTriangle className="text-yellow-600 w-5 h-5" />}
                iconBg="bg-yellow-50"
                label="Risk Level"
                value="Moderate"
                trend="-12%"
                trendColor="text-red-500"
              />
              <StatCard
                icon={<Plane className="text-green-600 w-5 h-5" />}
                iconBg="bg-green-50"
                label="Flights Protected"
                value="128"
                trend="+18%"
                trendColor="text-green-500"
              />
              <StatCard
                icon={<Clock className="text-purple-600 w-5 h-5" />}
                iconBg="bg-purple-50"
                label="Last Alert"
                value="14m ago"
              />
            </div>

            {/* Map and System Status - Stacked horizontally below cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Map Section */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                {/* Header */}
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex gap-4  p-2 rounded-md">
                    <button className="font-bold text-lg text-slate-800 tracking-tight">
                      Bird Activity Map
                    </button>
                  </div>
                  <Maximize2 className="w-5 h-5 text-slate-400 cursor-pointer hover:text-slate-600 flex-shrink-0" />
                </div>

                {/* Map Area */}
                <Link
                  to="/map"
                  className="relative flex-1 bg-slate-200 group cursor-pointer min-h-[300px] sm:min-h-[400px]"
                >
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition z-10" />

                  <img
                    src={map2}
                    alt="Map showing bird activity around airport"
                    className="w-full h-full object-cover"
                  />

                  {/* Map Markers */}
                  <div className="absolute top-1/4 left-1/2 -translate-x-1/2 bg-green-500 text-white px-3 py-1 rounded-full text-[10px] font-bold shadow-lg flex items-center gap-1 z-20">
                    <div className="w-2 h-2 bg-white rounded-full"></div> 4 birds
                  </div>

                  <div className="absolute top-1/2 left-3/4 -translate-x-1/2 bg-yellow-500 text-white px-3 py-1 rounded-full text-[10px] font-bold shadow-lg flex items-center gap-1 z-20">
                    <div className="w-2 h-2 bg-white rounded-full"></div> 12 birds
                  </div>

                  <div className="absolute bottom-1/4 left-1/3 -translate-x-1/2 bg-red-500 text-white px-3 py-1 rounded-full text-[10px] font-bold shadow-lg flex items-center gap-1 z-20">
                    <div className="w-2 h-2 bg-white rounded-full"></div> 8 birds
                  </div>

                  <div className="absolute top-1/2 left-1/2 bg-blue-600 text-white px-3 py-1 rounded text-[10px] font-bold shadow-lg z-20">
                    Airport
                  </div>

                  {/* Legend */}
                  <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm p-3 rounded-lg border border-slate-200 shadow-sm z-20">
                    <p className="text-[10px] font-bold text-slate-800 mb-2">
                      Risk Level
                      <span className="font-normal text-slate-400 ml-2   text-[12px]">
                        Updated 2 minutes ago
                      </span>
                    </p>

                    <div className="flex gap-4">
                      <div className="flex items-center gap-1.5">
                        <div className="w-3 h-3 rounded-full bg-green-500"></div>
                        <span className="text-[10px] text-slate-600 font-medium">Low</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                        <span className="text-[10px] text-slate-600 font-medium">Medium</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="w-3 h-3 rounded-full bg-red-500"></div>
                        <span className="text-[10px] text-slate-600 font-medium">High</span>
                      </div>
                    </div>
                  </div>
                </Link>
              </div>
{/* System Status Section */}
{/* System Status Section */}
<div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 flex flex-col">
  <div className="flex items-center justify-between mb-8">
    <h2 className="font-bold text-lg text-slate-800 tracking-tight">System Status</h2>
    <RefreshCcw className="w-5 h-5 text-slate-400 cursor-pointer hover:rotate-180 transition-transform duration-500 flex-shrink-0" />
  </div>

  <div className="space-y-8 flex-1">
    <div className="font-normal">
      <StatusItem
        icon={<CheckCircle2 className="w-6 h-6 text-green-500" />}
        label="Sensor System"
        time="2 min ago"
      />
    </div>
    <div className="font-normal">
      <StatusItem
        icon={<CheckCircle2 className="w-6 h-6 text-green-500" />}
        label="Track Processing"
        time="5 min ago"
      />
    </div>
    <div className="font-normal">
      <StatusItem
        icon={<CheckCircle2 className="w-6 h-6 text-green-500" />}
        label="Alert System"
        time="1 min ago"
      />
    </div>
    <div className="font-normal">
      <StatusItem
        icon={<AlertTriangle className="w-6 h-6 text-yellow-500" />}
        label="Radar Station"
        time="32 min ago"
      />
    </div>
    <div className="font-normal">
      <StatusItem
        icon={<RefreshCcw className="w-6 h-6 text-red-400" />}
        label="Remote Sensor"
        time="2 hours ago"
      />
    </div>
  </div>

  <button className="font-normal text-blue-500 text-sm mt-auto text-center hover:underline pt-4">
    View detailed status
  </button>
</div>
              
            </div>
          </div>

          {/* Right Column - Bird Activity Trends */}
          <div className="lg:col-span-1 ml-5">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 h-full">
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-bold text-lg text-slate-800 tracking-tight">Bird Activity Trends</h2>
                <button className="text-blue-500 text-xs font-bold flex items-center gap-1 hover:underline">
                  Full Report <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Bar Chart */}
              <div className="flex justify-between items-end h-40 mb-10 px-1">
                {[80, 40, 70, 30, 75, 50, 65].map((height, i) => (
                  <div key={i} className="flex flex-col items-center gap-2">
                    {/* Bar Box */}
                    <div className="h-32 w-6 rounded-md flex items-end overflow-hidden">
                      <div className="w-full bg-blue-500 rounded-md transition-all" style={{ height: `${height}%` }} />
                    </div>

                    <span className="text-[10px] text-slate-400 font-medium uppercase">
                      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}
                    </span>
                  </div>
                ))}
              </div>

              {/* Species Distribution */}
              <h3 className="font-bold text-slate-800 text-sm mb-4">Species Distribution</h3>

              <div className="space-y-4 max-h-100 overflow-y-auto">
                <SpeciesBar label="Seagulls" value={42} />
                <SpeciesBar label="Pigeons" value={28} />
                <SpeciesBar label="Hawks" value={15} />
                <SpeciesBar label="Bank Myna" value={15} />
                <SpeciesBar label="House Sparrow" value={15} />
                <SpeciesBar label="Coppersmith Berbet" value={15} />
                <SpeciesBar label="Other" value={15} />
              </div>
            </div>
          </div>
        </div>

        {/* Recent Alerts Section - Full width below */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-lg text-slate-800 tracking-tight">Recent Alerts</h2>
            <button className="text-blue-500 text-sm font-bold flex items-center gap-1 hover:underline">
              View All <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-sm">
                  <th className="px-4 sm:px-6 py-4">Type</th>
                  <th className="px-4 sm:px-6 py-4 hidden sm:table-cell">Description</th>
                  <th className="px-4 sm:px-6 py-4">Time</th>
                  <th className="px-4 sm:px-6 py-4">Status</th>
                  <th className="px-4 sm:px-6 py-4 text-right hidden sm:table-cell">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <AlertRow
                  type="High Risk"
                  typeColor="bg-red-50 text-red-600"
                  icon={<ShieldAlert className="w-5 h-5" />}
                  description="Large flock detected near runway 27L"
                  time="14 minutes ago"
                  status="Active"
                  statusColor="bg-red-100 text-red-600"
                />
                <AlertRow
                  type="Medium Risk"
                  typeColor="bg-yellow-50 text-yellow-600"
                  icon={<AlertTriangle className="w-5 h-5" />}
                  description="Migratory birds approaching from north-east"
                  time="32 minutes ago"
                  status="Monitoring"
                  statusColor="bg-yellow-100 text-yellow-600"
                />
                <AlertRow
                  type="Resolved"
                  typeColor="bg-green-50 text-green-600"
                  icon={<CheckCircle2 className="w-5 h-5" />}
                  description="Predatory bird near terminal area"
                  time="1 hour ago"
                  status="Cleared"
                  statusColor="bg-green-100 text-green-600"
                />
                <AlertRow
                  type="System Alert"
                  typeColor="bg-yellow-50 text-yellow-600"
                  icon={<AlertTriangle className="w-5 h-5" />}
                  description="Radar 2 maintenance required"
                  time="3 hours ago"
                  status="Pending"
                  statusColor="bg-blue-100 text-blue-600"
                />
                <AlertRow
                  type="Low Risk"
                  typeColor="bg-green-50 text-green-600"
                  icon={<CheckCircle2 className="w-5 h-5" />}
                  description="Small birds detected in holding area"
                  time="5 hours ago"
                  status="Monitoring"
                  statusColor="bg-yellow-100 text-yellow-600"
                />
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Chatbot Icon - Bottom Right Corner */}
      <button
        onClick={handleOpenChatbot}
        className="fixed bottom-6 right-6 z-50 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white p-4 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 animate-pulse-slow"
        title="Open AI Assistant Chatbot"
        aria-label="Open AI Assistant Chatbot"
      >
        <div className="relative">
          <MessageCircle className="w-7 h-7" />
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-ping"></div>
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full"></div>
        </div>
      </button>

      {/* Custom animation */}
      <style>{`
        @keyframes pulse-slow {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.8;
          }
        }
        .animate-pulse-slow {
          animation: pulse-slow 3s infinite;
        }
      `}</style>
    </div>
  )
}

// Sub-components
interface StatCardProps {
  icon: React.ReactNode
  iconBg: string
  label: string
  value: string
  trend?: string
  trendColor?: string
}

const StatCard = ({ icon, iconBg, label, value, trend, trendColor }: StatCardProps) => (
  <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 group hover:border-blue-200 transition-colors">
    <div className="flex items-start justify-between mb-4">
      <div className={`p-3 rounded-lg ${iconBg}`}>{icon}</div>
      {trend && <span className={`text-xs font-bold ${trendColor}`}>{trend}</span>}
    </div>
    <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">{label}</p>
    <p className="text-2xl font-bold text-slate-800 tracking-tight">{value}</p>
  </div>
)

interface StatusItemProps {
  icon: React.ReactNode
  label: string
  time: string
}

const StatusItem = ({ icon, label, time }: StatusItemProps) => (
  <div className="flex items-center justify-between gap-2">
    <div className="flex items-center gap-4 min-w-0">
      <div className="p-1 rounded-full flex-shrink-0">{icon}</div>
      <span className="text-slate-700 font-normal text-sm tracking-tight truncate">{label}</span>
    </div>
    <span className="text-slate-400 text-xs font-medium whitespace-nowrap flex-shrink-0">{time}</span>
  </div>
)

interface SpeciesBarProps {
  label: string
  value: number
}

const SpeciesBar = ({ label, value }: SpeciesBarProps) => (
  <div className="space-y-1">
    <div className="flex justify-between items-center gap-2">
      <div className="flex items-center gap-1 min-w-0">
        <span className="text-xs text-slate-700 font-bold tracking-tight truncate">{label}</span>
        <button
          type="button"
          className="text-blue-400 hover:text-blue-500 flex-shrink-0"
          aria-label={`Information about ${label}`}
        >
          <Info className="w-3 h-3" />
        </button>
      </div>
      <span className="text-xs text-slate-700 font-bold flex-shrink-0">{value}%</span>
    </div>
    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${value}%` }}></div>
    </div>
  </div>
)

interface AlertRowProps {
  type: string
  typeColor: string
  icon: React.ReactNode
  description: string
  time: string
  status: string
  statusColor: string
}

const AlertRow = ({ type, typeColor, icon, description, time, status, statusColor }: AlertRowProps) => (
  <tr className="hover:bg-slate-50 transition-colors cursor-pointer group">
    <td className="px-4 sm:px-6 py-4">
      <div className={`flex items-center gap-2 px-3 py-1 rounded-md text-xs font-medium w-fit ${typeColor}`}>
        {icon}
        <span className="hidden sm:inline">{type}</span>
      </div>
    </td>
    <td className="px-4 sm:px-6 py-4 text-slate-600 text-sm font-medium hidden sm:table-cell">{description}</td>
    <td className="px-4 sm:px-6 py-4 text-slate-400 text-sm">{time}</td>
    <td className="px-4 sm:px-6 py-4">
      <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${statusColor}`}>{status}</span>
    </td>
    <td className="px-4 sm:px-6 py-4 text-right hidden sm:table-cell">
      <button className="text-blue-500 text-xs font-bold hover:underline">Details</button>
    </td>
  </tr>
)

export default Dashboard