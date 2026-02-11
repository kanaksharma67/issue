import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'path'

export default defineConfig(({ mode }) => {
  // Get environment variables with defaults
  const apiUrl = process.env.VITE_API_BASE_URL || 'http://192.168.1.20:8000'
  const devHost = process.env.VITE_DEV_HOST || '0.0.0.0'
  const networkIP = '192.168.1.20' // Your new static IP
  
  console.log(`🚀 Running in ${mode} mode`)
  console.log(`🌐 API URL: ${apiUrl}`)
  console.log(`🏠 Dev Host: ${devHost}`)
  console.log(`📱 Network IP: ${networkIP}`)
  console.log(`🔧 Local URL: http://localhost:5173`)
  console.log(`🔧 Network URL: http://${networkIP}:5173`)
  
  return {
    plugins: [react(), tailwindcss()],
    base: './',
    
    // Development server configuration
    server: {
      host: '0.0.0.0', // Allow all network connections
      port: 5173,
      strictPort: true, // Don't try other ports if 5173 is busy
      cors: true,
      allowedHosts: [
        'localhost',
        '127.0.0.1',
        networkIP,
        `.${networkIP.split('.').slice(0, 3).join('.')}.`, // Allow all in subnet
      ],
      
      // WebSocket configuration for HMR (Hot Module Replacement)
      hmr: {
        host: 'localhost', // Use localhost for HMR on same machine
        protocol: 'ws',
        port: 5173,
      },
      
      // File system access
      fs: {
        allow: ['..', '.'],
      },
      
      // Network headers
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
        'Access-Control-Allow-Credentials': 'true',
      },
      
      // Proxy for API if needed (optional)
      proxy: {
        '/api': {
          target: apiUrl,
          changeOrigin: true,
          secure: false,
          ws: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
    
    // Preview server configuration
    preview: {
      host: devHost,
      port: 5173,
      strictPort: true,
      cors: true,
      headers: {
        'Access-Control-Allow-Origin': '*',
      },
    },
    
    // Resolve aliases
    resolve: {
      alias: {
        '@': resolve(__dirname, './src'),
        '@components': resolve(__dirname, './src/components'),
        '@pages': resolve(__dirname, './src/pages'),
        '@services': resolve(__dirname, './src/services'),
        '@hooks': resolve(__dirname, './src/hooks'),
        '@utils': resolve(__dirname, './src/utils'),
        '@types': resolve(__dirname, './src/types'),
      },
    },
    
    // Environment variables for build
    define: {
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify(apiUrl),
      'import.meta.env.VITE_NETWORK_IP': JSON.stringify(networkIP),
      'import.meta.env.MODE': JSON.stringify(mode),
    },
    
    // Build configuration
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      sourcemap: mode === 'development',
      minify: mode === 'production' ? 'esbuild' : false,
      chunkSizeWarningLimit: 1600,
      rollupOptions: {
        output: {
          manualChunks: {
            'react-vendor': ['react', 'react-dom', 'react-router-dom'],
            'ui-vendor': ['lucide-react', 'axios'],
            'map-vendor': ['leaflet', 'react-leaflet'],
            'chart-vendor': ['chart.js'],
            'data-vendor': ['xlsx', 'papaparse'],
          },
          // Better chunk naming
          chunkFileNames: 'assets/[name]-[hash].js',
          entryFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash][extname]',
        },
        external: [], // Add any external dependencies if needed
      },
      // Target modern browsers
      target: 'es2020',
      // Reduce build warnings
      reportCompressedSize: false,
    },
    
    publicDir: 'public',
    
    // Optimize dependencies
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-router-dom',
        'axios',
        'lucide-react',
      ],
      exclude: ['*.geojson', '*.json'],
      esbuildOptions: {
        target: 'es2020',
      },
    },
    
    // CSS configuration
    css: {
      devSourcemap: true,
      postcss: {
        plugins: [],
      },
    },
  }
})