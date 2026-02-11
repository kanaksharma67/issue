import { createTileLayerComponent } from '@react-leaflet/core';
import L from 'leaflet';

export interface TMSTileLayerProps {
  folder: string;
  minZoom?: number;
  maxZoom?: number;
  attribution?: string;
  pane?: string;
  eventHandlers?: any; // ← added for tileerror
}

const TMSTileLayer = createTileLayerComponent<
  L.TileLayer,
  TMSTileLayerProps
>(
  function createTMSTileLayer({ folder, eventHandlers, ...options }, context) {
    console.log('[TMSTileLayer] Creating instance for folder:', folder);

    const instance = new L.TileLayer('', {
      ...options,
      tileSize: 256,
      getTileUrl(coords: { x: number; y: number; z: number }) {
        const tmsY = (1 << coords.z) - 1 - coords.y;
        const url = `http://localhost:8080/tiles/${folder}/${coords.z}/${coords.x}/${tmsY}.png`;
        console.log(`[TMSTileLayer] Requesting: ${url}`);
        return url;
      },
    });

    // Attach event handlers (tileerror, load, etc.)
    if (eventHandlers) {
      Object.keys(eventHandlers).forEach((event) => {
        instance.on(event, eventHandlers[event]);
      });
    }

    return { instance, context };
  },
  function updateTMSTileLayer(instance, props, prevProps) {
    if (props.folder !== prevProps.folder) {
      console.log('[TMSTileLayer] Folder changed, updating getTileUrl');
      instance.getTileUrl = function(coords) {
        const tmsY = (1 << coords.z) - 1 - coords.y;
        return `http://localhost:8080/tiles/${props.folder}/${coords.z}/${coords.x}/${tmsY}.png`;
      };
      instance.redraw();
    }
    // Update event handlers if needed (simplified)
  }
);

export default TMSTileLayer;