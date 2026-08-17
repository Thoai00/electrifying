// ─── Google Solar API "dataLayers" (real hourly shade + annual flux) ──────
// Companion to the existing buildingInsights fetch in App.jsx — that endpoint
// only returns aggregate per-roof-segment stats. This one decodes the actual
// ray-traced GeoTIFFs (hourly sun/shade per pixel, annual irradiance per
// pixel) so the Shading Analysis panel can show real numbers instead of the
// lat/pitch/azimuth trig estimate.
import { fromArrayBuffer } from 'geotiff';
import * as turf from '@turf/turf';

const DAYS_IN_MONTH = [31,28,31,30,31,30,31,31,30,31,30,31];

export async function fetchDataLayers(lat, lng, radiusMeters, apiKey) {
  for (const quality of ['HIGH', 'MEDIUM', 'LOW']) {
    try {
      const url = `https://solar.googleapis.com/v1/dataLayers:get` +
        `?location.latitude=${lat.toFixed(6)}&location.longitude=${lng.toFixed(6)}` +
        `&radiusMeters=${radiusMeters}&view=FULL_LAYERS` +
        `&requiredQuality=${quality}&pixelSizeMeters=0.5&key=${apiKey}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (res.ok) return await res.json();
      // Coverage gap at this quality tier — try the next, looser tier.
      if (res.status !== 404 && res.status !== 400) return null;
    } catch (_) { /* try next quality */ }
  }
  return null;
}

export async function loadGeoTiff(url, apiKey) {
  try {
    const res = await fetch(`${url}&key=${apiKey}`, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const tiff = await fromArrayBuffer(buf);
    const image = await tiff.getImage();
    const rasters = await image.readRasters();
    return { rasters, width: image.getWidth(), height: image.getHeight(), bbox: image.getBoundingBox() };
  } catch (_) { return null; }
}

export function latLngToPixel({ bbox, width, height }, lat, lng) {
  const [west, south, east, north] = bbox;
  const fracX = (lng - west) / (east - west || 1e-9);
  const fracY = (north - lat) / (north - south || 1e-9);
  return {
    x: Math.min(width - 1, Math.max(0, Math.round(fracX * width))),
    y: Math.min(height - 1, Math.max(0, Math.round(fracY * height))),
  };
}

// Inverse of latLngToPixel — pixel coordinates back to lat/lng using the
// same bbox-based linear mapping.
export function pixelToLatLng({ bbox, width, height }, x, y) {
  const [west, south, east, north] = bbox;
  return {
    lat: north - (y / height) * (north - south),
    lng: west + (x / width) * (east - west),
  };
}

// hourlyShadeImages: 12 decoded GeoTIFFs (Jan..Dec), each with 24 bands (one
// per hour) of bit-packed uint32 day masks — bit d set means the sampled
// pixel sees the sun on day d+1 of that month at that hour.
export function sampleHourlyShadeGrid(hourlyShadeImages, lat, lng) {
  const grid = Array.from({ length: 12 }, () => Array(24).fill(0));
  hourlyShadeImages.forEach((img, m) => {
    if (!img) return;
    const { x, y } = latLngToPixel(img, lat, lng);
    const daysInMonth = DAYS_IN_MONTH[m];
    for (let h = 0; h < 24; h++) {
      const band = img.rasters[h];
      if (!band) continue;
      const val = band[y * img.width + x] >>> 0;
      let sunnyDays = 0;
      for (let d = 0; d < daysInMonth; d++) if (val & (1 << d)) sunnyDays++;
      grid[m][h] = Math.round((sunnyDays / daysInMonth) * 100);
    }
  });
  return grid;
}

// Crops the annual flux raster to the roof mask's true-pixel bounding box
// (so the map overlay hugs the roof instead of the whole download tile) and
// zeroes out non-roof pixels. Returns the same {data,width,height,min,max}
// shape the existing synthetic generateFluxMap() produces, plus a `bbox`
// (georeferenced, cropped to match) for accurate map placement.
export function sampleAnnualFluxMap(fluxImg, maskImg) {
  if (!fluxImg) return null;
  const { rasters, width, height, bbox } = fluxImg;
  const flux = rasters[0];
  const maskUsable = maskImg && maskImg.width === width && maskImg.height === height;
  const mask = maskUsable ? maskImg.rasters[0] : null;

  let minX = 0, minY = 0, maxX = width - 1, maxY = height - 1;
  if (mask) {
    let found = false;
    minX = width; minY = height; maxX = 0; maxY = 0;
    for (let yy = 0; yy < height; yy++) {
      for (let xx = 0; xx < width; xx++) {
        if (mask[yy * width + xx]) {
          found = true;
          if (xx < minX) minX = xx; if (xx > maxX) maxX = xx;
          if (yy < minY) minY = yy; if (yy > maxY) maxY = yy;
        }
      }
    }
    if (!found) { minX = 0; minY = 0; maxX = width - 1; maxY = height - 1; }
  }

  const cropW = maxX - minX + 1, cropH = maxY - minY + 1;
  const data = [];
  let min = Infinity, max = -Infinity;
  for (let yy = 0; yy < cropH; yy++) {
    const row = [];
    for (let xx = 0; xx < cropW; xx++) {
      const srcIdx = (minY + yy) * width + (minX + xx);
      const onRoof = !mask || !!mask[srcIdx];
      const v = onRoof ? flux[srcIdx] : 0;
      if (v > 0) { if (v < min) min = v; if (v > max) max = v; }
      row.push(v);
    }
    data.push(row);
  }
  if (!isFinite(min)) min = 0;
  if (!isFinite(max)) max = 1;

  const [west, south, east, north] = bbox;
  const lngPerPx = (east - west) / width, latPerPx = (north - south) / height;
  const cropBbox = [
    west + minX * lngPerPx,
    north - (minY + cropH) * latPerPx,
    west + (minX + cropW) * lngPerPx,
    north - minY * latPerPx,
  ];

  return { data, width: cropW, height: cropH, min, max, bbox: cropBbox };
}

// Single call site for App.jsx: fetches + decodes everything and returns
// {grid, fluxMap} in the exact shapes the existing synthetic functions
// produce, or null if this location has no dataLayers coverage.
export async function fetchRealShadingData(lat, lng, apiKey, radiusMeters = 50) {
  const layers = await fetchDataLayers(lat, lng, radiusMeters, apiKey);
  if (!layers?.hourlyShadeUrls?.length || !layers?.annualFluxUrl) return null;

  const [hourlyShadeImages, fluxImg, maskImg] = await Promise.all([
    Promise.all(layers.hourlyShadeUrls.map(url => loadGeoTiff(url, apiKey))),
    loadGeoTiff(layers.annualFluxUrl, apiKey),
    layers.maskUrl ? loadGeoTiff(layers.maskUrl, apiKey) : Promise.resolve(null),
  ]);

  if (hourlyShadeImages.every(img => !img) || !fluxImg) return null;

  const grid = sampleHourlyShadeGrid(hourlyShadeImages, lat, lng);
  const fluxMap = sampleAnnualFluxMap(fluxImg, maskImg);
  return { grid, fluxMap };
}

// Traces the outer boundary of the mask's roof region into an ordered ring
// of pixel coordinates via Moore-neighbor boundary tracing (8-connected,
// clockwise). Seeds from the pixel nearest the raster's own center — since
// dataLayers is queried per-building, the target roof should dominate the
// center of the tile, so this avoids latching onto a stray neighboring
// structure that happens to clip the tile edge instead.
function traceMaskBoundary(maskImg) {
  const { rasters, width, height } = maskImg;
  const mask = rasters[0];
  const at = (x, y) => x >= 0 && x < width && y >= 0 && y < height && mask[y * width + x] > 0;

  const cx = Math.floor(width / 2), cy = Math.floor(height / 2);
  let seed = null;
  const maxR = Math.max(width, height);
  for (let r = 0; r <= maxR && !seed; r++) {
    for (let dy = -r; dy <= r && !seed; dy++) {
      for (let dx = -r; dx <= r && !seed; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = cx + dx, y = cy + dy;
        if (at(x, y) && !at(x - 1, y)) seed = [x, y];
      }
    }
  }
  if (!seed) return null;

  const dirs = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
  const boundary = [];
  let [x, y] = seed, searchDir = 0;
  const start = [x, y];
  let guard = 0;
  const maxSteps = width * height * 2;
  do {
    boundary.push([x, y]);
    let found = false;
    for (let i = 0; i < 8; i++) {
      const d = (searchDir + i) % 8;
      const nx = x + dirs[d][0], ny = y + dirs[d][1];
      if (at(nx, ny)) { x = nx; y = ny; searchDir = (d + 6) % 8; found = true; break; }
    }
    if (!found) break;
    guard++;
  } while (!(x === start[0] && y === start[1]) && guard < maxSteps);

  return boundary.length >= 3 ? boundary : null;
}

// Detects the roof outline from the Solar API's roof mask GeoTIFF and
// returns it as a ring ready for L.polygon() — [[lat,lng], ...], no closing
// duplicate. Cheap compared to fetchRealShadingData: only fetches the mask,
// not the 12 hourly-shade images or the annual flux raster. Returns null if
// this location has no dataLayers coverage or no roof could be traced.
export async function detectRoofOutline(lat, lng, apiKey, radiusMeters = 50) {
  const layers = await fetchDataLayers(lat, lng, radiusMeters, apiKey);
  if (!layers?.maskUrl) return null;

  const maskImg = await loadGeoTiff(layers.maskUrl, apiKey);
  if (!maskImg) return null;

  const pixelBoundary = traceMaskBoundary(maskImg);
  if (!pixelBoundary) return null;

  const closedLngLat = pixelBoundary.map(([x, y]) => {
    const { lat: la, lng: ln } = pixelToLatLng(maskImg, x, y);
    return [ln, la];
  });
  closedLngLat.push(closedLngLat[0]);

  // Pixel-block edges make the traced ring jagged — smooth the staircasing
  // with a tolerance of ~2 pixels' worth of degrees.
  const [west, south, east, north] = maskImg.bbox;
  const degPerPixel = ((east - west) / maskImg.width + (north - south) / maskImg.height) / 2;
  let ring;
  try {
    const simplified = turf.simplify(turf.polygon([closedLngLat]), { tolerance: degPerPixel * 2, highQuality: true });
    ring = simplified.geometry.coordinates[0];
  } catch (_) {
    ring = closedLngLat;
  }
  if (ring.length < 4) return null;

  const latlngs = ring.slice(0, -1).map(([ln, la]) => [la, ln]);
  return latlngs.length >= 3 ? latlngs : null;
}
