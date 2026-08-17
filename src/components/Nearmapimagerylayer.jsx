import React, { useState, useEffect } from 'react';
import { TileLayer } from 'react-leaflet';

// ─── Nearmap oblique direction → tile path segment ────────────────────────
// These map directly onto Nearmap's tile v3 endpoints:
//   https://api.nearmap.com/tiles/v3/{segment}/{z}/{x}/{y}.jpg
const NEARMAP_TILE_PATH = {
  vertical: 'Vert',
  north:    'North',
  south:    'South',
  east:     'East',
  west:     'West',
};

// ─── Coverage History Hook ──────────────────────────────────────────────────
// Fetches every historical Nearmap capture available for a point and returns
// them sorted newest → oldest:  [{ id, captureDate, firstPhotoTime, lastPhotoTime }, ...]
// Drives the date-history slider in BottomToolbar's imagery view/date popover.
// firstPhotoTime/
// lastPhotoTime are real UTC capture-window timestamps (not just the date) —
// used to align the simulated tree shadow with the actual sun position the
// photo was taken under, see treeShadowCaptureTimeUTC in App.jsx.
export function useNearmapCoverageHistory(lat, lng, apiKey, limit = 24) {
  const [dates, setDates]     = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);

  useEffect(() => {
    if (lat == null || lng == null || !apiKey) { setDates([]); return; }
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(
      `https://api.nearmap.com/coverage/v2/point/${lng},${lat}?apikey=${apiKey}&limit=${limit}&fields=id,captureDate,firstPhotoTime,lastPhotoTime`,
      { signal: AbortSignal.timeout(10000) }
    )
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (cancelled) return;
        const surveys = Array.isArray(data?.surveys) ? data.surveys : [];
        const list = surveys
          .filter(s => s?.captureDate)
          .map(s => ({ id: s.id, captureDate: s.captureDate, firstPhotoTime: s.firstPhotoTime ?? null, lastPhotoTime: s.lastPhotoTime ?? null }))
          // de-dupe same-day captures, newest first
          .filter((s, i, arr) => arr.findIndex(x => x.captureDate === s.captureDate) === i)
          .sort((a, b) => new Date(b.captureDate) - new Date(a.captureDate));
        setDates(list);
      })
      .catch(err => { if (!cancelled) setError(err); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [lat, lng, apiKey, limit]);

  return { dates, loading, error };
}

// ─── Single Nearmap directional / oblique tile layer ──────────────────────
// direction:   'vertical' | 'north' | 'south' | 'east' | 'west'
// captureDate: 'YYYY-MM-DD' | null   (null = latest available capture)
//
// NOTE on obliques: Nearmap's oblique captures are photographed from a ~45°
// angle to the N/S/E/W of the target, using the SAME {z}/{x}/{y} tile grid as
// the vertical layer. Because the camera is angled, a building will appear
// shifted toward the direction it was shot FROM (e.g. the "North" layer shows
// the property as seen from the north, so the roof appears shifted toward the
// bottom of the tile). This is the same approximation OpenSolar's oblique
// switcher relies on — true reprojection would require Nearmap's 3D mesh
// product, which is a separate paid tier.
export function NearmapDirectionalTileLayer({ apiKey, direction = 'vertical', captureDate = null, zIndex = 200 }) {
  const seg = NEARMAP_TILE_PATH[direction] || 'Vert';
  const isOblique = seg !== 'Vert';

  // `until` returns the most recent survey captured on or before this date —
  // i.e. "show me the imagery as it looked on this day".
  const dateParam = captureDate ? `&until=${captureDate}` : '';
  const url = `https://api.nearmap.com/tiles/v3/${seg}/{z}/{x}/{y}.jpg?apikey=${apiKey}${dateParam}`;

  return (
    <TileLayer
      // key forces a clean tile reload when direction or date changes —
      // otherwise Leaflet can show a mix of old/new tiles mid-pan.
      key={`${seg}-${captureDate || 'latest'}`}
      url={url}
      minZoom={1}
      maxZoom={28}
      // Oblique captures are flown at a coarser resolution than vertical.
      maxNativeZoom={isOblique ? 19 : 21}
      tileSize={256}
      opacity={1}
      zIndex={zIndex}
      errorTileUrl="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
    />
  );
}

// ─── Updated DynamicTileLayer ─────────────────────────────────────────────
// Drop-in replacement for the inline DynamicTileLayer currently in App.jsx.
// Same Esri/Google fallback stack, but the Nearmap layer is now driven by
// `nearmapDirection` + `nearmapCaptureDate` (controlled by BottomToolbar's
// imagery view/date popover) instead of being hardcoded to "Vert / latest".
export default function DynamicTileLayer({
  hasNearmapCoverage,
  apiKey,
  nearmapDirection = 'vertical',
  nearmapCaptureDate = null,
}) {
  return (
    <>
      <TileLayer
        url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        attribution="Esri World Imagery"
        minZoom={1} maxZoom={28} maxNativeZoom={20} tileSize={256} zIndex={90}
      />
      <TileLayer
        url="https://mt{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}"
        subdomains="0123"
        attribution="Google Satellite"
        minZoom={1} maxZoom={28} maxNativeZoom={22} tileSize={256} zIndex={100}
        errorTileUrl="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
      />
      {hasNearmapCoverage && (
        <NearmapDirectionalTileLayer
          apiKey={apiKey}
          direction={nearmapDirection}
          captureDate={nearmapCaptureDate}
          zIndex={200}
        />
      )}
    </>
  );
}