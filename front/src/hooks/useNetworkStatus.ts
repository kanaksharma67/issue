import { useState, useEffect } from 'react';
import { healthAPI } from '../lib/api-client';

export const useNetworkStatus = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [networkIP, setNetworkIP] = useState<string>('');

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Detect local IP
    const detectLocalIP = async () => {
      try {
        const response = await fetch('https://api.ipify.org?format=json');
        const data = await response.json();
        setNetworkIP(data.ip);
      } catch (error) {
        console.error('Could not detect public IP');
      }
    };

    // Check backend status
    const checkBackend = async () => {
      try {
        await healthAPI.checkBackend();
        setBackendStatus('online');
      } catch (error) {
        setBackendStatus('offline');
      }
    };

    detectLocalIP();
    checkBackend();
    
    // Check backend every 30 seconds
    const interval = setInterval(checkBackend, 30000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, []);

  return {
    isOnline,
    backendStatus,
    networkIP,
    isBackendOnline: backendStatus === 'online',
    networkUrl: `http://${window.location.hostname || 'localhost'}:5173`,
    apiUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000',
  };
};