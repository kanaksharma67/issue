import { useEffect, useState } from 'react';

export const stationTileFolder: Record<string, string> = {
  AGRA: 'AgraMap',
  AMBALA: 'AmbalaMap',
  CARNIC: 'CarNicMap',
  CHABUA: 'ChabuaMap',
  GORAKHPUR: 'GorakhpurMap',
  GWALIOR: 'GwaliorMap',
  HINDAN: 'HindonMap',
  HINDON: 'HindonMap',
  JAMMU: 'JammuMap',
  JAMNAGAR: 'JamnagarMap',
  JODHPUR: 'JodhpurMap',
  KALAIKUNDA: 'kalaikundaMap',
  PATHANKOT: 'PathankotMap',
  PUNE: 'PuneMap',
  SIRSA: 'SirsaMap',
  SRINAGAR: 'SrinagarMap',
  SULUR: 'SulurMap',
  TEZPUR: 'TezpurMap',
  YELAHANKA: 'YelahankaMap',
};

export const stationMinZoom: Record<string, number> = {
  PATHANKOT: 14,
};

/**
 * Hook that decides whether to show custom tiles and returns the folder name.
 */
export function useOfflineTiles(stationCode: string | null, zoom: number) {
  const [folder, setFolder] = useState<string | null>(null);
  const [useOffline, setUseOffline] = useState(false);
  const [minZoom, setMinZoom] = useState(12);

  useEffect(() => {
    console.log('[useOfflineTiles] stationCode:', stationCode, 'zoom:', zoom);

    if (!stationCode) {
      console.log('[useOfflineTiles] ❌ No station code, using satellite');
      setUseOffline(false);
      setFolder(null);
      return;
    }

    const code = stationCode.toUpperCase().trim();
    const folderName = stationTileFolder[code];
    console.log('[useOfflineTiles] code:', code, 'folderName:', folderName);

    if (!folderName) {
      console.log('[useOfflineTiles] ❌ No folder mapping for', code);
      setUseOffline(false);
      setFolder(null);
      return;
    }

    let requiredZoom = 12;
    if (code === 'AGRA') requiredZoom = 10;
    else if (stationMinZoom[code]) requiredZoom = stationMinZoom[code];

    const shouldUse = zoom >= requiredZoom;
    console.log('[useOfflineTiles] requiredZoom:', requiredZoom, 'shouldUse:', shouldUse);

    setMinZoom(requiredZoom);
    setFolder(folderName);
    setUseOffline(shouldUse);
  }, [stationCode, zoom]);

  return { folder, useOffline, minZoom };
}

/**
 * Debug overlay – shows current folder and tile status.
 */
export function TileDebugOverlay({
  stationCode,
  zoom,
  folder,
  useOffline,
}: {
  stationCode: string | null;
  zoom: number;
  folder: string | null;
  useOffline: boolean;
}) {
  const exampleUrl = folder
    ? `http://localhost:8080/tiles/${folder}/13/5870/${(1 << 13) - 1 - 3453}.png`
    : null;

  return (
    <div className="pointer-events-auto absolute top-20 left-2 z-[2000] bg-black/85 text-white p-3 text-xs rounded shadow-lg border border-cyan-400 max-w-md">
      <h4 className="text-cyan-300 font-bold mb-1">🧭 Tile Debug</h4>
      <div className="space-y-1">
        <div><span className="text-gray-400">Station:</span> {stationCode || 'none'}</div>
        <div><span className="text-gray-400">Folder:</span> {folder || '❌ no mapping'}</div>
        <div><span className="text-gray-400">Zoom:</span> {zoom}</div>
        <div><span className="text-gray-400">Using offline:</span> {useOffline ? '✅ YES' : '❌ NO'}</div>
        {exampleUrl && (
          <>
            <div className="text-gray-400">Example URL (13/5870/3453):</div>
            <div className="break-all bg-gray-900 p-1 rounded text-cyan-300">{exampleUrl}</div>
          </>
        )}
      </div>
    </div>
  );
}