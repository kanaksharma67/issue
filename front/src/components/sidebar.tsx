import type React from "react"
import { Link, useLocation } from "react-router-dom"
import { useState, useEffect } from "react"
import logo from "../assets/logo.png"
import sidebarLogo from "../assets/sidebar-logo.png"
import homeIcon from "../assets/icons/home-icon.png"
import activeHomeIcon from "../assets/icons/activeicon/home.png"
import birdIcon from "../assets/icons/bird-icon.png"
import activeBirdIcon from "../assets/icons/activeicon/bird.png"
import bookIcon from "../assets/icons/book-icon.png"
import activeBookIcon from "../assets/icons/activeicon/book.png"
import tickIcon from "../assets/icons/tick-icon.png"
import activeTickIcon from "../assets/icons/activeicon/tick.png"
import forecastingIcon from "../assets/icons/forecasting.png"
import activeChiddiIcon from "../assets/icons/activeicon/chiddi.png"
import moneyIcon from "../assets/icons/money-icon.png"
import activeMoneyIcon from "../assets/icons/activeicon/money.png"
import strikeIcon from "../assets/icons/strike-icon.png"
import activeTaskIcon from "../assets/icons/activeicon/task.png"
import aircraftIcon from "../assets/icons/aircraft-icon.png"
import activeAircraftIcon from "../assets/icons/activeicon/aircraft.png"
import inventIcon from "../assets/icons/invent-icon.png"
import activeGraphIcon from "../assets/icons/activeicon/graph.png"
import gisIcon from "../assets/icons/gis-icon.png"
import activeLocationIcon from "../assets/icons/activeicon/location.png"
import returnIcon from "../assets/icons/return-icon.png"
import trainingIcon from "../assets/icons/training-icon.png"
import activeTeamsIcon from "../assets/icons/activeicon/teams.png"
import alertsIcon from "../assets/icons/alerts-icon.png"
import activeAlertsIcon from "../assets/icons/activeicon/alert.png"
import settingsIcon from "../assets/icons/settings-icon.png"
import activeSettingsIcon from "../assets/icons/activeicon/settings.png"

interface NavItem {
  label: string
  icon: string
  activeIcon: string
  path: string
}

const navItems: NavItem[] = [
  {
    label: "Dashboard",
    icon: homeIcon,
    activeIcon: activeHomeIcon,
    path: "/dashboard",
  },
  {
    label: "Accidents/Incidents",
    icon: birdIcon,
    activeIcon: activeBirdIcon,
    path: "/accident",
  },
  {
    label: "Bird Seasonal Data",
    icon: bookIcon,
    activeIcon: activeBookIcon,
    path: "/bird-view",
  },
  {
    label: "Preventive Measures",
    icon: tickIcon,
    activeIcon: activeTickIcon,
    path: "/preventive-measures",
  },
  {
    label: "Forecasting",
    icon: forecastingIcon,
    activeIcon: activeChiddiIcon,
    path: "/forecasting",
  },
  {
    label: "Planning",
    icon: forecastingIcon,
    activeIcon: activeChiddiIcon,
    path: "/planning",
  },
  {
    label: "Funds",
    icon: moneyIcon,
    activeIcon: activeMoneyIcon,
    path: "/funds",
  },
  {
    label: "Pending Bird Strike Cases",
    icon: strikeIcon,
    activeIcon: activeTaskIcon,
    path: "/pending-cases",
  },
  {
    label: "Aircraft Movements",
    icon: aircraftIcon,
    activeIcon: activeAircraftIcon,
    path: "/aircraft-movements",
  },
  {
    label: "Inventory Management",
    icon: inventIcon,
    activeIcon: activeGraphIcon,
    path: "/inventory",
  },
  {
    label: "GIS",
    icon: gisIcon,
    activeIcon: activeLocationIcon,
    path: "/gis",
  },
  {
    label: "Returns",
    icon: returnIcon,
    activeIcon: activeMoneyIcon,
    path: "/returns",
  },
  {
    label: "Training",
    icon: trainingIcon,
    activeIcon: activeTeamsIcon,
    path: "/training",
  },
  {
    label: "Alerts",
    icon: alertsIcon,
    activeIcon: activeAlertsIcon,
    path: "/alerts",
  },
  {
    label: "Settings",
    icon: settingsIcon,
    activeIcon: activeSettingsIcon,
    path: "/settings",
  },
]

export default function Sidebar() {
  const location = useLocation()
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  const isActive = (path: string) => location.pathname === path

  // Check screen size on mount and resize
  useEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth < 768) // 768px is typical md breakpoint
      if (window.innerWidth >= 768) {
        setIsSidebarOpen(true) // Always open on desktop
      } else {
        setIsSidebarOpen(false) // Closed by default on mobile
      }
    }

    checkIfMobile()
    window.addEventListener("resize", checkIfMobile)
    
    return () => {
      window.removeEventListener("resize", checkIfMobile)
    }
  }, [])

  // Close sidebar when clicking on a link on mobile
  const handleNavClick = () => {
    if (isMobile) {
      setIsSidebarOpen(false)
    }
  }

  return (
    <>
      {/* Hamburger Button - Only on mobile */}
      {isMobile && (
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="fixed top-4 left-1 z-50 p-2 rounded-md bg-blue-600 text-white md:hidden"
          aria-label="Toggle Sidebar"
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            {isSidebarOpen ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            )}
          </svg>
        </button>
      )}

      {/* Overlay for mobile */}
      {isMobile && isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`
          ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}
          fixed md:relative
          top-0 left-0
          w-64 h-screen
          bg-white border-r border-gray-200
          flex flex-col
          shadow-lg md:shadow-sm
          transition-transform duration-300 ease-in-out
          z-40 md:z-auto
          md:translate-x-0
        `}
      >
        {/* 🔹 Top Logo */}
        <div className="p-4 border-b border-gray-200 flex-shrink-0">
          <img
            src={logo}
            alt="OmniBirdX Logo"
            className="w-full object-contain -translate-x-3"
          />
        </div>

        {/* 🔹 Navigation (Scrollable) */}
        <nav className="flex-1 overflow-y-auto py-4 px-3">
          <ul className="space-y-2">
            {navItems.map((item) => {
              const active = isActive(item.path)

              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    onClick={handleNavClick}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                      active
                        ? "bg-blue-50 text-blue-600 font-bold"
                        : "text-gray-700 hover:bg-gray-50 font-small"
                    }`}
                  >
                    <img
                      src={active ? item.activeIcon : item.icon}
                      alt={item.label}
                      className="w-5 h-5 transition-all"
                    />
                    <span className="font-small">{item.label}</span>
                  </Link>
                </li>
              )
            })}
          </ul>

          {/* 🔹 Bottom Section */}
          <div className="border-t border-gray-200 mt-4 pt-4">
            {/* Extra Logo */}
            <div className="flex justify-center my-8 mr-5 opacity-45">
              <img
                src={sidebarLogo}
                alt="OmniBirdX Footer Logo"
                className="w-32 object-contain opacity-80"
              />
            </div>

            {/* Help & Support Button */}
            <Link
              to="/help-support"
              onClick={handleNavClick}
              className="flex items-center justify-center gap-2 w-full px-4 py-2 rounded-lg 
                         bg-blue-600 text-white font-medium hover:bg-blue-700 transition mb-2"
            >
              Help & Support
            </Link>
          </div>
        </nav>
      </div>
    </>
  )
}