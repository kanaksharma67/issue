import {
  HashRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom"
import { useState, useEffect } from "react" // Added useEffect
import Dashboard from "./components/dashboard"
import Sidebar from "./components/sidebar"
import Training from "./components/training"
import Agra from "./components/Agra"
import { AuthProvider } from "./contexts/auth-context"
import LoginPage from "./components/login"
import BirdView from "./components/bird-view"
import { ProtectedRoute } from "./components/protected"
import MapView from "./components/map/map-view"
import FilterPanel, { type TimeRange } from "./components/map/filter-panel"
import RadarVisualization from "./components/map/radar"
import { CITIES, type City } from "./data/cities"
import ErrorBoundary from "./components/ErrorBoundary"
import Base from "./components/base"
import BirdStrikeHazardGraph from "./components/graph"
import Forecasting from "./components/forecasting"



// Simple network info component (optional)
function NetworkInfo() {
  const networkIP = import.meta.env.VITE_NETWORK_IP || '192.168.1.20'
  
  if (!import.meta.env.DEV) return null
  
  return (
    <div className="fixed bottom-4 right-4 z-50 bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs">
      {/* <div className="font-medium text-blue-800 mb-1">Network Access:</div>
      <div className="text-blue-600">IP: {networkIP}</div>
      <div className="text-blue-600">URL: http://{networkIP}:5173</div> */}
    </div>
  )
}

function AppLayout() {
  const location = useLocation()
  const hideSidebar = location.pathname === "/login"

  // Log network info in development
  useEffect(() => {
    if (import.meta.env.DEV) {
      console.log('🌐 Network Information:')
      console.log('IP Address:', import.meta.env.VITE_NETWORK_IP || '192.168.1.20')
      console.log('Frontend URL:', `http://${import.meta.env.VITE_NETWORK_IP || '192.168.1.20'}:5173`)
      console.log('Backend API:', import.meta.env.VITE_API_BASE_URL || 'http://192.168.1.20:8000')
      console.log('────────────────────')
    }
  }, [])

  return (
    <div className="flex h-screen bg-gray-50">
      {!hideSidebar && <Sidebar />}

      <div className="flex-1 overflow-auto">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/preventive-measures"
            element={
              <ProtectedRoute>
                <Agra />
              </ProtectedRoute>
            }
          />
          <Route
            path="/training"
            element={
              <ProtectedRoute>
                <Training />
              </ProtectedRoute>
            }
          /><Route
            path="/planning"
            element={
              <ProtectedRoute>
                <Forecasting />
              </ProtectedRoute>
            }
          />
          <Route
            path="/forecasting"
            element={
              <ProtectedRoute>
                <Base />
              </ProtectedRoute>
            }
          />
          {/* <Route
            path="/funds"
            element={
              <ProtectedRoute>
                <BirdStrikeHazardGraph />
              </ProtectedRoute>
            }
          /> */}
          <Route
            path="/bird-view"
            element={
              <ProtectedRoute>
                <BirdView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </div>
      
      {/* Show network info in development */}
      {import.meta.env.DEV && <NetworkInfo />}
    </div>
  )
}

function MainApp() {
  const [selectedCity, setSelectedCity] = useState<City | null>(null)

  const handleEnter = (opts: { city: City | null; time: TimeRange }) => {
    setSelectedCity(opts.city)
  }

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-black">
      {/* Map as full-window background */}
      <MapView selectedCity={selectedCity} markers={CITIES} />

      {/* Overlay UI on top of map */}
      <FilterPanel onEnter={handleEnter} />
    </main>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <Router>
        <AuthProvider>
          <Routes>
            <Route path="/map" element={<MainApp />} />
            <Route path="/radar" element={<RadarVisualization />} />
          </Routes>
          <AppLayout />
        </AuthProvider>
      </Router>
    </ErrorBoundary>
  )
}