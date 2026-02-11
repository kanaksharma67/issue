// Import all species images dynamically using Vite's glob import with eager loading
const speciesImagesModules = import.meta.glob('../../assets/species/*.{png,jpg}', { query: '?url', eager: true })

// Build a map of normalized filenames to actual URLs
const speciesImagesMap: Record<string, string> = {}
const speciesImagesByPath: Record<string, string> = {} // Store original paths for debugging

for (const path in speciesImagesModules) {
  const url = speciesImagesModules[path]
  if (typeof url === 'string') {
    const filename = path.split('/').pop() || ''
    const lowerFilename = filename.toLowerCase()
    
    // Store original path mapping
    speciesImagesByPath[path] = url
    
    // Normalize filename: remove -removebg-preview, replace _ with -, remove extension
    const normalizedKey = lowerFilename
      .replace(/-removebg-preview/g, '')
      .replace(/_/g, '-')
      .replace(/\.(png|jpg)$/i, '')
    
    // Store normalized key -> URL mapping
    if (!speciesImagesMap[normalizedKey]) {
      speciesImagesMap[normalizedKey] = url
    }
    
    // Also store with full filename for exact matches
    speciesImagesMap[lowerFilename] = url
    
    // Store variations for better matching
    const withoutExt = lowerFilename.replace(/\.(png|jpg)$/i, '')
    speciesImagesMap[withoutExt] = url
    
    const withoutRemovebg = withoutExt.replace('-removebg-preview', '')
    if (withoutRemovebg !== withoutExt) {
      speciesImagesMap[withoutRemovebg] = url
    }
  }
}

console.log('[species] Loaded', Object.keys(speciesImagesMap).length, 'species images')

// Cache for resolved species image paths
const speciesImagesCache: Record<string, string> = {}

// Helper function to get common prefix of two strings
function getCommonPrefix(str1: string, str2: string): string {
  let i = 0
  while (i < str1.length && i < str2.length && str1[i] === str2[i]) {
    i++
  }
  return str1.substring(0, i)
}

// Helper function to convert species name to filename
// e.g., "Black Kite" -> "black-kite.png"
export function speciesNameToFilename(species: string): string {
  return species
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w-]/g, "")
    .concat(".png")
}

// Get the image path for a species from assets (synchronous version for immediate use)
export function getSpeciesImagePath(species: string): string {
  // Check cache first
  if (speciesImagesCache[species]) {
    return speciesImagesCache[species]
  }
  
  // Convert species name to normalized key for lookup
  const normalizedKey = species
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w-]/g, "")
  
  // Try exact match first
  if (speciesImagesMap[normalizedKey]) {
    speciesImagesCache[species] = speciesImagesMap[normalizedKey]
    return speciesImagesCache[species]
  }
  
  // Try with .png extension
  const withExtension = `${normalizedKey}.png`
  if (speciesImagesMap[withExtension]) {
    speciesImagesCache[species] = speciesImagesMap[withExtension]
    return speciesImagesCache[species]
  }
  
  // Try partial matches (handle -removebg-preview variations)
  for (const [key, url] of Object.entries(speciesImagesMap)) {
    // Normalize the key for comparison
    let keyNormalized = key.toLowerCase()
      .replace(/\.(png|jpg)$/i, '')
      .replace('-removebg-preview', '')
      .replace(/_/g, '-')
    
    // Exact match after normalization
    if (keyNormalized === normalizedKey) {
      speciesImagesCache[species] = url
      return url
    }
    
    // Check if normalized key contains the species name or vice versa
    if (keyNormalized.includes(normalizedKey) || normalizedKey.includes(keyNormalized)) {
      speciesImagesCache[species] = url
      return url
    }
  }
  
  // Try fuzzy matching - find closest match (handle spelling variations)
  let bestMatch: string | null = null
  let bestScore = 0
  
  for (const [key, url] of Object.entries(speciesImagesMap)) {
    // Normalize key for comparison
    const keyNormalized = key.toLowerCase()
      .replace(/\.(png|jpg)$/i, '')
      .replace('-removebg-preview', '')
      .replace(/_/g, '-')
    
    // Calculate similarity score
    let score = 0
    
    // Exact match
    if (keyNormalized === normalizedKey) {
      score = 100
    }
    // One contains the other
    else if (keyNormalized.includes(normalizedKey)) {
      score = (normalizedKey.length / keyNormalized.length) * 85
    } else if (normalizedKey.includes(keyNormalized)) {
      score = (keyNormalized.length / normalizedKey.length) * 85
    }
    // Common prefix matching
    else {
      const commonPrefix = getCommonPrefix(keyNormalized, normalizedKey)
      if (commonPrefix.length >= 5) {
        score = (commonPrefix.length / Math.max(keyNormalized.length, normalizedKey.length)) * 70
      }
    }
    
    // Special handling for known variations
    if ((normalizedKey === 'alexandrine-parakeet' && keyNormalized.includes('alexanda')) ||
        (normalizedKey.includes('parakeet') && keyNormalized.includes('parakeet'))) {
      score = Math.max(score, 85)
    }
    
    if (score > bestScore && score > 40) {
      bestScore = score
      bestMatch = url
    }
  }
  
  if (bestMatch && bestScore > 40) {
    speciesImagesCache[species] = bestMatch
    console.log(`[species] Matched "${species}" to image (score: ${bestScore.toFixed(1)})`)
    return bestMatch
  }
  
  // Fallback: try public folder path (for backwards compatibility)
  const fallbackPath = `/species/${normalizedKey}.png`
  console.warn(`[species] No image found for species: "${species}" (normalized: "${normalizedKey}"). Available keys:`, Object.keys(speciesImagesMap).slice(0, 10).join(', '))
  speciesImagesCache[species] = fallbackPath
  return fallbackPath
}

