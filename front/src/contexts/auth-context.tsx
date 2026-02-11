"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"

/* ===================== TYPES ===================== */

interface User {
  id: number
  name: string
  email: string
  designation: string | null
}

interface AuthContextType {
  user: User | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  register: (payload: {
    name: string
    email: string
    password: string
    designation: string
  }) => Promise<void>
  logout: () => void
  isAuthenticated: boolean
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

/* ===================== BACKEND RESOLVER ===================== */

// Cache resolved backend so we don’t retry every call
let cachedApiBase: string | null = null

async function resolveApiBase(): Promise<string> {
  if (cachedApiBase) return cachedApiBase

  // 1️⃣ Electron IPC (BEST & FASTEST)
  if ((window as any)?.backendAPI?.getPort) {
    try {
      const port = await (window as any).backendAPI.getPort()
      cachedApiBase = `http://localhost:8000`
      console.log("Resolved API base via IPC:", cachedApiBase)
      return cachedApiBase
    } catch {
      // fall through
    }
  }

  // 2️⃣ Manual fallback (Browser / Safety net)
  const ports = [8001, 8000]

  for (const port of ports) {
    try {
      const res = await fetch(`http://localhost:8000`, {
        method: "GET",
      })
      if (res.ok) {
        cachedApiBase = `http://localhost:8000`
        console.log("Resolved API base via HTTP probe:", cachedApiBase)
        return cachedApiBase
      }
    } catch {
      // try next port
    }
  }

  throw new Error("Backend not reachable on ports 8001 or 8000")
}

/* ===================== PROVIDER ===================== */

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [logoutTimer, setLogoutTimer] = useState<number | null>(null)

  /* ===================== TOKEN HELPERS ===================== */

  const isTokenExpired = (jwtToken: string): boolean => {
    try {
      const [, payloadBase64] = jwtToken.split(".")
      if (!payloadBase64) return true

      const normalized = payloadBase64.replace(/-/g, "+").replace(/_/g, "/")
      const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4)
      const payload = JSON.parse(atob(padded)) as { exp?: number }

      return !payload.exp || Date.now() >= payload.exp * 1000
    } catch {
      return true
    }
  }

  const clearLogoutTimer = () => {
    if (logoutTimer !== null) {
      window.clearTimeout(logoutTimer)
      setLogoutTimer(null)
    }
  }

  /* ===================== INIT FROM STORAGE ===================== */

  useEffect(() => {
    const storedToken = localStorage.getItem("access_token")
    const storedUser = localStorage.getItem("user")
    const storedDesignation = localStorage.getItem("user_designation")

    if (storedToken && storedUser && !isTokenExpired(storedToken)) {
      try {
        const parsedUser = JSON.parse(storedUser)
        if (storedDesignation && !parsedUser.designation) {
          parsedUser.designation = storedDesignation
        }
        setToken(storedToken)
        setUser(parsedUser)
      } catch {
        localStorage.clear()
      }
    } else {
      localStorage.clear()
    }

    setIsLoading(false)
  }, [])

  /* ===================== AUTH PERSIST ===================== */

  const ensureUserObject = (userData: any): User => ({
    id: userData.id ?? 0,
    name: userData.name ?? "",
    email: userData.email ?? "",
    designation: userData.designation ?? "Staff",
  })

  const persistAuth = (data: { access_token: string; user: any }) => {
    clearLogoutTimer()

    const completeUser = ensureUserObject(data.user)

    localStorage.setItem("access_token", data.access_token)
    localStorage.setItem("user", JSON.stringify(completeUser))
    localStorage.setItem("user_designation", completeUser.designation ?? "")

    setToken(data.access_token)
    setUser(completeUser)

    try {
      const [, payloadBase64] = data.access_token.split(".")
      if (!payloadBase64) return

      const payload = JSON.parse(atob(payloadBase64))
      if (!payload.exp) return

      const delay = payload.exp * 1000 - Date.now()
      if (delay > 0) {
        setLogoutTimer(window.setTimeout(logout, delay))
      }
    } catch {
      // ignore
    }
  }

  /* ===================== API CALLS ===================== */

  const login = async (email: string, password: string) => {
    const API_BASE_URL = await resolveApiBase()

    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ email, password }),
    })

    if (!response.ok) {
      const err = await response.json().catch(() => ({}))
      throw new Error(err.detail || "Login failed")
    }

    persistAuth(await response.json())
  }

  const register = async ({
    name,
    email,
    password,
    designation,
  }: {
    name: string
    email: string
    password: string
    designation: string
  }) => {
    const API_BASE_URL = await resolveApiBase()

    const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ name, email, password, designation }),
    })

    if (!response.ok) {
      const err = await response.json().catch(() => ({}))
      throw new Error(err.detail || "Registration failed")
    }

    persistAuth(await response.json())
  }

  const logout = () => {
    clearLogoutTimer()
    localStorage.clear()
    setToken(null)
    setUser(null)
  }

  /* ===================== CONTEXT ===================== */

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        register,
        logout,
        isAuthenticated: !!token,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
