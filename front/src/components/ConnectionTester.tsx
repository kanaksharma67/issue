// import React, { useState } from 'react';
// import { TestTube, Check, X, RefreshCw } from 'lucide-react';
// import { healthAPI } from '../lib/api-client';

// const ConnectionTester: React.FC = () => {
//   const [testing, setTesting] = useState(false);
//   const [results, setResults] = useState<{
//     frontend: boolean | null;
//     backend: boolean | null;
//     api: boolean | null;
//     network: boolean | null;
//   }>({
//     frontend: null,
//     backend: null,
//     api: null,
//     network: null,
//   });

//   const testConnections = async () => {
//     setTesting(true);
    
//     // Test frontend (self)
//     const frontendResult = true; // Frontend is always running if we see this
    
//     // Test backend API
//     let backendResult = false;
//     let apiResult = false;
    
//     try {
//       const healthResponse = await healthAPI.checkBackend();
//       backendResult = healthResponse.status === 200;
      
//       const rootResponse = await healthAPI.checkRoot();
//       apiResult = rootResponse.status === 200;
//     } catch (error) {
//       backendResult = false;
//       apiResult = false;
//     }
    
//     // Test network connectivity
//     let networkResult = false;
//     try {
//       const response = await fetch('https://api.ipify.org?format=json', { timeout: 5000 });
//       networkResult = response.ok;
//     } catch (error) {
//       networkResult = false;
//     }
    
//     setResults({
//       frontend: frontendResult,
//       backend: backendResult,
//       api: apiResult,
//       network: networkResult,
//     });
    
//     setTesting(false);
//   };

//   return (
//     <div className="bg-white rounded-lg shadow p-6">
//       <div className="flex items-center justify-between mb-4">
//         <div className="flex items-center gap-2">
//           <TestTube className="w-5 h-5 text-blue-600" />
//           <h3 className="text-lg font-semibold">Connection Tester</h3>
//         </div>
//         <button
//           onClick={testConnections}
//           disabled={testing}
//           className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md disabled:opacity-50"
//         >
//           {testing ? (
//             <>
//               <RefreshCw className="w-4 h-4 animate-spin" />
//               Testing...
//             </>
//           ) : (
//             <>
//               <RefreshCw className="w-4 h-4" />
//               Test Connections
//             </>
//           )}
//         </button>
//       </div>
      
//       <div className="space-y-3">
//         <div className="flex items-center justify-between p-3 bg-gray-50 rounded">
//           <span>Frontend (React App)</span>
//           {results.frontend === true ? (
//             <Check className="w-5 h-5 text-green-600" />
//           ) : results.frontend === false ? (
//             <X className="w-5 h-5 text-red-600" />
//           ) : (
//             <span className="text-gray-400">-</span>
//           )}
//         </div>
        
//         <div className="flex items-center justify-between p-3 bg-gray-50 rounded">
//           <span>Backend Server</span>
//           {results.backend === true ? (
//             <Check className="w-5 h-5 text-green-600" />
//           ) : results.backend === false ? (
//             <X className="w-5 h-5 text-red-600" />
//           ) : (
//             <span className="text-gray-400">-</span>
//           )}
//         </div>
        
//         <div className="flex items-center justify-between p-3 bg-gray-50 rounded">
//           <span>API Endpoints</span>
//           {results.api === true ? (
//             <Check className="w-5 h-5 text-green-600" />
//           ) : results.api === false ? (
//             <X className="w-5 h-5 text-red-600" />
//           ) : (
//             <span className="text-gray-400">-</span>
//           )}
//         </div>
        
//         <div className="flex items-center justify-between p-3 bg-gray-50 rounded">
//           <span>Internet Connection</span>
//           {results.network === true ? (
//             <Check className="w-5 h-5 text-green-600" />
//           ) : results.network === false ? (
//             <X className="w-5 h-5 text-red-600" />
//           ) : (
//             <span className="text-gray-400">-</span>
//           )}
//         </div>
//       </div>
      
//       <div className="mt-4 p-3 bg-blue-50 rounded border border-blue-200">
//         <h4 className="font-medium text-blue-800 mb-2">Network Information</h4>
//         <div className="space-y-1 text-sm">
//           <div className="flex justify-between">
//             <span className="text-gray-600">Frontend URL:</span>
//             <code className="text-blue-700">http://{window.location.hostname}:5173</code>
//           </div>
//           <div className="flex justify-between">
//             <span className="text-gray-600">Backend API:</span>
//             <code className="text-blue-700">{import.meta.env.VITE_API_BASE_URL}</code>
//           </div>
//           <div className="flex justify-between">
//             <span className="text-gray-600">Current Host:</span>
//             <span className="text-blue-700">{window.location.hostname}</span>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default ConnectionTester;