// Check if a species image exists and return metadata
export function getSpeciesImageMeta(species: string): { src: string; w: number; h: number } {
  return {
    src: getSpeciesImagePath(species),
    w: 36,
    h: 36,
  }
}

// Helper to get featured species image (lazy initialization to avoid circular dependency)
function getFeaturedSpeciesImage(species: string): { src: string; w: number; h: number } {
  return { src: getSpeciesImagePath(species), w: 36, h: 36 }
}

// Featured species list (for backward compatibility)
const FEATURED_SPECIES_LIST = [
  "Black Kite", "Rose-ringed Parakeet", "Common Myna", "Rock Pigeon", "Alexandrine Parakeet",
  "Ashy Prinia", "Ashy-crowned Sparrow Lark", "Asian Koel", "Asian Palm Swift", "Bank Myna",
  "Barn Owl", "Barn Swallow", "Black Drongo", "Black Ibis", "Black-eared Kite",
  "Black-shouldered Kite", "Blue-tailed Bee-eater", "Brahminy Kite", "Brown-headed Barbet", "Cattle Egret",
  "Comb Duck", "Common Crane", "Common Hawk Hoopoe", "Common Hoopoe", "Common Kestrel",
  "Common Kingfisher", "Common Stone Chat", "Egyptian Vulture", "Eurasian Collared Dove", "Eurasian Eagle Owl",
  "Eurasian Marsh Harrier", "Eurasian Spoonbill", "FRUIT BAT", "Great Coucal", "Great White Pelican",
  "Green Bee-eater", "Grey Francolin", "House Crow", "House Sparrow", "House Swift",
  "Indian Bushlark", "Indian Bustard", "Indian Grey Hornbill", "Indian Peafowl", "Indian Robin",
  "Indian Roller", "INSECTIVOROUS BAT", "Jungle Babbler", "Large-billed Crow", "Laughing Dove",
  "Little Egret", "Montagu?s Harrier", "NIL BIRDS", "Oriental Honey Buzzard", "Oriental Magpie Robin",
  "Oriental Skylark", "Paddyfield Pipit", "Plain Prinia", "Red-billed Chough", "Red-vented Bulbul",
  "Red-wattled Lapwing", "River Lapwing", "Rufous Treepie", "Rufous-tailed Lark", "Shikra",
  "Short-eared Owl", "Singing Bushlark", "Spot-billed Duck", "Spotted Dove", "Spotted Owlet",
  "White-browed Fantail", "White-throated Fantail", "White-throated Kingfisher", "Wire-tailed Swallow",
  "Yellow-footed Green Pigeon", "Yellow-wattled Lapwing", "Zitting Cisticola",
]

// Get all featured species (lazy computed to avoid circular dependency)
export const FEATURED_SPECIES_IMAGES: Record<string, { src: string; w: number; h: number }> = new Proxy({} as Record<string, { src: string; w: number; h: number }>, {
  get(_target, prop: string) {
    if (FEATURED_SPECIES_LIST.includes(prop)) {
      return getFeaturedSpeciesImage(prop)
    }
    return undefined
  },
  has(_target, prop: string) {
    return FEATURED_SPECIES_LIST.includes(prop)
  }
})

// Main function to get species icon metadata
// First tries to use featured species, then falls back to dynamic path generation
export function getSpeciesIcon(species: string): { src: string; w: number; h: number } {
  // Check if it's a featured species with explicit path
  if (FEATURED_SPECIES_IMAGES[species]) {
    return FEATURED_SPECIES_IMAGES[species]
  }

  // Otherwise, generate the path dynamically from the species name
  return getSpeciesImageMeta(species)
}
