// bird-view.tsx - Complete Bird Observation Viewer in React + TypeScript + Tailwind CSS
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  ChevronLeft, ChevronRight, Filter, Download, 
  Search, Loader2, BarChart3, Calendar, MapPin, 
  FileText, AlertCircle, CheckCircle, ChevronDown
} from 'lucide-react';

// =============== CONFIGURATION ===============
import logo1 from "../assets/Logo1.png";
import logo2 from "../assets/Logo2.png";

// Import all CSV files dynamically using Vite's glob import (lazy loading to save memory)
const csvFilesModules = import.meta.glob('../assets/converted_csvs/*.csv', { query: '?url', eager: false })

// Cache for loaded CSV URLs
const csvFilesCache: Record<string, string> = {}

// Helper to get CSV file URL
async function getCsvFileUrl(path: string): Promise<string | null> {
  try {
    if (csvFilesCache[path]) {
      return csvFilesCache[path]
    }
    const module = csvFilesModules[path]
    if (module) {
      const url = await module()
      const urlString = typeof url === 'string' ? url : (url as any)?.default || null
      if (urlString) {
        csvFilesCache[path] = urlString
      }
      return urlString
    }
  } catch (error) {
    console.warn(`[bird-view] Failed to load CSV ${path}:`, error)
  }
  return null
}

const CSV_FOLDER_DEFAULT = '/converted_csvs';
const LOGO_LEFT_PATH = logo1;
const LOGO_RIGHT_PATH = logo2;
const APP_TITLE = 'Bird Observation Analysis For India States';

// =============== TYPES ===============
interface BirdData {
  commonName: string;
  scientificName: string;
  state: string;
  month: string;
  week: string;
  season: string;
  probability: number;
}

interface StateFile {
  name: string;
  path: string;
}

interface AnalysisData {
  birdsCame: string[];
  birdsLeft: string[];
}

// =============== UTILITY FUNCTIONS ===============
const MONTH_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const SEASON_LABELS = ['Summer', 'Monsoon', 'Post Monsoon', 'Winter'];
const SEASON_ORDER = ['Winter', 'Summer', 'Monsoon', 'Post Monsoon'];

const getSeasonFromMonthWeek = (month: string, week: string): string => {
  if (!month) return 'Unknown';
  
  const monthLower = month.toLowerCase();
  if (monthLower.includes('april') || monthLower.includes('may') || monthLower.includes('june')) {
    return 'Summer';
  }
  if (monthLower.includes('july') || monthLower.includes('august') || monthLower.includes('september')) {
    return 'Monsoon';
  }
  if (monthLower.includes('october') || monthLower.includes('november')) {
    return 'Post Monsoon';
  }
  if (monthLower.includes('december')) {
    if (week.includes('1') || week.includes('2')) return 'Post Monsoon';
    return 'Winter';
  }
  if (monthLower.includes('january') || monthLower.includes('february') || monthLower.includes('march')) {
    return 'Winter';
  }
  return 'Unknown';
};

const normalizeMonthName = (month: string): string => {
  if (!month) return '';
  const shortMonth = month.substring(0, 3).toLowerCase();
  const monthMap: Record<string, string> = {
    'jan': 'January', 'feb': 'February', 'mar': 'March',
    'apr': 'April', 'may': 'May', 'jun': 'June',
    'jul': 'July', 'aug': 'August', 'sep': 'September',
    'oct': 'October', 'nov': 'November', 'dec': 'December'
  };
  return monthMap[shortMonth] || month.charAt(0).toUpperCase() + month.slice(1).toLowerCase();
};

const normalizeWeek = (week: string): string => {
  if (!week) return 'Unknown';
  const match = week.match(/\d+/);
  if (match) {
    const weekNum = parseInt(match[0]);
    if (weekNum >= 1 && weekNum <= 4) {
      return `Week ${weekNum}`;
    }
  }
  if (week.toLowerCase().includes('week')) {
    return week.charAt(0).toUpperCase() + week.slice(1).toLowerCase();
  }
  return week;
};

const formatNumber = (value: number): string => {
  if (Math.abs(value) < 0.001) return '0';
  if (Math.abs(value - Math.round(value)) < 0.0001) return Math.round(value).toString();
  
  // Format to 4 decimal places, remove trailing zeros
  const formatted = value.toFixed(4);
  return formatted.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
};

// CSV Parser Utility
const parseCSV = (text: string): string[][] => {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let insideQuotes = false;
  
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];
    
    if (char === '"' && !insideQuotes) {
      insideQuotes = true;
    } else if (char === '"' && insideQuotes) {
      if (nextChar === '"') {
        // Escaped quote
        currentField += '"';
        i++; // Skip next char
      } else {
        insideQuotes = false;
      }
    } else if (char === ',' && !insideQuotes) {
      currentRow.push(currentField);
      currentField = '';
    } else if (char === '\n' && !insideQuotes) {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else if (char === '\r') {
      // Skip carriage returns
      continue;
    } else {
      currentField += char;
    }
  }
  
  // Add last row
  if (currentField !== '' || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }
  
  return rows;
};

