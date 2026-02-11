import axios from 'axios';

// Get API URL from environment or default to localhost
const getApiUrl = () => {
  // Check if we're in Electron
  if (window.electronAPI) {
    return 'http://localhost:8000'; // Electron always uses localhost
  }
  
  // For web, use environment variable
  const apiUrl = import.meta.env.VITE_API_BASE_URL;
  
  // Fallback logic based on current hostname
  if (!apiUrl || apiUrl === '') {
    const hostname = window.location.hostname;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'http://localhost:8000';
    }
    return `http://${hostname}:8000`;
  }
  
  return apiUrl;
};

const API_BASE_URL = getApiUrl();
console.log(`🌐 Using API URL: ${API_BASE_URL}`);

// Create axios instance
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Request interceptor for auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear auth data on 401
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
      
      // Only redirect if not on login page
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    
    // Handle network errors
    if (error.code === 'ECONNABORTED' || error.message === 'Network Error') {
      console.error('Network error - cannot connect to backend');
      // Show user-friendly error message
      if (window.showNotification) {
        window.showNotification('Cannot connect to server. Please check if backend is running.', 'error');
      }
    }
    
    return Promise.reject(error);
  }
);

// Auth API functions
export const authAPI = {
  login: (email: string, password: string) =>
    apiClient.post('/api/auth/login', { email, password }),
  
  register: (userData: any) =>
    apiClient.post('/api/auth/register', userData),
  
  getCurrentUser: () => {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },
  
  isAuthenticated: () => {
    return !!localStorage.getItem('access_token');
  },
  
  logout: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
  },
};

// Record API functions
export const recordsAPI = {
  // Dog Walking
  createDogWalking: (data: any) => apiClient.post('/api/dog-walking', data),
  getDogWalking: () => apiClient.get('/api/dog-walking'),
  
  // Grass Cutting
  createGrassCutting: (data: any) => apiClient.post('/api/grass-cutting', data),
  getGrassCutting: () => apiClient.get('/api/grass-cutting'),
  
  // Pest Control
  createPestControl: (data: any) => apiClient.post('/api/pest-control', data),
  getPestControl: () => apiClient.get('/api/pest-control'),
  
  // Pyrotechnics
  createPyrotechnics: (data: any) => apiClient.post('/api/pyrotechnics', data),
  getPyrotechnics: () => apiClient.get('/api/pyrotechnics'),
  
  // Bird Watcher
  createBirdWatcher: (data: any) => apiClient.post('/api/bird-watcher', data),
  getBirdWatcher: () => apiClient.get('/api/bird-watcher'),
  
  // Bird Scarer
  createBirdScarer: (data: any) => apiClient.post('/api/bird-scarer', data),
  getBirdScarer: () => apiClient.get('/api/bird-scarer'),
  
  // Ferro Traplight
  createFerroTraplight: (data: any) => apiClient.post('/api/ferro-traplight', data),
  getFerroTraplight: () => apiClient.get('/api/ferro-traplight'),
  
  // Acoustic Devices
  createAcousticDevices: (data: any) => apiClient.post('/api/acoustic-devices', data),
  getAcousticDevices: () => apiClient.get('/api/acoustic-devices'),
  
  // Zone Guns
  createZoneGuns: (data: any) => apiClient.post('/api/zone-guns', data),
  getZoneGuns: () => apiClient.get('/api/zone-guns'),
  
  // All records
  getAllRecords: () => apiClient.get('/api/all-records'),
  
  // Users
  getUsers: () => apiClient.get('/api/users'),
  
  // Export
  exportRecords: () => 
    apiClient.post('/api/export', {}, { responseType: 'blob' }),
};

// Health check
export const healthAPI = {
  checkBackend: () => apiClient.get('/health'),
  checkRoot: () => apiClient.get('/'),
};

export default apiClient;