"use client"

import React from "react"

import { useState, useRef } from "react"
import { ChevronUp, ChevronDown, Play, Pause, Volume2, VolumeX, Maximize } from "lucide-react"
import { Search,Bell,User } from "lucide-react"
import logo2 from "../assets/Logo2.png"
import { useAuth } from "../contexts/auth-context"
import { useNavigate } from "react-router-dom"
import trainingSideImage from '../assets/training_side.png';


export default function Training() {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    introduction: true,
    identification: false,
    safety: false,
    introduction2: false,
  })
  const [selectedModule, setSelectedModule] = useState<number | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [volume, setVolume] = useState(100)
  const [isMuted, setIsMuted] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [showUserDropdown, setShowUserDropdown] = useState(false)
  const toggleUserDropdown = () => {
    setShowUserDropdown(!showUserDropdown)
  }
  const handleLogout = () => {
    logout()
    navigate("/login")
  }
  const handleChangeProfilePicture = () => {
    closeUserDropdown()
    // Add your profile picture change logic here
    console.log("Change profile picture clicked")
  }
  const closeUserDropdown = () => {
    setShowUserDropdown(false)
  }
  const handleUpdateBatch = () => {
    closeUserDropdown()
    // Add your update batch logic here
    console.log("Update batch clicked")
  }
  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }))
  }

  const modules = [
    { id: 1, name: "Module 1", completion: "36% Completed", videoUrl: "https://sample-videos.com/video.mp4" },
    { id: 2, name: "Module 2", completion: "0% Completed", videoUrl: "https://sample-videos.com/video.mp4" },
    { id: 3, name: "Module 3", completion: "0% Completed", videoUrl: "https://sample-videos.com/video.mp4" },
    { id: 4, name: "Module 4", completion: "0% Completed", videoUrl: "https://sample-videos.com/video.mp4" },
    { id: 5, name: "Module 5", completion: "0% Completed", videoUrl: "https://sample-videos.com/video.mp4" },
  ]

  const handleModuleClick = (moduleId: number) => {
    setSelectedModule(moduleId)
    setIsPlaying(true)
    setTimeout(() => {
      videoRef.current?.play()
    }, 0)
  }

  const handlePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause()
      } else {
        videoRef.current.play()
      }
      setIsPlaying(!isPlaying)
    }
  }

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = Number(e.target.value)
    setVolume(newVolume)
    if (videoRef.current) {
      videoRef.current.volume = newVolume / 100
    }
    if (newVolume === 0) {
      setIsMuted(true)
    } else {
      setIsMuted(false)
    }
  }

  const toggleMute = () => {
    if (videoRef.current) {
      if (isMuted) {
        videoRef.current.volume = volume / 100
        setIsMuted(false)
      } else {
        videoRef.current.volume = 0
        setIsMuted(true)
      }
    }
    setIsMuted(!isMuted)
  }

  const handleProgressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newProgress = Number(e.target.value)
    setProgress(newProgress)
    if (videoRef.current) {
      videoRef.current.currentTime = (newProgress / 100) * videoRef.current.duration
    }
  }

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const percent = (videoRef.current.currentTime / videoRef.current.duration) * 100
      setProgress(percent)
    }
  }

  return (
    <div className="min-h-screen bg-white-100">
      
        <div className="bg-gray-50 border-b border-gray-200 px-8 bg-white  py-4">
        <div className="flex items-center justify-center gap-6 max-w-full">
          <div className="flex-1 max-w-md ml-50 ">
            <div className="relative">
              <Search className="absolute right-3 top-3 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Search alerts, birds, or reports"
                className="w-full pl-10 pr-4 py-2.5 bg-gray-100 rounded text-gray-700 placeholder-gray-500 text-sm font-sans"
              />
            </div>
          </div>

          <div className="flex items-center gap-6  ml-120  ">
          <div className=" flex w-10 h-3items-center  justify-center overflow-hidden">
              <img
                src={logo2 || "/placeholder.svg"}
                alt="OmniBirdX Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <Bell size={20} className="text-gray-600 cursor-pointer hover:text-gray-800" />

            {/* USER DROPDOWN */}
            <div className="relative">
              <button
                type="button"
                onClick={toggleUserDropdown}
                className="flex items-center gap-2 bg-blue-600 rounded-full px-4 py-2 cursor-pointer hover:bg-blue-700 transition-colors"
                aria-expanded={showUserDropdown}
                aria-haspopup="true"
              >
                <User size={18} className="text-white" />
                <span className="text-white text-sm font-semibold">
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
                      {/* User Info */}
                      {/* <div className="px-4 py-3 border-b border-gray-100">
                        <p className="text-sm font-semibold text-gray-800">{user?.name || "User"}</p>
                        <p className="text-xs text-gray-500 mt-1">{user?.email || ""}</p>
                        {user?.designation && (
                          <p className="text-xs text-blue-600 mt-1">{user.designation}</p>
                        )}
                      </div> */}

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
                        className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-gray-50  transition-colors"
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



      {/* Tabs Navigation */}
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8">
            <button className="px-4 py-4 text-blue-600 border-b-2 border-blue-600 font-medium text-sm focus:outline-none">
              Training
            </button>
            <button className="px-4 py-4 text-gray-600 hover:text-gray-900 font-medium text-sm focus:outline-none">
              Team Completion
            </button>
            <button className="px-4 py-4 text-gray-600 hover:text-gray-900 font-medium text-sm focus:outline-none">
              Exam
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column */}
          <div className="lg:col-span-2">
            {/* Header */}
            <div className="mb-6">
              <div className="flex items-center gap-3 mb-4">
                <h1 className="text-3xl font-bold text-gray-900">Training</h1>
                {/* <span className="bg-blue-500 text-white text-xs font-semibold px-2 py-1 rounded">326 × 47</span> */}
              </div>
              <p className="text-gray-600 text-sm leading-relaxed">
                This training program provides participants with comprehensive knowledge and practical skills to
                effectively operate the Bird Hazard Monitoring System.
              </p>
            </div>

            {/* Accordion Sections */}
            <div className="space-y-4">
              {/* Introduction to Bird Hazard */}
              <div className="border border-gray-200 rounded-lg bg-white">
                <button
                  onClick={() => toggleSection("introduction")}
                  className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                >
                  <h3 className="text-gray-900 font-semibold text-left">Introduction to Bird Hazard</h3>
                  {expandedSections["introduction"] ? (
                    <ChevronUp className="w-5 h-5 text-gray-600" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-600" />
                  )}
                </button>

                {expandedSections["introduction"] && (
                  <div className="px-6 pb-6 border-t border-gray-200">
                    <p className="text-gray-600 text-sm mb-6 leading-relaxed">
                      This training program provides participants with comprehensive knowledge and practical skills to
                      effectively operate the Bird Hazard Monitoring System.
                    </p>

                    {/* Modules */}
                    <div className="grid grid-cols-5 gap-4">
                      {modules.map((module) => (
                        <div key={module.id} className="flex flex-col items-center text-center">
                          <button 
                            onClick={() => handleModuleClick(module.id)}
                            className={`w-12 h-12 rounded border-2 flex items-center justify-center transition-colors mb-2 ${
                              selectedModule === module.id 
                                ? "border-blue-600 bg-blue-50" 
                                : "border-gray-300 hover:border-blue-500"
                            }`}
                          >
                            <Play className="w-5 h-5 text-gray-700 fill-gray-700" />
                          </button>
                          <p className="text-gray-900 text-sm font-medium mb-1">{module.name}</p>
                          <p
                            className={`text-xs font-medium ${module.completion.includes("36%") ? "text-blue-600" : "text-gray-500"}`}
                          >
                            {module.completion}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Bird Identification Training */}
              <div className="border border-gray-200 rounded-lg bg-white">
                <button
                  onClick={() => toggleSection("identification")}
                  className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                >
                  <h3 className="text-gray-900 font-semibold text-left">Bird Identification Training</h3>
                  {expandedSections["identification"] ? (
                    <ChevronUp className="w-5 h-5 text-gray-600" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-600" />
                  )}
                </button>

                {expandedSections["identification"] && (
                  <div className="px-6 pb-6 border-t border-gray-200">
                    <p className="text-gray-600 text-sm leading-relaxed">
                      It covers bird activity detection, radar and visual data interpretation, reporting procedures, and
                      mitigation strategies to reduce bird strike risks around airfields.
                    </p>
                  </div>
                )}
              </div>

              {/* Safety Protocol Guidance */}
              <div className="border border-gray-200 rounded-lg bg-white">
                <button
                  onClick={() => toggleSection("safety")}
                  className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                >
                  <h3 className="text-gray-900 font-semibold text-left">Safety Protocol Guidance</h3>
                  {expandedSections["safety"] ? (
                    <ChevronUp className="w-5 h-5 text-gray-600" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-600" />
                  )}
                </button>

                {expandedSections["safety"] && (
                  <div className="px-6 pb-6 border-t border-gray-200">
                    <p className="text-gray-600 text-sm leading-relaxed">
                      Trainees will learn system features, real-time monitoring techniques, and best practices for
                      maintaining aviation safety through proactive bird management.
                    </p>
                  </div>
                )}
              </div>

              {/* Introduction to Bird Hazard (Duplicate) */}
              <div className="border border-gray-200 rounded-lg bg-white">
                <button
                  onClick={() => toggleSection("introduction2")}
                  className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                >
                  <h3 className="text-gray-900 font-semibold text-left">Introduction to Bird Hazard</h3>
                  {expandedSections["introduction2"] ? (
                    <ChevronUp className="w-5 h-5 text-gray-600" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-600" />
                  )}
                </button>

                {expandedSections["introduction2"] && (
                  <div className="px-6 pb-6 border-t border-gray-200">
                    <p className="text-gray-600 text-sm leading-relaxed">
                      This training program provides participants with comprehensive knowledge and practical skills to
                      effectively operate the Bird Hazard Monitoring System.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Video Player or Illustration */}
          <div className="hidden lg:flex lg:col-span-1 items-center justify-center">
            {selectedModule ? (
              <div className="w-full bg-gray-900 rounded-lg overflow-hidden shadow-lg">
                {/* Video Player Container */}
                <div className="relative bg-black aspect-video flex items-center justify-center">
                  <video
                    ref={videoRef}
                    className="w-full h-full"
                    onTimeUpdate={handleTimeUpdate}
                    onEnded={() => setIsPlaying(false)}
                  >
                    <source src={modules.find(m => m.id === selectedModule)?.videoUrl} type="video/mp4" />
                    Your browser does not support the video tag.
                  </video>

                  {/* Play Button Overlay */}
                  {!isPlaying && (
                    <button
                      onClick={handlePlayPause}
                      className="absolute inset-0 flex items-center justify-center bg-black/30 hover:bg-black/50 transition-colors"
                    >
                      <Play className="w-16 h-16 text-white fill-white" />
                    </button>
                  )}
                </div>

                {/* Video Controls */}
                <div className="bg-gray-800 p-4 space-y-3">
                  {/* Progress Bar */}
                  <div className="flex items-center gap-2">
                    <span className="text-white text-xs">
                      {Math.floor(progress)}%
                    </span>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={progress}
                      onChange={handleProgressChange}
                      className="flex-1 h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-blue-600"
                    />
                  </div>

                  {/* Control Buttons */}
                  <div className="flex items-center justify-between">
                    {/* Play/Pause */}
                    <button
                      onClick={handlePlayPause}
                      className="flex items-center gap-2 text-white hover:text-blue-400 transition-colors"
                    >
                      {isPlaying ? (
                        <Pause className="w-5 h-5" />
                      ) : (
                        <Play className="w-5 h-5 fill-white" />
                      )}
                      <span className="text-sm">{isPlaying ? "Pause" : "Play"}</span>
                    </button>

                    {/* Volume Control */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={toggleMute}
                        className="text-white hover:text-blue-400 transition-colors"
                      >
                        {isMuted ? (
                          <VolumeX className="w-5 h-5" />
                        ) : (
                          <Volume2 className="w-5 h-5" />
                        )}
                      </button>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={isMuted ? 0 : volume}
                        onChange={handleVolumeChange}
                        className="w-20 h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-blue-600"
                      />
                    </div>

                    {/* Fullscreen */}
                    <button className="text-white hover:text-blue-400 transition-colors">
                      <Maximize className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Module Info */}
                  <div className="border-t border-gray-700 pt-3">
                    <p className="text-white font-semibold text-sm">
                      {modules.find(m => m.id === selectedModule)?.name}
                    </p>
                    <p className="text-gray-400 text-xs mt-1">
                      {modules.find(m => m.id === selectedModule)?.completion}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <img 
                src={trainingSideImage || "/placeholder.svg"} 
                alt="Training side illustration" 
                className="w-full h-auto max-w-md"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