// =============== MAIN COMPONENT ===============
const BirdView: React.FC = () => {
  // =============== STATE ===============
  const [stateFiles, setStateFiles] = useState<StateFile[]>([]);
  const [selectedState, setSelectedState] = useState<string>('');
  const [selectedSeason, setSelectedSeason] = useState<string>('All Seasons');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [rowsLimit, setRowsLimit] = useState<string>('All');
  const [sortDesc, setSortDesc] = useState<boolean>(true);
  
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingState, setLoadingState] = useState<string>('');
  const [loadingProgress, setLoadingProgress] = useState<{ current: number; total: number } | null>(null);
  
  const [birdData, setBirdData] = useState<BirdData[]>([]);
  const [displayData, setDisplayData] = useState<BirdData[]>([]);
  const [filteredData, setFilteredData] = useState<BirdData[]>([]);
  
  const [graphPage, setGraphPage] = useState<number>(0);
  const recordsPerPage = 5;
  
  const [seasonalAnalysis, setSeasonalAnalysis] = useState<AnalysisData>({ birdsCame: [], birdsLeft: [] });
  const [showAnalysis, setShowAnalysis] = useState<boolean>(false);
  
  const [statusMessage, setStatusMessage] = useState<string>('Ready');
  const [error, setError] = useState<string>('');
  
  const [isFilterReady, setIsFilterReady] = useState<boolean>(false);
  
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstance = useRef<any>(null);

  // =============== EFFECTS ===============
  // Discover available state files on component mount
  useEffect(() => {
    discoverStateFiles();
  }, []);

  // Load data when selected state changes
  useEffect(() => {
    if (selectedState) {
      loadStateData(selectedState);
    }
  }, [selectedState]);

  // Apply filters when relevant state changes
  useEffect(() => {
    applyFilters();
  }, [birdData, selectedState, selectedSeason, searchQuery, rowsLimit, sortDesc]);

  // Update seasonal analysis when season changes
  useEffect(() => {
    if (selectedSeason !== 'All Seasons') {
      calculateSeasonalAnalysis();
      setShowAnalysis(true);
    } else {
      setShowAnalysis(false);
    }
  }, [selectedSeason, birdData]);

  // Check if filter button should be enabled
  useEffect(() => {
    const hasSelectedState = selectedState !== '';
    const hasSelectedSeason = selectedSeason !== '';
    setIsFilterReady(hasSelectedState && hasSelectedSeason);
  }, [selectedState, selectedSeason]);

  // Update graph when data changes
  useEffect(() => {
    renderGraph();
    return () => {
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }
    };
  }, [filteredData, graphPage]);

  // =============== DATA LOADING FUNCTIONS ===============
  const discoverStateFiles = async () => {
    try {
      setLoading(true);
      setStatusMessage('Discovering available state files from assets...');
      
      // Extract CSV files from the glob modules (lazy loaded)
      const stateFilesList: StateFile[] = [];
      const csvPaths = Object.keys(csvFilesModules);
      
      // Load URLs for all CSV files
      const csvUrlPromises = csvPaths.map(async (path) => {
        const url = await getCsvFileUrl(path);
        if (url) {
          const fileName = path.split('/').pop() || '';
          if (fileName.endsWith('.csv')) {
            const stateName = fileName
              .replace('.csv', '')
              .replace(/_/g, ' ')
              .replace(/\b\w/g, l => l.toUpperCase());
            
            return {
              name: stateName,
              path: url
            };
          }
        }
        return null;
      });
      
      const loadedFiles = (await Promise.all(csvUrlPromises)).filter((f): f is StateFile => f !== null);
      
      if (loadedFiles.length === 0) {
        // Fallback: Try to load from a predefined list
        const fallbackStates = ['Delhi', 'Maharashtra','maharashtra', 'Kerala', 'bihar', 'andamannicobar', 'Andrapradesh', 'arunachalpradesh', 'Assam', 'chandigarh','chatishgarh','DadraNagarHaveli', 'Daman Diu', 'goa','gujrat','haryana','himachal_pradesh','jammu_and_kashmir','Jharkhand','karnataka','kerala','ladakh','Lakshadweep','madhya_pradesh','manipur','Meghalaya','Mizoram','nagaland','odisha','Puducherry','Punjab','Rajasthan','sikkim','tamil_nadu','Telangana','tirupura','UttarPradesh','Uttarakhand'];
        const fallbackFiles = fallbackStates.map(state => ({
          name: state,
          path: `${CSV_FOLDER_DEFAULT}/${state.toLowerCase().replace(' ', '_')}.csv`
        }));
        
        setStateFiles(fallbackFiles);
        setSelectedState(fallbackStates[0]);
        setStatusMessage(`Loaded ${fallbackStates.length} predefined states`);
      } else {
        setStateFiles(loadedFiles);
        setSelectedState(loadedFiles[0]?.name || '');
        setStatusMessage(`Found ${loadedFiles.length} state files`);
      }
    } catch (err) {
      console.error('Error discovering state files:', err);
      setError('Could not discover CSV files from assets folder.');
      
      // Fallback to demo data
      const demoStates = ['Delhi', 'Maharashtra', 'Kerala', 'bihar', 'andamannicobar', 'Andrapradesh', 'arunachalpradesh', 'Assam', 'chandigarh','chatishgarh','DadraNagarHaveli', 'DamanDiu', 'goa','gujrat','haryana','himachal_pradesh','jammu_and_kashmir','Jharkhand','karnataka','kerala','ladakh','Lakshadweep','madhya_pradesh','maharashtra','manipur','Meghalaya','Mizoram','nagaland','odisha','Puducherry','Punjab','Rajasthan','sikkim','tamil_nadu','Telangana','tirupura','UttarPradesh','Uttarakhand'];
      const demoFiles = demoStates.map(state => ({
        name: state,
        path: `${CSV_FOLDER_DEFAULT}/${state.toLowerCase().replace(' ', '_')}.csv`
      }));
      
      setStateFiles(demoFiles);
      setSelectedState(demoStates[0]);
      setStatusMessage('Using demo states - CSV files should be in assets/converted_csvs');
    } finally {
      setLoading(false);
    }
  };

  const loadStateData = async (stateName: string) => {
    setLoading(true);
    setLoadingState(stateName);
    setError('');
    setStatusMessage(`Loading ${stateName}...`);
    
    try {
      const stateFile = stateFiles.find(f => f.name === stateName);
      if (!stateFile) {
        throw new Error(`No file found for ${stateName}`);
      }
      
      // Fetch CSV file
      const response = await fetch(stateFile.path);
      if (!response.ok) {
        throw new Error(`Failed to load ${stateFile.path}: ${response.status} ${response.statusText}`);
      }
      
      const csvText = await response.text();
      const parsedData = parseCSVData(csvText, stateName);
      
      setBirdData(parsedData);
      setStatusMessage(`Loaded ${stateName} (${parsedData.length} birds)`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      console.error('Error loading state data:', err);
      setError(`Failed to load ${stateName}: ${errorMessage}`);
      setStatusMessage(`Error loading ${stateName}`);
      
      // Load sample data for demonstration
      loadSampleData(stateName);
    } finally {
      setLoading(false);
      setLoadingState('');
    }
  };

  const parseCSVData = (csvText: string, stateName: string): BirdData[] => {
    const results: BirdData[] = [];
    
    try {
      const rows = parseCSV(csvText);
      if (rows.length === 0) {
        return results;
      }
      
      const headers = rows[0].map(h => h.toLowerCase().trim());
      
      // Find column indices
      const speciesIdx = headers.findIndex(h => 
        h.includes('species') || h.includes('common') || h.includes('name')
      );
      const scientificIdx = headers.findIndex(h => 
        h.includes('scientific') || h.includes('scientific_name')
      );
      const monthIdx = headers.findIndex(h => h.includes('month'));
      const weekIdx = headers.findIndex(h => h.includes('week'));
      const probIdx = headers.findIndex(h => 
        h.includes('probability') || h.includes('prob') || 
        h.includes('frequency') || h.includes('freq') ||
        h.includes('value') || h.includes('count')
      );
      
      // If no probability column found, try numeric columns
      let numericCols: number[] = [];
      if (probIdx === -1) {
        numericCols = headers
          .map((h, idx) => ({ h, idx }))
          .filter(({ h }) => {
            // Check if header looks like month_week format or is numeric
            const isMonthWeek = /^[a-z]{3}[_\s-]?w\d+$/i.test(h);
            const isNumeric = /\d/.test(h);
            return isMonthWeek || isNumeric;
          })
          .map(({ idx }) => idx);
      }
      
      // Parse data rows
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (row.length < 2) continue;
        
        const commonName = speciesIdx >= 0 && row[speciesIdx] ? row[speciesIdx].trim() : row[0]?.trim() || 'Unknown';
        const scientificName = scientificIdx >= 0 && row[scientificIdx] ? row[scientificIdx].trim() : '';
        
        // Handle different CSV formats
        if (monthIdx >= 0 && weekIdx >= 0 && probIdx >= 0) {
          // Format 1: Long format with month, week, probability columns
          const month = normalizeMonthName(row[monthIdx]);
          const week = normalizeWeek(row[weekIdx]);
          const probability = parseFloat(row[probIdx]) || 0;
          const season = getSeasonFromMonthWeek(month, week);
          
          if (probability >= 0.001) {
            results.push({
              commonName,
              scientificName,
              state: stateName,
              month,
              week,
              season,
              probability
            });
          }
        } else if (numericCols.length > 0) {
          // Format 2: Wide format with month_week columns
          for (const colIdx of numericCols) {
            const colName = headers[colIdx];
            const probability = parseFloat(row[colIdx]) || 0;
            
            if (probability >= 0.001) {
              // Parse month and week from column name
              const monthMatch = colName.match(/^([a-z]{3})/i);
              const weekMatch = colName.match(/\d+/);
              
              const month = monthMatch ? normalizeMonthName(monthMatch[1]) : 'Unknown';
              const week = weekMatch ? `Week ${weekMatch[0]}` : 'Unknown';
              const season = getSeasonFromMonthWeek(month, week);
              
              results.push({
                commonName,
                scientificName,
                state: stateName,
                month,
                week,
                season,
                probability
              });
            }
          }
        } else {
          // Format 3: Best effort - use first numeric column after species
          for (let j = 1; j < row.length; j++) {
            const value = parseFloat(row[j]);
            if (!isNaN(value) && value >= 0.001) {
              results.push({
                commonName,
                scientificName,
                state: stateName,
                month: 'Unknown',
                week: 'Unknown',
                season: 'Unknown',
                probability: value
              });
              break;
            }
          }
        }
      }
    } catch (err) {
      console.error('Error parsing CSV:', err);
      throw new Error('Failed to parse CSV file');
    }
    
    return results;
  };

  const loadSampleData = (stateName: string) => {
    // Generate sample data for demonstration
    const sampleBirds = [
      'Indian Peafowl', 'House Crow', 'Common Myna', 'Rock Pigeon', 'Rose-ringed Parakeet',
      'Red-vented Bulbul', 'White-throated Kingfisher', 'Black Kite', 'Brahminy Kite',
      'Spotted Dove', 'Jungle Babbler', 'Indian Robin', 'Purple Sunbird', 'Oriental Magpie Robin'
    ];
    
    const sampleData: BirdData[] = sampleBirds.map((bird, index) => {
      const seasons = ['Summer', 'Monsoon', 'Post Monsoon', 'Winter'];
      const probability = Math.random() * 0.5 + 0.1; // Random probability between 0.1 and 0.6
      
      return {
        commonName: bird,
        scientificName: `Sampleus birdus ${index + 1}`,
        state: stateName,
        month: 'Sample',
        week: 'Week 1',
        season: seasons[Math.floor(Math.random() * seasons.length)],
        probability
      };
    });
    
    setBirdData(sampleData);
    setStatusMessage(`Loaded sample data for ${stateName} (${sampleData.length} birds)`);
  };

  // =============== FILTER FUNCTIONS ===============
  const applyFilters = useCallback(() => {
    if (!birdData.length) {
      setFilteredData([]);
      setDisplayData([]);
      return;
    }
    
    let filtered = [...birdData];
    
    // Filter by season
    if (selectedSeason !== 'All Seasons') {
      filtered = filtered.filter(bird => bird.season === selectedSeason);
    }
    
    // Group by bird and calculate average probability
    const birdMap = new Map<string, { bird: BirdData; count: number; totalProb: number }>();
    
    filtered.forEach(bird => {
      const key = `${bird.commonName}|${bird.scientificName}|${bird.state}`;
      if (!birdMap.has(key)) {
        birdMap.set(key, {
          bird: { ...bird },
          count: 1,
          totalProb: bird.probability
        });
      } else {
        const entry = birdMap.get(key)!;
        entry.count += 1;
        entry.totalProb += bird.probability;
      }
    });
    
    // Calculate averages
    let finalData = Array.from(birdMap.values()).map(({ bird, count, totalProb }) => ({
      ...bird,
      probability: totalProb / count
    }));
    
    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      finalData = finalData.filter(bird => 
        bird.commonName.toLowerCase().includes(query) ||
        bird.scientificName.toLowerCase().includes(query) ||
        bird.state.toLowerCase().includes(query)
      );
    }
    
    // Sort data
    finalData.sort((a, b) => {
      return sortDesc ? b.probability - a.probability : a.probability - b.probability;
    });
    
    // Apply row limit
    if (rowsLimit !== 'All') {
      const limit = parseInt(rowsLimit, 10);
      if (!isNaN(limit) && limit > 0) {
        finalData = finalData.slice(0, limit);
      }
    }
    
    setFilteredData(finalData);
    
    // Create display data with formatted probabilities
    const display = finalData.map(bird => ({
      ...bird,
      probabilityDisplay: formatNumber(bird.probability)
    }));
    
    setDisplayData(display as any);
    setGraphPage(0); // Reset to first page
  }, [birdData, selectedSeason, searchQuery, rowsLimit, sortDesc]);

  // =============== SEASONAL ANALYSIS ===============
  const calculateSeasonalAnalysis = () => {
    if (selectedSeason === 'All Seasons' || !birdData.length) {
      setSeasonalAnalysis({ birdsCame: [], birdsLeft: [] });
      return;
    }
    
    const currentIdx = SEASON_ORDER.indexOf(selectedSeason);
    const previousSeason = currentIdx >= 0 ? SEASON_ORDER[(currentIdx - 1 + SEASON_ORDER.length) % SEASON_ORDER.length] : 'Winter';
    
    // Get birds with significant presence in each season
    const currentSeasonBirds = new Set(
      birdData
        .filter(bird => bird.season === selectedSeason && bird.probability > 0.001)
        .map(bird => bird.commonName)
    );
    
    const previousSeasonBirds = new Set(
      birdData
        .filter(bird => bird.season === previousSeason && bird.probability > 0.001)
        .map(bird => bird.commonName)
    );
    
    const birdsCame = Array.from(currentSeasonBirds)
      .filter(bird => !previousSeasonBirds.has(bird))
      .sort();
    
    const birdsLeft = Array.from(previousSeasonBirds)
      .filter(bird => !currentSeasonBirds.has(bird))
      .sort();
    
    setSeasonalAnalysis({ birdsCame, birdsLeft });
  };

  // =============== GRAPH FUNCTIONS ===============
  const renderGraph = () => {
    if (!chartRef.current || !filteredData.length) {
      // Clear graph if no data
      if (chartInstance.current) {
        chartInstance.current.destroy();
        chartInstance.current = null;
      }
      return;
    }
    
    const ctx = chartRef.current.getContext('2d');
    if (!ctx) return;
    
    // Destroy previous chart instance
    if (chartInstance.current) {
      chartInstance.current.destroy();
    }
    
    // Get data for current page
    const startIdx = graphPage * recordsPerPage;
    const endIdx = startIdx + recordsPerPage;
    const pageData = filteredData.slice(startIdx, endIdx);
    
    if (pageData.length === 0) {
      return;
    }
    
    const labels = pageData.map(bird => bird.commonName);
    const probabilities = pageData.map(bird => bird.probability);
    
    // Import Chart.js dynamically to avoid SSR issues
    import('chart.js/auto').then(({ default: Chart }) => {
      // Create gradient
      const gradient = ctx.createLinearGradient(0, 0, 0, 400);
      gradient.addColorStop(0, 'rgba(56, 142, 60, 0.8)');
      gradient.addColorStop(1, 'rgba(56, 142, 60, 0.2)');
      
      chartInstance.current = new Chart(ctx, {
        type: 'line',
        data: {
          labels,
          datasets: [{
            label: 'Probability',
            data: probabilities,
            borderColor: '#388E3C',
            backgroundColor: gradient,
            borderWidth: 2.5,
            pointBackgroundColor: '#2d5f1a',
            pointBorderColor: 'white',
            pointBorderWidth: 1.5,
            pointRadius: 7,
            fill: true,
            tension: 0.3
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: false
            },
            tooltip: {
              mode: 'index',
              intersect: false,
              callbacks: {
                label: (context: any) => `Probability: ${context.parsed.y.toFixed(4)}`
              }
            }
          },
          scales: {
            x: {
              title: {
                display: true,
                text: 'Bird Species',
                font: {
                  size: 11,
                  weight: 'bold' as const
                }
              },
              ticks: {
                font: {
                  size: 9
                }
              }
            },
            y: {
              beginAtZero: true,
              title: {
                display: true,
                text: 'Probability',
                font: {
                  size: 11,
                  weight: 'bold' as const
                }
              },
              ticks: {
                font: {
                  size: 9
                }
              },
              grid: {
                color: 'rgba(0, 0, 0, 0.1)'
              }
            }
          },
          interaction: {
            intersect: false,
            mode: 'nearest' as const
          }
        }
      });
    }).catch(console.error);
  };

  // =============== EVENT HANDLERS ===============
  const handlePrevPage = () => {
    if (graphPage > 0) {
      setGraphPage(graphPage - 1);
    }
  };

  const handleNextPage = () => {
    const maxPages = Math.ceil(filteredData.length / recordsPerPage) - 1;
    if (graphPage < maxPages) {
      setGraphPage(graphPage + 1);
    }
  };

  const handleExport = () => {
    if (!filteredData.length) {
      alert('No data to export');
      return;
    }
    
    const csvContent = [
      ['Common Name', 'Scientific Name', 'State', 'Season', 'Probability'],
      ...filteredData.map(bird => [
        `"${bird.commonName.replace(/"/g, '""')}"`,
        `"${bird.scientificName.replace(/"/g, '""')}"`,
        `"${bird.state.replace(/"/g, '""')}"`,
        `"${bird.season.replace(/"/g, '""')}"`,
        bird.probability.toFixed(6)
      ])
    ].map(row => row.join(',')).join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bird_observation_${selectedState}_${selectedSeason}.csv`.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleToggleSort = () => {
    setSortDesc(!sortDesc);
  };

  const handleRefreshStates = () => {
    discoverStateFiles();
  };

  // =============== RENDER ===============
  const startIdx = graphPage * recordsPerPage + 1;
  const endIdx = Math.min((graphPage + 1) * recordsPerPage, filteredData.length);
  const maxPages = Math.ceil(filteredData.length / recordsPerPage);

  // Available seasons from data
  const availableSeasons = ['All Seasons', ...Array.from(new Set(birdData.map(bird => bird.season))).sort()];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 p-4 md:p-6">
      {/* Background Logos */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        {/* <img 
          src={LOGO_LEFT_PATH} 
          alt="Left Logo" 
          className="absolute left-4 md:left-65 top-13 w-40 md:w-56 opacity-20"
        />
        <img 
          src={LOGO_RIGHT_PATH} 
          alt="Right Logo" 
          className="absolute right-4 md:right-8  w-20 md:w-34 opacity-20"
        /> */}
      </div>

      <div className="relative z-10 max-w-7xl mx-auto">
        {/* Header */}
        <header className="text-center mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-black-400 mb-2">
            {APP_TITLE} - Seasonal Analysis
          </h1>
          <div className="w-24 md:w-32 h-1 bg-blue-600 mx-auto rounded-full"></div>
        </header>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
            <AlertCircle className="text-red-600 mt-0.5 flex-shrink-0" size={20} />
            <div className="flex-1">
              <p className="text-red-700 text-sm">{error}</p>
              <button
                onClick={handleRefreshStates}
                className="mt-2 text-sm text-red-600 hover:text-red-800 font-medium"
              >
                Retry loading files
              </button>
            </div>
          </div>
        )}

        {/* Filter Card */}
        <div className="bg-[#eef5ff] rounded-2xl border border-blue-100 px-6 py-4 mb-6">
  <div className="flex items-end gap-6 w-full">

    {/* STATE */}
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2 text-gray-700 text-sm font-medium">
        <MapPin size={16} className="text-blue-600 " />
        Select State
      </div>
      <div className="relative w-[220px]">
  <select
    value={selectedState}
    onChange={(e) => setSelectedState(e.target.value)}
    disabled={loading}
    className="h-[46px] w-full bg-white border border-gray-300 rounded-lg px-4 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 appearance-none pr-8" // Reduced padding-right
  >
    <option value="">Select a state</option>
    {stateFiles.map(file => (
      <option key={file.name} value={file.name}>
        {file.name}
      </option>
    ))}
  </select>
  {/* Custom arrow */}
  <div className="pointer-events-none absolute inset-y-0 right-2 flex items-center pr-1">
    <ChevronDown className="h-5 w-5 text-gray-400" />
  </div>
</div>
    </div>

    {/* SEASON */}
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2 text-gray-700 text-sm font-medium">
        <Calendar size={16} className="text-blue-600" />
        Select Season
      </div>
      <div className="relative w-[220px]">
  <select
    value={selectedSeason}
    onChange={(e) => setSelectedSeason(e.target.value)}
    disabled={loading}
    className="h-[46px] w-full bg-white border border-gray-300 rounded-lg px-4 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 appearance-none pr-8"
  >
    <option value="">All Seasons</option>
    {availableSeasons.map(season => (
      <option key={season} value={season}>
        {season}
      </option>
    ))}
  </select>
  {/* Custom arrow */}
  <div className="pointer-events-none absolute inset-y-0 right-2 flex items-center pr-1">
    <ChevronDown className="h-5 w-5 text-gray-400" />
  </div>
</div>
    </div>

    {/* RECORDS */}
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2 text-gray-700 text-sm font-medium">
        <FileText size={16} className="text-blue-600" />
        Select Records
      </div>
      <div className="relative w-[180px]">
  <select
    value={rowsLimit}
    onChange={(e) => setRowsLimit(e.target.value)}
    disabled={loading}
    className="h-[46px] w-full bg-white border border-gray-300 rounded-lg px-4 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 appearance-none pr-8"
  >
    <option value="All">All Records</option>
    <option value="10">10 Records</option>
    <option value="25">25 Records</option>
    <option value="50">50 Records</option>
    <option value="100">100 Records</option>
  </select>
  {/* Custom arrow */}
  <div className="pointer-events-none absolute inset-y-0 right-2 flex items-center pr-1">
    <ChevronDown className="h-5 w-5 text-gray-400" />
  </div>
</div>
    </div>

    {/* SEARCH */}
    <div className="flex flex-col gap-1 flex-1">
      <div className="invisible text-sm">Search</div>
      <div className="relative w-full max-w-[320px]">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search Birds"
          disabled={loading}
          className="h-[46px] w-full bg-white border border-gray-300 rounded-lg pl-4 pr-12 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        <button
          type="button"
          className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 bg-blue-600 rounded-md flex items-center justify-center"
        >
          <Search size={16} className="text-white" />
        </button>
      </div>
    </div>

    {/* FILTER BUTTON (LOGIC KEPT, UI HIDDEN) */}
    <button
      onClick={applyFilters}
      disabled={!isFilterReady || loading}
      className="hidden"
    />
  </div>
</div>


        {/* Loading Indicator */}
        {loading && loadingState && (
          <div className="flex flex-col items-center justify-center gap-3 mb-6 bg-white rounded-xl p-4 shadow">
            <Loader2 className="animate-spin text-blue-600" size={24} />
            <span className="text-gray-700 font-medium text-center">
              Loading {loadingState}...
            </span>
            {loadingProgress && (
              <div className="w-full max-w-xs">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>Progress</span>
                  <span>{loadingProgress.current}/{loadingProgress.total}</span>
                </div>
                <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-600 rounded-full transition-all duration-300"
                    style={{ width: `${(loadingProgress.current / loadingProgress.total) * 100}%` }}
                  ></div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Data Table Card */}
        <div className="bg-white rounded-xl shadow-lg mb-6 overflow-hidden border border-gray-200">
          <div className="bg-blue-500 px-4 md:px-6 py-3 md:py-4">
            <h2 className="text-base md:text-lg font-bold text-white">
              Processed Data of Bird Species (Seasonal Analysis)
            </h2>
          </div>
          
          <div className="overflow-x-auto overflow-y-auto max-h-[450px]">
  <table className="w-full min-w-[800px]">
    <thead className="bg-blue-50 sticky top-0 z-10">
      <tr>
        <th className="px-4 md:px-6 py-3 md:py-4 text-left font-bold text-gray-700">
          Common Name
        </th>
        <th className="px-4 md:px-6 py-3 md:py-4 text-left font-bold text-gray-700">
          Scientific Name
        </th>
        <th className="px-4 md:px-6 py-3 md:py-4 text-left font-bold text-gray-700">
          State
        </th>
        <th className="px-4 md:px-6 py-3 md:py-4 text-left font-bold text-gray-700">
          Season
        </th>
        <th
          className="px-4 md:px-6 py-3 md:py-4 text-left font-bold text-gray-700 cursor-pointer hover:bg-blue-100"
          onClick={handleToggleSort}
        >
          Probability {sortDesc ? '↓' : '↑'}
        </th>
      </tr>
    </thead>

    <tbody className="divide-y divide-gray-100">
      {displayData.length > 0 ? (
        displayData.map((bird, index) => (
          <tr
            key={`${bird.commonName}-${bird.scientificName}-${index}`}
            className="hover:bg-blue-50 transition-colors"
          >
            <td className="px-4 md:px-6 py-3 md:py-4 font-medium text-gray-900">
              {bird.commonName}
            </td>
            <td className="px-4 md:px-6 py-3 md:py-4 text-gray-700">
              {bird.scientificName}
            </td>
            <td className="px-4 md:px-6 py-3 md:py-4 text-center text-gray-700">
              {bird.state}
            </td>
            <td className="px-4 md:px-6 py-3 md:py-4 text-center text-gray-700">
              {bird.season}
            </td>
            <td className="px-4 md:px-6 py-3 md:py-4 text-right font-mono text-gray-700">
              {(bird as any).probabilityDisplay}
            </td>
          </tr>
        ))
      ) : (
        <tr>
          <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
            {loading
              ? 'Loading data...'
              : 'No data available. Select a state and season.'}
          </td>
        </tr>
      )}
    </tbody>
  </table>
</div>

        </div>

        {/* Graph Card */}
        <div className="bg-white rounded-xl shadow-lg mb-6 overflow-hidden border border-gray-200">
          <div className="bg-blue-500 px-4 md:px-6 py-3 md:py-4 flex flex-col md:flex-row justify-between items-center gap-3">
            <h2 className="text-base md:text-lg font-bold text-white flex items-center gap-2">
              <BarChart3 size={18} />
              Seasonal Probability Trend ({recordsPerPage} records per page)
            </h2>
            
            {/* Pagination Controls */}
            <div className="flex items-center gap-3">
              <button
                onClick={handlePrevPage}
                disabled={graphPage === 0 || loading || filteredData.length === 0}
                className="flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-full bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                title="Previous page"
              >
                <ChevronLeft size={16} />
              </button>
              
              <span className="text-white font-medium text-sm md:text-base">
                Records {startIdx}-{endIdx} of {filteredData.length}
              </span>
              
              <button
                onClick={handleNextPage}
                disabled={graphPage >= maxPages - 1 || loading || filteredData.length === 0}
                className="flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-full bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                title="Next page"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
          
          <div className="p-4 md:p-6">
            <div className="h-64 md:h-80 relative">
              {filteredData.length === 0 ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center text-gray-500">
                    <BarChart3 size={48} className="mx-auto mb-3 text-gray-300" />
                    <p className="text-sm md:text-base">No data to display. Apply filters to see the graph.</p>
                  </div>
                </div>
              ) : (
                <canvas ref={chartRef} />
              )}
            </div>
          </div>
        </div>

        {/* Seasonal Analysis Table (Conditional) */}
        {showAnalysis && selectedSeason !== 'All Seasons' && (
          <div className="bg-white rounded-xl shadow-lg mb-6 overflow-hidden border border-gray-200">
            <div className="bg-red-600 px-4 md:px-6 py-3 md:py-4">
              <h2 className="text-base md:text-lg font-bold text-white">
                Seasonal Bird Migration Analysis
              </h2>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px]">
                <thead className="bg-red-50">
                  <tr>
                    <th className="px-4 md:px-6 py-3 md:py-4 text-left font-bold text-gray-700 text-sm md:text-base">Birds that came this season</th>
                    <th className="px-4 md:px-6 py-3 md:py-4 text-left font-bold text-gray-700 text-sm md:text-base">Birds that left this season</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {/* Header Row */}
                  <tr className="bg-gray-50">
                    <td colSpan={2} className="px-4 md:px-6 py-2 md:py-3 text-center text-xs md:text-sm font-medium text-gray-700">
                      Comparing seasons (Significant presence &gt; 0.001)
                    </td>
                  </tr>
                  
                  {/* Data Rows */}
                  {seasonalAnalysis.birdsCame.length === 0 && seasonalAnalysis.birdsLeft.length === 0 ? (
                    <tr>
                      <td colSpan={2} className="px-4 md:px-6 py-6 md:py-8 text-center text-gray-500 text-sm md:text-base">
                        No significant bird migration changes detected between seasons.
                      </td>
                    </tr>
                  ) : (
                    Array.from({ 
                      length: Math.max(seasonalAnalysis.birdsCame.length, seasonalAnalysis.birdsLeft.length) 
                    }).map((_, index) => (
                      <tr key={index} className="hover:bg-gray-50">
                        <td className="px-4 md:px-6 py-3 md:py-4 text-gray-700 text-sm md:text-base">
                          {seasonalAnalysis.birdsCame[index] || ''}
                        </td>
                        <td className="px-4 md:px-6 py-3 md:py-4 text-gray-700 text-sm md:text-base">
                          {seasonalAnalysis.birdsLeft[index] || ''}
                        </td>
                      </tr>
                    ))
                  )}
                  
                  {/* Summary Row */}
                  {(seasonalAnalysis.birdsCame.length > 0 || seasonalAnalysis.birdsLeft.length > 0) && (
                    <tr className="bg-gray-50 font-medium">
                      <td className="px-4 md:px-6 py-3 md:py-4 text-blue-700 text-sm md:text-base">
                        {seasonalAnalysis.birdsCame.length > 0 ? 
                          `--- ${seasonalAnalysis.birdsCame.length} new birds ---` : ''}
                      </td>
                      <td className="px-4 md:px-6 py-3 md:py-4 text-red-700 text-sm md:text-base">
                        {seasonalAnalysis.birdsLeft.length > 0 ? 
                          `--- ${seasonalAnalysis.birdsLeft.length} birds left ---` : ''}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Footer Status and Export */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 px-4 py-3 bg-white rounded-xl shadow border border-gray-200">
          <div className="flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full ${loading ? 'bg-yellow-500 animate-pulse' : 'bg-blue-500'}`}></div>
            <div>
              <span className="text-gray-700 font-medium text-sm md:text-base">Status:</span>
              <span className="text-blue-600 font-medium ml-2 text-sm md:text-base">{statusMessage}</span>
            </div>
          </div>
          
          <button
            onClick={handleExport}
            disabled={!filteredData.length || loading}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 md:px-5 md:py-2.5 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm md:text-base"
          >
            <Download size={16} />
            Export CSV ({filteredData.length} records)
          </button>
        </div>

        {/* Stats Summary */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          <div className="bg-white p-3 md:p-4 rounded-xl shadow border border-gray-200">
            <div className="text-xs md:text-sm text-gray-500">Total Birds</div>
            <div className="text-xl md:text-2xl font-bold text-blue-600">{filteredData.length}</div>
          </div>
          <div className="bg-white p-3 md:p-4 rounded-xl shadow border border-gray-200">
            <div className="text-xs md:text-sm text-gray-500">Current State</div>
            <div className="text-xl md:text-2xl font-bold text-blue-600">{selectedState || 'None'}</div>
          </div>
          <div className="bg-white p-3 md:p-4 rounded-xl shadow border border-gray-200">
            <div className="text-xs md:text-sm text-gray-500">Current Season</div>
            <div className="text-xl md:text-2xl font-bold text-orange-600">{selectedSeason}</div>
          </div>
          <div className="bg-white p-3 md:p-4 rounded-xl shadow border border-gray-200">
            <div className="text-xs md:text-sm text-gray-500">Avg Probability</div>
            <div className="text-xl md:text-2xl font-bold text-purple-600">
              {filteredData.length > 0 
                ? (filteredData.reduce((sum, bird) => sum + bird.probability, 0) / filteredData.length).toFixed(4)
                : '0.0000'
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BirdView;