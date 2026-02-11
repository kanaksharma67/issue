/**
 * Network utilities for Bird Mitigation System
 */

// Network configuration
export const NETWORK_CONFIG = {
  IP: import.meta.env.VITE_NETWORK_IP || '192.168.1.20',
  FRONTEND_PORT: 5173,
  BACKEND_PORT: 8000,
} as const;

// URLs for different environments
export const getFrontendURL = (): string => {
  if (import.meta.env.DEV) {
    return `http://localhost:${NETWORK_CONFIG.FRONTEND_PORT}`;
  }
  return `http://${NETWORK_CONFIG.IP}:${NETWORK_CONFIG.FRONTEND_PORT}`;
};

export const getBackendURL = (): string => {
  const apiUrl = import.meta.env.VITE_API_BASE_URL;
  if (apiUrl) {
    return apiUrl;
  }
  
  if (import.meta.env.DEV) {
    return `http://localhost:${NETWORK_CONFIG.BACKEND_PORT}`;
  }
  return `http://${NETWORK_CONFIG.IP}:${NETWORK_CONFIG.BACKEND_PORT}`;
};

export const getApiDocsURL = (): string => {
  const backendUrl = getBackendURL();
  return `${backendUrl}/docs`;
};

// Network status check
export const checkNetworkStatus = async (): Promise<{
  frontend: boolean;
  backend: boolean;
  apiDocs: boolean;
  networkIP: string;
}> => {
  const backendUrl = getBackendURL();
  const frontendUrl = getFrontendURL();
  
  try {
    // Check backend
    const backendResponse = await fetch(`${backendUrl}/health`, {
      method: 'GET',
      cache: 'no-cache',
    }).catch(() => null);
    
    // Check frontend
    const frontendResponse = await fetch(frontendUrl, {
      method: 'HEAD',
      cache: 'no-cache',
      mode: 'no-cors',
    }).catch(() => null);
    
    return {
      frontend: !!frontendResponse,
      backend: backendResponse?.ok || false,
      apiDocs: !!backendResponse?.ok,
      networkIP: NETWORK_CONFIG.IP,
    };
  } catch (error) {
    console.error('Network check failed:', error);
    return {
      frontend: false,
      backend: false,
      apiDocs: false,
      networkIP: NETWORK_CONFIG.IP,
    };
  }
};

// Display network information
export const displayNetworkInfo = (): void => {
  console.log('🌐 Network Configuration:');
  console.log('-------------------------');
  console.log(`Network IP: ${NETWORK_CONFIG.IP}`);
  console.log(`Frontend URL: ${getFrontendURL()}`);
  console.log(`Backend URL: ${getBackendURL()}`);
  console.log(`API Docs: ${getApiDocsURL()}`);
  console.log('-------------------------');
  
  if (import.meta.env.DEV) {
    console.log('📱 For network access:');
    console.log(`   Frontend: http://${NETWORK_CONFIG.IP}:${NETWORK_CONFIG.FRONTEND_PORT}`);
    console.log(`   Backend:  http://${NETWORK_CONFIG.IP}:${NETWORK_CONFIG.BACKEND_PORT}`);
    console.log(`   API Docs: http://${NETWORK_CONFIG.IP}:${NETWORK_CONFIG.BACKEND_PORT}/docs`);
  }
};