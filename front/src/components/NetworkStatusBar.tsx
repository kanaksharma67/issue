// import React, { useState, useEffect } from 'react';
// import { Wifi, WifiOff, Server, Globe, X } from 'lucide-react';

// const NetworkStatusBar: React.FC = () => {
//   const [showNetworkInfo, setShowNetworkInfo] = useState(false);
//   const [networkIP, setNetworkIP] = useState('');
//   const [isOnline, setIsOnline] = useState(navigator.onLine);

//   useEffect(() => {
//     // Detect network status
//     const handleOnline = () => setIsOnline(true);
//     const handleOffline = () => setIsOnline(false);

//     window.addEventListener('online', handleOnline);
//     window.addEventListener('offline', handleOffline);

//     // Detect local IP address
//     const detectIP = async () => {
//       try {
//         // Method 1: Try WebRTC
//         const pc = new RTCPeerConnection({ iceServers: [] });
//         pc.createDataChannel('');
//         pc.createOffer().then(offer => pc.setLocalDescription(offer));
        
//         pc.onicecandidate = (event) => {
//           if (event.candidate) {
//             const candidate = event.candidate.candidate;
//             const match = candidate.match(/([0-9]{1,3}(\.[0-9]{1,3}){3})/);
//             if (match) {
//               setNetworkIP(match[1]);
//             }
//             pc.close();
//           }
//         };
        
//         // Fallback: If WebRTC fails, use fetch to get public IP
//         setTimeout(async () => {
//           if (!networkIP) {
//             try {
//               const response = await fetch('https://api.ipify.org?format=json');
//               const data = await response.json();
//               setNetworkIP(data.ip);
//             } catch (error) {
//               console.log('Could not detect IP');
//             }
//           }
//         }, 1000);
//       } catch (error) {
//         console.log('WebRTC not available');
//       }
//     };

//     detectIP();

//     return () => {
//       window.removeEventListener('online', handleOnline);
//       window.removeEventListener('offline', handleOffline);
//     };
//   }, [networkIP]);

//   if (!showNetworkInfo) {
//     return (
//       <button
//         onClick={() => setShowNetworkInfo(true)}
//         className="fixed bottom-4 right-4 z-50 bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-full shadow-lg"
//         title="Show network info"
//       >
//         <Globe className="w-5 h-5" />
//       </button>
//     );
//   }

//   const currentHost = window.location.hostname;
//   const isLocalhost = currentHost === 'localhost' || currentHost === '127.0.0.1';
//   const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
//   const networkUrl = isLocalhost ? 
//     `http://${networkIP || '192.168.1.44'}:5173` : 
//     `http://${currentHost}:5173`;

//   return (
//     <div className="fixed bottom-4 right-4 z-50">
//       <div className="bg-gray-900 text-white p-4 rounded-lg shadow-lg max-w-md">
//         <div className="flex items-center justify-between mb-3">
//           <h3 className="font-semibold">Network Status</h3>
//           <div className="flex items-center gap-2">
//             <div className="flex items-center gap-1">
//               {isOnline ? (
//                 <Wifi className="w-4 h-4 text-green-400" />
//               ) : (
//                 <WifiOff className="w-4 h-4 text-red-400" />
//               )}
//               <span className="text-xs">{isOnline ? 'Online' : 'Offline'}</span>
//             </div>
//             <button 
//               onClick={() => setShowNetworkInfo(false)}
//               className="text-gray-400 hover:text-white"
//             >
//               <X className="w-4 h-4" />
//             </button>
//           </div>
//         </div>
        
//         <div className="space-y-3">
//           <div>
//             <p className="text-sm text-gray-300 mb-1">Access URLs:</p>
//             <div className="space-y-2">
//               <div>
//                 <p className="text-xs text-gray-400 mb-1">Frontend (This App):</p>
//                 <div className="flex items-center gap-2">
//                   <code className="text-xs bg-gray-800 px-2 py-1 rounded flex-1 truncate">
//                     {networkUrl}
//                   </code>
//                   <button
//                     onClick={() => window.open(networkUrl, '_blank')}
//                     className="text-xs bg-blue-600 hover:bg-blue-700 px-2 py-1 rounded"
//                   >
//                     Open
//                   </button>
//                 </div>
//               </div>
              
//               <div>
//                 <p className="text-xs text-gray-400 mb-1">Backend API:</p>
//                 <div className="flex items-center gap-2">
//                   <code className="text-xs bg-gray-800 px-2 py-1 rounded flex-1 truncate">
//                     {apiUrl}
//                   </code>
//                   <button
//                     onClick={() => window.open(apiUrl, '_blank')}
//                     className="text-xs bg-green-600 hover:bg-green-700 px-2 py-1 rounded"
//                   >
//                     Open
//                   </button>
//                 </div>
//               </div>
//             </div>
//           </div>
          
//           <div className="pt-2 border-t border-gray-700">
//             <p className="text-xs text-gray-300 mb-2">Quick Access:</p>
//             <div className="flex flex-wrap gap-2">
//               <button
//                 onClick={() => window.open(`http://localhost:5173`, '_blank')}
//                 className="text-xs bg-gray-700 hover:bg-gray-600 px-2 py-1 rounded"
//               >
//                 Localhost
//               </button>
//               <button
//                 onClick={() => window.open(`http://192.168.1.44:5173`, '_blank')}
//                 className="text-xs bg-gray-700 hover:bg-gray-600 px-2 py-1 rounded"
//               >
//                 Network (192.168.1.44)
//               </button>
//               <button
//                 onClick={() => window.open(`${apiUrl}/docs`, '_blank')}
//                 className="text-xs bg-purple-600 hover:bg-purple-700 px-2 py-1 rounded"
//               >
//                 API Docs
//               </button>
//             </div>
//           </div>
          
//           <div className="text-xs text-gray-400">
//             <p>Detected IP: {networkIP || 'Not detected'}</p>
//             <p>Current mode: {isLocalhost ? 'Localhost' : 'Network'}</p>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default NetworkStatusBar;