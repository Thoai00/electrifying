import React, { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';

// ─────────────────────────────────────────────────────────────────────────────
// GEODESIC HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const getBearing = (p1, p2) => {
  const r = d => (d * Math.PI) / 180;
  const dL = r(p2.lng - p1.lng);
  const y = Math.sin(dL) * Math.cos(r(p2.lat));
  const x = Math.cos(r(p1.lat)) * Math.sin(r(p2.lat))
    - Math.sin(r(p1.lat)) * Math.cos(r(p2.lat)) * Math.cos(dL);
  return (((Math.atan2(y, x) * 180) / Math.PI + 360) % 360).toFixed(1);
};

const haversineDist = (p1, p2) => {
  const R = 6371008.8, r = d => (d * Math.PI) / 180;
  const dA = r(p2.lat - p1.lat), dO = r(p2.lng - p1.lng);
  const a = Math.sin(dA / 2) ** 2
    + Math.cos(r(p1.lat)) * Math.cos(r(p2.lat)) * Math.sin(dO / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const geodesicArea = pts => {
  const n = pts.length;
  if (n < 3) return 0;
  if (typeof L.GeometryUtil?.geodesicArea === 'function')
    return Math.abs(L.GeometryUtil.geodesicArea(pts));
  const cx = pts.reduce((s, p) => s + p.lng, 0) / n;
  const cy = pts.reduce((s, p) => s + p.lat, 0) / n;
  const R = 6371008.8, cL = Math.cos((cy * Math.PI) / 180);
  const pr = pts.map(p => ({
    x: R * ((p.lng - cx) * (Math.PI / 180)) * cL,
    y: R * ((p.lat - cy) * (Math.PI / 180)),
  }));
  let a = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    a += pr[i].x * pr[j].y - pr[j].x * pr[i].y;
  }
  return Math.abs(a / 2);
};

const pitchFactor = deg => (!deg || deg <= 0 || deg >= 89) ? 1 : 1 / Math.cos((deg * Math.PI) / 180);
const applyPitch = (sqm, deg) => sqm * pitchFactor(deg);

const flattenRing = raw => {
  if (!raw || raw.length === 0) return [];
  if (raw[0] && typeof raw[0].lat === 'number') return Array.from(raw);
  if (Array.isArray(raw[0])) {
    const inner = raw[0];
    if (inner.length > 0 && inner[0] && typeof inner[0].lat === 'number') return Array.from(inner);
    if (Array.isArray(inner[0])) {
      const inner2 = inner[0];
      if (inner2.length > 0 && inner2[0] && typeof inner2[0].lat === 'number') return Array.from(inner2);
    }
  }
  return Array.from(raw);
};

const centroidOf = pts =>
  pts.reduce((acc, p) => ({ lat: acc.lat + p.lat / pts.length, lng: acc.lng + p.lng / pts.length }), { lat: 0, lng: 0 });

export const SQ_M_TO_SQ_FT = 10.76391;
export const M_TO_FT = 3.28084;
const fmtM = m => m >= 1000 ? `${(m / 1000).toFixed(3)} km` : m >= 100 ? `${m.toFixed(1)} m` : `${m.toFixed(2)} m`;

const calcRoofArea = (pts, pitchDeg) => {
  const projSqm = geodesicArea(pts);
  const f = pitchFactor(pitchDeg);
  const actSqm = projSqm * f;
  const actSqft = actSqm * SQ_M_TO_SQ_FT;
  const projSqft = projSqm * SQ_M_TO_SQ_FT;
  let perim = 0;
  for (let i = 0; i < pts.length; i++) perim += haversineDist(pts[i], pts[(i + 1) % pts.length]);
  return { projSqm, projSqft, actSqm, actSqft, f, perim };
};

// ─────────────────────────────────────────────────────────────────────────────
// AZIMUTH FROM POLYGON GEOMETRY
// ─────────────────────────────────────────────────────────────────────────────
const computeAzimuthFromPolygon = (pts) => {
  if (!pts || pts.length < 3) return null;
  let longestDist = 0;
  let longestBearing = null;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const dist = haversineDist(a, b);
    if (dist > longestDist) {
      longestDist = dist;
      longestBearing = parseFloat(getBearing(a, b));
    }
  }
  if (longestBearing === null) return null;
  const perp = (longestBearing + 90) % 360;
  const normalised = perp > 90 && perp < 270 ? perp : (perp + 180) % 360;
  return Math.round(normalised);
};

// ─────────────────────────────────────────────────────────────────────────────
// GOOGLE SOLAR API — Roof data fallback when Nearmap AI is unavailable
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Fetch Google Solar buildingInsights for the centroid of the drawn polygon.
 * Extracts pitch, azimuth, area, and material best-guess from the response.
 */
const fetchGoogleSolarRoofData = async (pts, apiKey) => {
  if (!apiKey || pts.length < 3) return null;
  const cen = centroidOf(pts);
  try {
    const url = `https://solar.googleapis.com/v1/buildingInsights:findClosest` +
      `?location.latitude=${cen.lat}&location.longitude=${cen.lng}` +
      `&requiredQuality=LOW&key=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) {
      console.warn('[ME] Google Solar API:', res.status, await res.text().catch(() => ''));
      return null;
    }
    const data = await res.json();
    if (!data?.solarPotential) return null;

    const sp = data.solarPotential;

    // Find the best matching roof segment for the drawn polygon
    // Use the largest roof segment that's closest to the centroid
    const segments = sp.roofSegmentStats ?? [];
    let bestSeg = null;
    if (segments.length > 0) {
      // Sort by area descending, pick largest
      bestSeg = [...segments].sort((a, b) =>
        (b.stats?.areaMeters2 ?? 0) - (a.stats?.areaMeters2 ?? 0)
      )[0];
    }

    // Extract pitch — prefer the best segment, fall back to max panel config
    let pitch = null;
    if (bestSeg?.pitchDeg != null) {
      const p = Number(bestSeg.pitchDeg);
      if (!isNaN(p) && p >= 0 && p < 90) pitch = Math.round(p);
    }

    // Extract azimuth — prefer best segment
    let azimuth = null;
    if (bestSeg?.azimuthDeg != null) {
      const a = Number(bestSeg.azimuthDeg);
      if (!isNaN(a)) azimuth = Math.round(((a % 360) + 360) % 360);
    }
    // Fall back to computing from drawn polygon geometry
    if (azimuth === null) azimuth = computeAzimuthFromPolygon(pts);

    // Roof area from Solar API
    let areaSqm = null;
    if (sp.wholeRoofStats?.areaMeters2 != null) {
      areaSqm = Number(sp.wholeRoofStats.areaMeters2);
      if (isNaN(areaSqm)) areaSqm = null;
    }
    // Prefer segment area if more precise
    if (bestSeg?.stats?.areaMeters2 != null) {
      const segArea = Number(bestSeg.stats.areaMeters2);
      if (!isNaN(segArea) && segArea > 0) areaSqm = segArea;
    }

    // Annual energy from best panel config
    const configs = sp.solarPanelConfigs ?? [];
    const bestConfig = configs[configs.length - 1] ?? null;
    const annualEnergyKwh = bestConfig?.yearlyEnergyDcKwh ?? null;

    // Max sunshine hours
    const maxSunHours = sp.maxSunshineHoursPerYear ?? null;

    // Panel count
    const panelCount = bestConfig?.panelsCount ?? null;
    const panelCapWatts = sp.panelCapacityWatts ?? 400;

    return {
      pitch,
      azimuth,
      material: null,   // Google Solar doesn't provide material type
      areaSqm: areaSqm != null ? areaSqm.toFixed(2) : null,
      areaSqft: areaSqm != null ? (areaSqm * SQ_M_TO_SQ_FT).toFixed(2) : null,
      confidence: null,
      areaSource: 'google_solar',
      maxSunHours,
      annualEnergyKwh: annualEnergyKwh ? Math.round(annualEnergyKwh) : null,
      panelCount,
      panelCapWatts,
      detectedObstructions: null,
      segmentCount: segments.length,
    };
  } catch (e) {
    console.error('[ME] Google Solar error:', e);
    return null;
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// NEARMAP AI — Enhanced material & obstruction detection
// ─────────────────────────────────────────────────────────────────────────────
const flattenObj = (obj, prefix = '', out = {}) => {
  if (!obj || typeof obj !== 'object') return out;
  for (const [k, v] of Object.entries(obj)) {
    const lk = k.toLowerCase();
    const key = prefix ? `${prefix}.${lk}` : lk;
    if (v !== null && v !== undefined && typeof v === 'object' && !Array.isArray(v)) {
      flattenObj(v, key, out);
      out[lk] = v;
    } else {
      out[key] = v;
      out[lk] = v;
    }
  }
  return out;
};

const pickFirst = (flat, keys) => {
  for (const k of keys) {
    const v = flat[k.toLowerCase()];
    if (v !== null && v !== undefined && v !== '' &&
        String(v).toLowerCase() !== 'null' &&
        String(v).toLowerCase() !== 'undefined') return v;
  }
  return null;
};

const MAT_MAP = {
  tile: 'Tile', tiles: 'Tile', terracotta: 'Tile', concrete: 'Tile', slate: 'Tile',
  clay: 'Tile', 'concrete tile': 'Tile', 'clay tile': 'Tile', 'roof tile': 'Tile',
  'cement tile': 'Tile', 'terra cotta': 'Tile', 'terracotta tile': 'Tile',
  'concrete roof tile': 'Tile', 'clay roof tile': 'Tile', 'ceramic tile': 'Tile',
  'ceramic': 'Tile', 'spanish tile': 'Tile', 'barrel tile': 'Tile',
  'flat tile': 'Tile', 'pitched tile': 'Tile',
  metal: 'Metal', steel: 'Metal', aluminium: 'Metal', aluminum: 'Metal', tin: 'Metal',
  zincalume: 'Metal', colorbond: 'Metal', iron: 'Metal', zinc: 'Metal', copper: 'Metal',
  'metal roof': 'Metal', 'standing seam': 'Metal', 'corrugated metal': 'Metal',
  'metal panel': 'Metal', 'sheet metal': 'Metal', 'corrugated iron': 'Metal',
  'corrugated': 'Metal', 'galvanized': 'Metal', 'galvanised': 'Metal',
  'metal sheeting': 'Metal', 'tin roof': 'Metal', 'steel roof': 'Metal',
  'zincalume roof': 'Metal', 'colorbond roof': 'Metal',
  shingle: 'Shingle', asphalt: 'Shingle', fiberglass: 'Shingle', composition: 'Shingle',
  bitumen: 'Shingle', 'asphalt shingle': 'Shingle', membrane: 'Shingle', rubber: 'Shingle',
  'built-up': 'Shingle', tpo: 'Shingle', epdm: 'Shingle', 'modified bitumen': 'Shingle',
  'gravel': 'Shingle', 'tar and gravel': 'Shingle', 'tar gravel': 'Shingle',
  'flat roof': 'Shingle', 'flat membrane': 'Shingle', 'torch-on': 'Shingle',
  'torch on': 'Shingle', 'felt': 'Shingle', 'bituminous': 'Shingle',
};

const OBSTRUCTION_CLASSES = [
  'chimney', 'vent', 'skylight', 'hvac', 'solar panel', 'dormer',
  'antenna', 'satellite dish', 'water tank', 'air conditioning unit',
  'ac unit', 'exhaust vent', 'plumbing vent', 'pipe', 'flue',
  'roof window', 'hatch', 'evaporative cooler', 'cooling tower',
  'vent pipe', 'stack', 'heat pump', 'exhaust', 'duct',
];

const normMat = raw => {
  if (!raw) return null;
  const l = String(raw).toLowerCase().trim();
  if (['undefined', 'null', 'unknown', 'n/a', '', 'roof face', 'roof', 'building',
       'roof surface', 'rooftop', 'structure', 'feature'].includes(l)) return null;
  if (OBSTRUCTION_CLASSES.some(ob => l === ob)) return null;
  if (MAT_MAP[l]) return MAT_MAP[l];
  for (const [k, v] of Object.entries(MAT_MAP)) if (l.includes(k)) return v;
  if (l.length > 2) return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
  return null;
};

const getObstructionType = (feat) => {
  const props = feat?.properties || {};
  const classVal = (
    props.class || props.systemClass || props.className ||
    props.type || props.subclass || props.subcategory || ''
  ).toLowerCase().trim();

  for (const ob of OBSTRUCTION_CLASSES) {
    if (classVal.includes(ob)) {
      if (classVal.includes('chimney')) return 'Chimney';
      if (classVal.includes('vent') || classVal.includes('exhaust') || classVal.includes('flue') || classVal.includes('stack') || classVal.includes('pipe')) return 'Vent';
      if (classVal.includes('skylight') || classVal.includes('roof window')) return 'Skylight';
      if (classVal.includes('hvac') || classVal.includes('ac unit') || classVal.includes('air conditioning') || classVal.includes('cooling') || classVal.includes('heat pump') || classVal.includes('evaporative')) return 'HVAC';
      if (classVal.includes('solar')) return 'Solar Panel';
      if (classVal.includes('dormer')) return 'Dormer';
      if (classVal.includes('antenna') || classVal.includes('satellite')) return 'Antenna';
      if (classVal.includes('tank') || classVal.includes('water')) return 'Water Tank';
      return classVal.charAt(0).toUpperCase() + classVal.slice(1);
    }
  }
  return null;
};

const buildNearmapUrls = (coords, cen, apiKey) => {
  const enc = encodeURIComponent(coords);
  return [
    `https://api.nearmap.com/ai/features/v4/features.json?polygon=${enc}&classes=Roof+Face,Chimney,Vent,Skylight,HVAC&apikey=${apiKey}`,
    `https://api.nearmap.com/ai/features/v4/features.json?polygon=${enc}&classes=Roof+Face&apikey=${apiKey}`,
    `https://api.nearmap.com/ai/features/v4/features.json?polygon=${enc}&classes=Roof&apikey=${apiKey}`,
    `https://api.nearmap.com/ai/features/v4/features.json?polygon=${enc}&apikey=${apiKey}`,
    `https://api.nearmap.com/ai/features/v4/features.json?point=${cen.lng},${cen.lat}&apikey=${apiKey}`,
  ];
};

const fetchNearmapRoofData = async (pts, apiKey) => {
  if (!apiKey || pts.length < 3) return null;
  try {
    const coords = [...pts, pts[0]].map(p => `${p.lng},${p.lat}`).join(',');
    const cen = centroidOf(pts);
    const urls = buildNearmapUrls(coords, cen, apiKey);

    let json = null;
    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) { console.warn(`[ME] Nearmap ${res.status}`); continue; }
        const data = await res.json();
        if (data?.features?.length > 0) { json = data; break; }
      } catch (fetchErr) {
        console.warn(`[ME] Fetch error:`, fetchErr.message);
      }
    }

    if (!json?.features?.length) {
      console.warn('[ME] Nearmap: no features — using geodesic');
      return null;
    }

    const roofFeatures = [];
    const obstructionFeatures = [];

    for (const feat of json.features) {
      const obType = getObstructionType(feat);
      if (obType) {
        obstructionFeatures.push({ feat, obType });
      } else {
        const gType = feat?.geometry?.type;
        if (gType && ['Polygon', 'MultiPolygon'].includes(gType)) {
          roofFeatures.push(feat);
        }
      }
    }

    roofFeatures.sort((a, b) => {
      const getClass = f => (f?.properties?.class || f?.properties?.systemClass || f?.properties?.className || f?.properties?.type || '').toLowerCase();
      const aFace = getClass(a).includes('face') ? 2 : getClass(a).includes('roof') ? 1 : 0;
      const bFace = getClass(b).includes('face') ? 2 : getClass(b).includes('roof') ? 1 : 0;
      if (bFace !== aFace) return bFace - aFace;
      const getArea = f => f?.properties?.areaSqm ?? f?.properties?.area ?? f?.properties?.area_sqm ?? 0;
      return getArea(b) - getArea(a);
    });

    const feat = roofFeatures[0] || json.features[0];
    if (!feat) return null;

    const flat = flattenObj(feat?.properties || {});

    const rawArea = pickFirst(flat, ['areasqm', 'area_sqm', 'area', 'roofAreasqm', 'surfaceareasqm', 'surface_area', 'totalareasqm', 'calculatedAreasqm', 'totalarea']);
    const area = rawArea != null ? Number(rawArea) : NaN;

    const rawPitch = pickFirst(flat, ['pitch', 'pitchdegrees', 'pitch_degrees', 'tilt', 'tiltdegrees', 'slope', 'slopedegrees', 'roofpitch', 'pitchangle', 'inclinationdegrees', 'inclination', 'roofslope', 'grade', 'attributes.pitch', 'roofAttributes.pitch', 'geometry.pitch', 'pitchstats.mean', 'pitchstats.median']);
    let pitch = null;
    if (rawPitch != null) {
      const n = Number(rawPitch);
      if (!isNaN(n) && n >= 0 && n < 90) pitch = Math.round(Math.abs(n));
    }

    const rawAzimuth = pickFirst(flat, ['azimuth', 'azimuthdegrees', 'azimuth_degrees', 'orientation', 'orientationdegrees', 'aspect', 'aspectdegrees', 'facingangle', 'facing_angle', 'roofazimuth', 'heading', 'compassheading', 'direction', 'facedirection', 'solarazimuth', 'rooffaceazimuth', 'attributes.azimuth', 'roofAttributes.azimuth', 'azimuthstats.mean', 'azimuthstats.median']);
    let azimuth = null;
    if (rawAzimuth != null) {
      const n = Number(rawAzimuth);
      if (!isNaN(n)) { azimuth = Math.round(((n % 360) + 360) % 360); }
    }
    if (azimuth === null && feat?.geometry?.coordinates) {
      try {
        let featPts = [];
        if (feat.geometry.type === 'Polygon') featPts = feat.geometry.coordinates[0].map(c => ({ lng: c[0], lat: c[1] }));
        else if (feat.geometry.type === 'MultiPolygon') featPts = feat.geometry.coordinates[0][0].map(c => ({ lng: c[0], lat: c[1] }));
        if (featPts.length >= 3) azimuth = computeAzimuthFromPolygon(featPts);
      } catch (_) {}
    }
    if (azimuth === null) azimuth = computeAzimuthFromPolygon(pts);

    let material = null;

    const rawMat = pickFirst(flat, [
      'material', 'roofmaterial', 'roof_material', 'materialtype', 'rooftype',
      'surfacematerial', 'coveringmaterial', 'covering', 'roofcovering',
      'surfacetype', 'surface_type', 'attributes.material', 'attributes.roofmaterial',
      'attributes.covering', 'attributes.surfacematerial', 'roofAttributes.material',
      'roofAttributes.covering',
    ]);
    if (rawMat) material = normMat(rawMat);

    if (!material) {
      const rawSub = pickFirst(flat, ['subclass', 'subcategory', 'subtype', 'roofsubtype', 'category']);
      if (rawSub) material = normMat(rawSub);
    }

    if (!material) {
      const rawClass = feat?.properties?.class || feat?.properties?.systemClass || feat?.properties?.className || '';
      if (rawClass) material = normMat(rawClass);
    }

    if (!material) {
      const matKeys = Object.keys(flat).filter(k =>
        k.includes('mat') || k.includes('cover') || k.includes('surface') ||
        k.includes('roof') || k.includes('type') || k.includes('tile') ||
        k.includes('metal') || k.includes('shingle')
      );
      for (const k of matKeys) {
        const v = flat[k];
        if (v && typeof v === 'string') {
          material = normMat(v);
          if (material) break;
        }
      }
    }

    if (!material) {
      const rawDesc = pickFirst(flat, ['description', 'label', 'name', 'displayname', 'title']);
      if (rawDesc) material = normMat(rawDesc);
    }

    const rawConf = pickFirst(flat, ['confidence', 'systemconfidence', 'score', 'confidencescore', 'probability', 'accuracy', 'attributes.confidence']);
    let confidence = null;
    if (rawConf != null) {
      const n = Number(rawConf);
      confidence = !isNaN(n) ? Math.round(n <= 1 ? n * 100 : n) : null;
    }

    const detectedObstructions = obstructionFeatures.map(({ feat: of, obType }) => ({
      type: obType,
      coords: of?.geometry?.coordinates,
      confidence: of?.properties?.confidence ? Math.round(Number(of.properties.confidence) * (Number(of.properties.confidence) <= 1 ? 100 : 1)) : null,
    }));

    return {
      pitch, azimuth, material,
      areaSqm: isNaN(area) ? null : area.toFixed(2),
      areaSqft: isNaN(area) ? null : (area * SQ_M_TO_SQ_FT).toFixed(2),
      confidence,
      areaSource: isNaN(area) ? 'geodesic' : 'nearmap',
      detectedObstructions: detectedObstructions.length > 0 ? detectedObstructions : null,
    };
  } catch (e) {
    console.error('[ME] Nearmap error:', e);
    return null;
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// ROTATE HANDLE
// ─────────────────────────────────────────────────────────────────────────────
const px2ll = (map, px) => { const ll = map.containerPointToLatLng(L.point(px.x, px.y)); return { lat: ll.lat, lng: ll.lng }; };
const ll2px = (map, p) => map.latLngToContainerPoint(L.latLng(p.lat, p.lng));
const rotPx = (px, cen, deg) => {
  const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  const dx = px.x - cen.x, dy = px.y - cen.y;
  return { x: cen.x + dx * c - dy * s, y: cen.y + dx * s + dy * c };
};

const getSafePts = layer => { try { return flattenRing(layer.getLatLngs?.()); } catch (_) { return []; } };

const attachRotateHandle = (map, layer, onRotated) => {
  let mk = null, dragging = false, startAng = 0, cenPx = null, dead = false;

  const getCen = () => { const pts = getSafePts(layer); if (!pts.length) return L.point(0, 0); return ll2px(map, centroidOf(pts)); };
  const getHandlePx = () => {
    const cen = getCen(), pts = getSafePts(layer);
    if (!pts.length) return cen;
    let minY = Infinity;
    pts.forEach(p => { try { const px = ll2px(map, p); if (px.y < minY) minY = px.y; } catch (_) {} });
    return L.point(cen.x, isFinite(minY) ? minY - 36 : cen.y - 36);
  };

  const place = () => {
    if (dead) return;
    if (mk) { try { map.removeLayer(mk); } catch (_) {} mk = null; }
    try {
      const hpx = getHandlePx(), hll = px2ll(map, hpx);
      mk = L.marker([hll.lat, hll.lng], {
        icon: L.divIcon({
          className: '',
          html: `
            <div class="rh-ring" style="display:flex;flex-direction:column;align-items:center;pointer-events:none;">
              <div class="rh-btn" style="width:30px;height:30px;border-radius:50%;
                background:linear-gradient(135deg,#4E61F6,#6B7FF8);
                border:2.5px solid #fff;display:flex;align-items:center;justify-content:center;
                box-shadow:0 4px 14px rgba(78,97,246,0.6);cursor:grab;
                transform:translate(-50%,-50%);transition:transform .15s,box-shadow .15s;
                pointer-events:all;">
                <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                  <path d="M2 7.5C2 4.5 4 2 7.5 2C9.5 2 11.2 3 12.2 4.5" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
                  <path d="M13 7.5C13 10.5 11 13 7.5 13C5.5 13 3.8 12 2.8 10.5" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
                  <path d="M10.5 4L13 4.5L12.5 2" stroke="white" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
                  <path d="M4.5 11L2 10.5L2.5 13" stroke="white" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </div>
              <div style="margin-top:6px;background:rgba(78,97,246,.92);color:#fff;font-size:9px;
                font-weight:700;padding:2px 9px;border-radius:10px;white-space:nowrap;
                pointer-events:none;font-family:'Urbanist',sans-serif;letter-spacing:.3px;
                transform:translateX(-50%);">↺ Drag to rotate</div>
            </div>`,
          iconSize: [0, 0], iconAnchor: [0, 0],
        }),
        draggable: false, interactive: true, zIndexOffset: 7000,
      });
      mk._isRotateHandle = true;
      mk.addTo(map);

      const getEl = () => mk?.getElement?.();

      const onDown = e => {
        if (dead) return;
        e.preventDefault(); e.stopPropagation();
        dragging = true;
        cenPx = getCen();
        const rc = map.getContainer().getBoundingClientRect();
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        const cy = e.touches ? e.touches[0].clientY : e.clientY;
        startAng = Math.atan2(cy - rc.top - cenPx.y, cx - rc.left - cenPx.x) * 180 / Math.PI;
        map.dragging.disable();
        const el = getEl();
        if (el) { el.style.cursor = 'grabbing'; const b = el.querySelector('.rh-btn'); if (b) b.style.transform = 'translate(-50%,-50%) scale(1.2)'; }

        const onMove = ev => {
          if (!dragging || dead) return;
          const rc2 = map.getContainer().getBoundingClientRect();
          const mx = ev.touches ? ev.touches[0].clientX : ev.clientX;
          const my = ev.touches ? ev.touches[0].clientY : ev.clientY;
          const cur = Math.atan2(my - rc2.top - cenPx.y, mx - rc2.left - cenPx.x) * 180 / Math.PI;
          const delta = cur - startAng; startAng = cur;
          const pts = getSafePts(layer); if (!pts.length) return;
          const cen2 = getCen();
          const np = pts.map(p => { const ppx = ll2px(map, p); return px2ll(map, rotPx(ppx, cen2, delta)); });
          try { layer.setLatLngs([np]); } catch (_) { try { layer.setLatLngs(np); } catch (__) {} }
          try { const nh = getHandlePx(); const nll = px2ll(map, nh); mk?.setLatLng([nll.lat, nll.lng]); } catch (_) {}
        };

        const onUp = () => {
          if (!dragging) return; dragging = false;
          map.dragging.enable();
          const el2 = getEl();
          if (el2) { el2.style.cursor = ''; const b = el2.querySelector('.rh-btn'); if (b) b.style.transform = 'translate(-50%,-50%)'; }
          document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp);
          document.removeEventListener('touchmove', onMove); document.removeEventListener('touchend', onUp);
          const fp = getSafePts(layer); if (fp.length >= 3) onRotated?.(fp);
          setTimeout(() => {
            if (!dead && mk) { try { const nh = getHandlePx(); const nll = px2ll(map, nh); mk.setLatLng([nll.lat, nll.lng]); } catch (_) {} }
          }, 60);
        };

        document.addEventListener('mousemove', onMove); document.addEventListener('mouseup', onUp);
        document.addEventListener('touchmove', onMove, { passive: false }); document.addEventListener('touchend', onUp);
      };

      setTimeout(() => {
        if (dead) return; const el = getEl(); if (!el) return;
        el.addEventListener('mousedown', onDown); el.addEventListener('touchstart', onDown, { passive: false });
      }, 120);
    } catch (e) { console.warn('[ME] rotate handle err', e); }
  };

  const reposition = () => {
    if (dead || !mk) return;
    try { const nh = getHandlePx(); const nll = px2ll(map, nh); mk.setLatLng([nll.lat, nll.lng]); } catch (_) {}
  };

  map.on('zoom moveend', reposition);
  place();

  return () => {
    dead = true;
    map.off('zoom moveend', reposition);
    if (mk) { try { map.removeLayer(mk); } catch (_) {} mk = null; }
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// LABEL CSS  +  LIVE PREVIEW CSS
// ─────────────────────────────────────────────────────────────────────────────
const LABEL_CSS = `
  .me-seg-label{background:rgba(15,23,42,.97)!important;border:1px solid #22C55E!important;color:#fff!important;padding:3px 8px;border-radius:4px;font-size:11px;font-weight:700;white-space:nowrap;pointer-events:none;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.5);line-height:1.45}
  .me-line-seg-label{background:rgba(15,23,42,.97)!important;border:1px solid #F59E0B!important;color:#fff!important;padding:3px 8px;border-radius:4px;font-size:11px;font-weight:700;white-space:nowrap;pointer-events:none;text-align:center;box-shadow:0 2px 8px rgba(245,158,11,.35);line-height:1.45}
  .me-close-seg-label{background:rgba(15,23,42,.97)!important;border:1px solid #f97316!important;color:#fff!important;padding:3px 8px;border-radius:4px;font-size:11px;font-weight:700;white-space:nowrap;pointer-events:none;text-align:center;box-shadow:0 2px 8px rgba(249,115,22,.4);line-height:1.45}
  .me-obstruction-label{background:rgba(239,68,68,.92)!important;border:1.5px solid #EF4444!important;color:#fff!important;padding:4px 10px;border-radius:6px;font-size:12px;font-weight:800;white-space:nowrap;pointer-events:none;text-align:center;box-shadow:0 2px 8px rgba(239,68,68,.35)}
  .me-live-line{stroke:#F59E0B!important}
  .me-solar-badge{background:rgba(249,115,22,.92)!important;border:1.5px solid #F97316!important;color:#fff!important;padding:3px 10px;border-radius:6px;font-size:10px;font-weight:700;white-space:nowrap;pointer-events:none;text-align:center;box-shadow:0 2px 8px rgba(249,115,22,.35)}

  .me-hint-label {
    background: rgba(15,23,42,0.95) !important;
    border: 1px solid #22C55E !important;
    color: #fff !important;
    padding: 4px 10px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 700;
    white-space: nowrap;
    pointer-events: none;
    text-align: center;
    box-shadow: 0 2px 12px rgba(34,197,94,0.4);
    line-height: 1.5;
    animation: hintFadeIn 0.12s ease-out;
  }
  @keyframes hintFadeIn { from { opacity:0; transform:translateY(4px); } to { opacity:1; transform:translateY(0); } }

  .leaflet-pm-draw .leaflet-interactive,
  path.leaflet-interactive[stroke="#22C55E"],
  .leaflet-pm-draggable {
    stroke-opacity: 1 !important;
    fill-opacity: 0.14 !important;
  }

  .leaflet-pm-draw-polygon path,
  .leaflet-pm-draw-rectangle path {
    fill: rgba(34,197,94,0.10) !important;
    stroke: #22C55E !important;
    stroke-width: 2.5px !important;
    stroke-dasharray: 8 4 !important;
  }

  .leaflet-pm-hint-line {
    stroke: #F59E0B !important;
    stroke-width: 2px !important;
    stroke-dasharray: 6 4 !important;
    stroke-opacity: 0.85 !important;
  }

  .leaflet-pm-vertex .leaflet-div-icon {
    background: #22C55E !important;
    border: 2px solid #fff !important;
    border-radius: 50% !important;
    box-shadow: 0 0 0 3px rgba(34,197,94,0.35) !important;
  }

  .leaflet-pm-draw-circle path {
    stroke: #22C55E !important;
    stroke-width: 2px !important;
    stroke-dasharray: 6 3 !important;
    fill: rgba(34,197,94,0.08) !important;
  }

  /* Solar heatmap ring */
  .solar-heatmap-ring {
    animation: solarPing 2s ease-in-out infinite;
  }
  @keyframes solarPing {
    0%,100% { opacity: 0.4; }
    50%      { opacity: 0.8; }
  }
`;

// addLabel callback is provided by the useEffect closure so DOM labels stay fixed-size on zoom
const renderSegLabels = (pts, segCls, closeCls, addLabel, layerId) => {
  let perim = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], isClose = i === n - 1;
    const d = haversineDist(a, b); perim += d;
    const midLL = L.latLng((a.lat + b.lat) / 2, (a.lng + b.lng) / 2);
    const borderColor = isClose ? '#f97316' : (segCls === 'me-seg-label' ? '#22C55E' : '#F59E0B');
    const accentColor = isClose ? '#fdba74' : (segCls === 'me-seg-label' ? '#4ade80' : '#fde68a');
    addLabel(midLL, d, accentColor, borderColor, `${getBearing(a, b)}°${isClose ? ' · close' : ''}`, layerId);
  }
  return perim;
};

// ═════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═════════════════════════════════════════════════════════════════════════════
export default function MeasurementEngine({
  setTotalDisplay, setTotalDisplayFt, setProjectedDisplay,
  onMeasureTypeChange, onTapeSegments,
  nearmapApiKey, googleSolarApiKey,
  onRoofDataFetched,
  pitchDeg = 0, onEditModeChange,
  drawingDisabled = false,
  onAutoObstructionsDetected,
  hasNearmapCoverage = false,
  confirmedLocation = null,
}) {
  const map = useMap();
  const tmpGrp = useRef(L.layerGroup());
  const perGrp = useRef(L.layerGroup());
  const vertexGrp = useRef(L.layerGroup());
  const labelDivRef = useRef(null);
  const segLabelDataRef = useRef([]);
  const isDrawingObs = useRef(false);
  const pendingObsType = useRef(null);
  const pitchRef = useRef(pitchDeg);
  const rotCleanups = useRef([]);
  const currentDrawMode = useRef(null);
  const drawingDisabledRef = useRef(drawingDisabled);
  const hasNearmapRef = useRef(hasNearmapCoverage);

  // ── Live preview state ────────────────────────────────────────────────────
  const liveVertices    = useRef([]);
  const livePolyline    = useRef(null);
  const livePolygon     = useRef(null);
  const liveCursorLine  = useRef(null);
  const liveHintMk      = useRef(null);
  const liveCircle      = useRef(null);
  const circleCenter    = useRef(null);
  const hintLabelElRef  = useRef(null);   // DOM element for cursor-hint label
  const tmpLabelElsRef  = useRef([]);     // DOM elements for live segment labels

  useEffect(() => { pitchRef.current = pitchDeg; }, [pitchDeg]);
  useEffect(() => { drawingDisabledRef.current = drawingDisabled; }, [drawingDisabled]);
  useEffect(() => { hasNearmapRef.current = hasNearmapCoverage; }, [hasNearmapCoverage]);

  // Hide all measurement labels on step 5 (drawingDisabled=true) — panels step needs a clean map
  useEffect(() => {
    if (labelDivRef.current) labelDivRef.current.style.display = drawingDisabled ? 'none' : '';
  }, [drawingDisabled]);

  // Stable mount/unmount effect — label overlay container + position sync.
  // The overlay is appended DIRECTLY to .leaflet-container (the outer div).
  // Leaflet's zoom animation transform is only applied to .leaflet-map-pane
  // (a child of .leaflet-container), so our overlay div is completely immune.
  // Labels use position:absolute with latLngToContainerPoint coords — no
  // viewport math needed and no position:fixed quirks.
  useEffect(() => {
    if (!map) return;

    // Sibling of the Leaflet map pane — outside the transform hierarchy
    const overlayDiv = document.createElement('div');
    overlayDiv.style.cssText =
      'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9999;';
    map.getContainer().appendChild(overlayDiv);
    labelDivRef.current = overlayDiv;

    // latLngToContainerPoint already returns container-relative coords — use directly
    const syncPos = () => {
      segLabelDataRef.current.forEach(({ el, ll }) => {
        const pt = map.latLngToContainerPoint(ll);
        el.style.left = pt.x + 'px';
        el.style.top  = pt.y + 'px';
      });
      const hintEl = hintLabelElRef.current;
      if (hintEl?._ll) {
        const pt = map.latLngToContainerPoint(hintEl._ll);
        hintEl.style.left = pt.x + 'px';
        hintEl.style.top  = pt.y + 'px';
      }
      tmpLabelElsRef.current.forEach(({ el, ll }) => {
        const pt = map.latLngToContainerPoint(ll);
        el.style.left = pt.x + 'px';
        el.style.top  = pt.y + 'px';
      });
    };
    map.on('move moveend zoom zoomend viewreset resize', syncPos);
    window.addEventListener('resize', syncPos, { passive: true });

    return () => {
      map.off('move moveend zoom zoomend viewreset resize', syncPos);
      window.removeEventListener('resize', syncPos);
      segLabelDataRef.current.forEach(({ el }) => { try { el.remove(); } catch (_) {} });
      segLabelDataRef.current = [];
      labelDivRef.current = null;
      if (overlayDiv.parentNode) overlayDiv.parentNode.removeChild(overlayDiv);
    };
  }, [map]);

  const clearLivePreview = (m) => {
    [livePolyline, livePolygon, liveCursorLine, liveHintMk, liveCircle].forEach(ref => {
      if (ref.current) { try { m.removeLayer(ref.current); } catch (_) {} ref.current = null; }
    });
    if (hintLabelElRef.current) { try { hintLabelElRef.current.remove(); } catch (_) {} hintLabelElRef.current = null; }
    tmpLabelElsRef.current.forEach(({ el }) => { try { el.remove(); } catch (_) {} });
    tmpLabelElsRef.current = [];
    liveVertices.current = [];
    circleCenter.current = null;
  };

  useEffect(() => {
    if (!map?.pm) return;
    if (drawingDisabled) {
      try { map.pm.disableDraw(); } catch (_) {}
      try { map.pm.disableGlobalEditMode(); } catch (_) {}
      map.pm.addControls({
        drawPolyline: false, drawRectangle: false, drawPolygon: false,
        drawCircle: false, drawMarker: false, drawCircleMarker: false,
        drawText: false, editMode: false, dragMode: false,
        cutPolygon: false, removalMode: false, rotateMode: false,
      });
    }
  }, [map, drawingDisabled]);

  useEffect(() => {
    const m = map;
    if (!m?.pm) return;
    tmpGrp.current.addTo(m);
    perGrp.current.addTo(m);
    vertexGrp.current.addTo(m);

    const addLabel = (midLL, distM, accentColor, borderColor, bearingStr, layerId) => {
      if (!labelDivRef.current) return;
      // Skip degenerate edges (duplicate/near-duplicate points from a
      // misclick or a snapped-shut closing edge) that would just show a
      // useless "0.00 m" / "0.00 ft" label.
      if (distM.toFixed(2) === '0.00') return;
      const el = document.createElement('div');
      // position:absolute inside the overlay div (which is a sibling of .leaflet-map-pane)
      // — the overlay div never gets a CSS transform, so these labels never scale on zoom
      el.style.cssText =
        'position:absolute;transform:translate(-50%,-50%);' +
        'width:120px;height:56px;box-sizing:border-box;' +
        'background:#fff;border:2px solid ' + borderColor + ';' +
        'border-radius:8px;overflow:hidden;' +
        'box-shadow:0 2px 10px rgba(0,0,0,.18);' +
        'display:flex;flex-direction:column;align-items:stretch;' +
        'font-family:"Urbanist",sans-serif;';
      el.innerHTML =
        '<div style="flex:1;display:flex;align-items:center;justify-content:center;' +
          'background:' + borderColor + ';padding:0 6px;">' +
          '<span style="font-size:13px;font-weight:800;color:#fff;white-space:nowrap;letter-spacing:0.2px">' + fmtM(distM) + '</span>' +
        '</div>' +
        '<div style="flex:1;display:flex;align-items:center;justify-content:center;padding:0 6px;">' +
          '<span style="font-size:11px;font-weight:600;color:#475569;white-space:nowrap">' + (distM * M_TO_FT).toFixed(2) + ' ft</span>' +
        '</div>';
      labelDivRef.current.appendChild(el);
      const pt = m.latLngToContainerPoint(midLL); // already container-relative
      el.style.left = pt.x + 'px';
      el.style.top  = pt.y + 'px';
      segLabelDataRef.current.push({ el, ll: midLL, layerId });
    };

    const removeLabels = (layerId) => {
      segLabelDataRef.current = segLabelDataRef.current.filter(({ el, layerId: lid }) => {
        if (lid === layerId) { el.remove(); return false; }
        return true;
      });
    };

    m.pm.addControls({
      position: 'topleft',
      drawPolyline: true, drawPolygon: true, drawCircle: true,
      drawRectangle: true, editMode: true, removalMode: true,
    });

    m.pm.setGlobalOptions({
      snappable: true,
      snapDistance: 25,
      finishOn: null,
      templineStyle: {
        color: '#F59E0B', weight: 2, dashArray: '6 4', opacity: 0.9,
        className: 'me-live-line',
      },
      hintlineStyle: {
        color: '#F59E0B', weight: 1.5, dashArray: '4 6', opacity: 0.6,
      },
      pathOptions: {
        color: '#22C55E', weight: 2.5, fillColor: '#22C55E',
        fillOpacity: 0.12, dashArray: '8 4',
      },
    });

    m._setObstructionDrawPending = (val, type = null) => {
      isDrawingObs.current = !!val;
      pendingObsType.current = type;
    };

    // Badge suppressed per user request
    const showDataSourceBadge = () => {};

    // ── VERTEX DEDUPLICATION ─────────────────────────────────────────────────
    const syncVertexDots = () => {
      vertexGrp.current.clearLayers();
      const seen = [];
      m.eachLayer(l => {
        if (!l._isDrawnLine) return;
        try {
          const lls = flattenRing(l.getLatLngs?.() ?? []);
          lls.forEach(pt => {
            if (!seen.some(s => haversineDist(s, pt) < 0.3)) {
              seen.push({ lat: pt.lat, lng: pt.lng });
              L.circleMarker([pt.lat, pt.lng], {
                radius: 5, color: '#fff', weight: 2,
                fillColor: '#22C55E', fillOpacity: 1,
                interactive: false,
              }).addTo(vertexGrp.current);
            }
          });
        } catch (_) {}
      });
    };

    // ── FINISH AREA MEASUREMENT ───────────────────────────────────────────────
    const finishArea = async ({ pts, layer, isLine }) => {
      if (!pts || pts.length < 3) return;
      const cp = pitchRef.current;
      const calc = calcRoofArea(pts, cp);
      const { projSqm, projSqft, actSqm, actSqft, f, perim } = calc;
      const cen = centroidOf(pts);

      if (layer && !isLine) layer._isDrawnPoly = true;
      renderSegLabels(pts, isLine ? 'me-line-seg-label' : 'me-seg-label', 'me-close-seg-label', addLabel, layer?._leaflet_id);
      if (isLine) {
        const closingLine = L.polyline([pts[pts.length - 1], pts[0]], { color: '#22C55E', weight: 2, dashArray: '8 4', interactive: false });
        closingLine._isMeasurementHelper = true;
        closingLine.addTo(perGrp.current);
      }

      const onRot = np => {
        if (!np || np.length < 3) return;
        const c2 = calcRoofArea(np, pitchRef.current);
        setTotalDisplay(c2.actSqm.toFixed(2));
        setTotalDisplayFt?.(c2.actSqft.toFixed(2));
        setProjectedDisplay?.(c2.projSqm.toFixed(2));
        onEditModeChange?.(false);
      };
      rotCleanups.current.push(attachRotateHandle(m, layer, onRot));

      onMeasureTypeChange?.('polygon');
      setTotalDisplay(actSqm.toFixed(2));
      setTotalDisplayFt?.(actSqft.toFixed(2));
      setProjectedDisplay?.(projSqm.toFixed(2));

      if (!onRoofDataFetched) return;

      const drawnAzimuth = computeAzimuthFromPolygon(pts);

      const geoPayload = {
        pitch: cp || null,
        azimuth: drawnAzimuth,
        material: null,
        areaSqm: actSqm.toFixed(2),
        areaSqft: actSqft.toFixed(2),
        projectedSqm: projSqm.toFixed(2),
        projectedSqft: projSqft.toFixed(2),
        perimeterM: perim.toFixed(2),
        confidence: null,
        areaSource: 'geodesic',
        pitchCorrected: cp > 0,
        pitchFactor: f.toFixed(4),
        detectedObstructions: null,
      };

      // Show loading state immediately
      onRoofDataFetched(geoPayload, true);

      // ── Strategy: Nearmap AI if coverage exists, else Google Solar, else geodesic ──
      if (hasNearmapRef.current && nearmapApiKey) {
        // --- Nearmap AI path ---
        const ai = await fetchNearmapRoofData(pts, nearmapApiKey);
        if (ai) {
          const nmSqm = ai.areaSqm ? parseFloat(ai.areaSqm) : actSqm;
          const nmSqft = ai.areaSqft ? parseFloat(ai.areaSqft) : actSqft;
          if (ai.areaSqm) {
            setTotalDisplay(nmSqm.toFixed(2));
            setTotalDisplayFt?.(nmSqft.toFixed(2));
          }
          const finalAzimuth = (ai.azimuth !== null && ai.azimuth !== undefined) ? ai.azimuth : drawnAzimuth;

          if (ai.detectedObstructions?.length && onAutoObstructionsDetected) {
            onAutoObstructionsDetected(ai.detectedObstructions);
          }

          showDataSourceBadge('nearmap', cen);

          onRoofDataFetched({
            pitch: ai.pitch !== null && ai.pitch !== undefined ? ai.pitch : (cp || null),
            azimuth: finalAzimuth,
            material: ai.material || null,
            areaSqm: nmSqm.toFixed(2),
            areaSqft: nmSqft.toFixed(2),
            projectedSqm: projSqm.toFixed(2),
            projectedSqft: projSqft.toFixed(2),
            perimeterM: perim.toFixed(2),
            confidence: ai.confidence,
            areaSource: ai.areaSource || 'nearmap',
            pitchCorrected: cp > 0,
            pitchFactor: f.toFixed(4),
            detectedObstructions: ai.detectedObstructions,
          }, false);
        } else {
          // Nearmap returned nothing — fall through to Google Solar
          console.info('[ME] Nearmap no data, trying Google Solar fallback');
          if (googleSolarApiKey) {
            const solar = await fetchGoogleSolarRoofData(pts, googleSolarApiKey);
            if (solar) {
              const solarSqm = solar.areaSqm ? parseFloat(solar.areaSqm) : actSqm;
              const solarSqft = solar.areaSqft ? parseFloat(solar.areaSqft) : actSqft;
              if (solar.areaSqm) {
                setTotalDisplay(solarSqm.toFixed(2));
                setTotalDisplayFt?.(solarSqft.toFixed(2));
              }
              showDataSourceBadge('google_solar', cen);
              onRoofDataFetched({
                pitch: solar.pitch !== null && solar.pitch !== undefined ? solar.pitch : (cp || null),
                azimuth: solar.azimuth !== null && solar.azimuth !== undefined ? solar.azimuth : drawnAzimuth,
                material: null,
                areaSqm: solarSqm.toFixed(2),
                areaSqft: solarSqft.toFixed(2),
                projectedSqm: projSqm.toFixed(2),
                projectedSqft: projSqft.toFixed(2),
                perimeterM: perim.toFixed(2),
                confidence: null,
                areaSource: 'google_solar',
                pitchCorrected: cp > 0,
                pitchFactor: f.toFixed(4),
                detectedObstructions: null,
                solarMeta: {
                  maxSunHours: solar.maxSunHours,
                  annualEnergyKwh: solar.annualEnergyKwh,
                  panelCount: solar.panelCount,
                  segmentCount: solar.segmentCount,
                },
              }, false);
            } else {
              showDataSourceBadge('geodesic', cen);
              onRoofDataFetched(geoPayload, false);
            }
          } else {
            showDataSourceBadge('geodesic', cen);
            onRoofDataFetched(geoPayload, false);
          }
        }
      } else if (googleSolarApiKey) {
        // --- Google Solar path (no Nearmap coverage) ---
        const solar = await fetchGoogleSolarRoofData(pts, googleSolarApiKey);
        if (solar) {
          const solarSqm = solar.areaSqm ? parseFloat(solar.areaSqm) : actSqm;
          const solarSqft = solar.areaSqft ? parseFloat(solar.areaSqft) : actSqft;
          if (solar.areaSqm) {
            setTotalDisplay(solarSqm.toFixed(2));
            setTotalDisplayFt?.(solarSqft.toFixed(2));
          }

          showDataSourceBadge('google_solar', cen);

          onRoofDataFetched({
            pitch: solar.pitch !== null && solar.pitch !== undefined ? solar.pitch : (cp || null),
            azimuth: solar.azimuth !== null && solar.azimuth !== undefined ? solar.azimuth : drawnAzimuth,
            material: null,
            areaSqm: solarSqm.toFixed(2),
            areaSqft: solarSqft.toFixed(2),
            projectedSqm: projSqm.toFixed(2),
            projectedSqft: projSqft.toFixed(2),
            perimeterM: perim.toFixed(2),
            confidence: null,
            areaSource: 'google_solar',
            pitchCorrected: cp > 0,
            pitchFactor: f.toFixed(4),
            detectedObstructions: null,
            solarMeta: {
              maxSunHours: solar.maxSunHours,
              annualEnergyKwh: solar.annualEnergyKwh,
              panelCount: solar.panelCount,
              segmentCount: solar.segmentCount,
            },
          }, false);
        } else {
          // Both APIs failed — use pure geodesic
          showDataSourceBadge('geodesic', cen);
          onRoofDataFetched(geoPayload, false);
        }
      } else {
        // No API keys
        showDataSourceBadge('geodesic', cen);
        onRoofDataFetched(geoPayload, false);
      }
    };

    // ── DRAW START ────────────────────────────────────────────────────────────
    const onDrawStart = ({ workingLayer, shape }) => {
      if (drawingDisabledRef.current) {
        try { m.pm.disableDraw(); } catch (_) {}
        return;
      }
      currentDrawMode.current = shape;
      clearLivePreview(m);
      tmpGrp.current.clearLayers();

      m.pm.setGlobalOptions({
        templineStyle: { color: '#F59E0B', weight: 2, dashArray: '6 4', opacity: 0.9 },
        hintlineStyle: { color: '#F59E0B', weight: 1.5, dashArray: '4 6', opacity: 0.6 },
        pathOptions: { color: '#22C55E', weight: 2.5, fillColor: '#22C55E', fillOpacity: 0.12, dashArray: '8 4' },
      });
    };

    // ── VERTEX PLACED ─────────────────────────────────────────────────────────
    const onDrawVertex = (e) => {
      if (drawingDisabledRef.current || isDrawingObs.current) return;
      const shape = currentDrawMode.current;

      if (shape === 'Circle') {
        try {
          const lls = flattenRing(e.workingLayer?.getLatLngs?.() ?? []);
          if (lls.length > 0) circleCenter.current = lls[0];
        } catch (_) {}
        return;
      }

      try {
        const lls = flattenRing(e.workingLayer?.getLatLngs?.() ?? []);
        liveVertices.current = lls.map(p => ({ lat: p.lat, lng: p.lng }));
      } catch (_) {}

      if (livePolygon.current) { try { m.removeLayer(livePolygon.current); } catch (_) {} livePolygon.current = null; }
      if (livePolyline.current) { try { m.removeLayer(livePolyline.current); } catch (_) {} livePolyline.current = null; }

      const verts = liveVertices.current;
      if (verts.length >= 2 && (shape === 'Polygon' || shape === 'Rectangle')) {
        livePolygon.current = L.polygon(verts, {
          color: '#22C55E', weight: 2.5, fillColor: '#22C55E',
          fillOpacity: 0.10, dashArray: '8 4', interactive: false,
        }).addTo(m);
      } else if (verts.length >= 2 && (shape === 'Line' || shape === 'Polyline')) {
        livePolyline.current = L.polyline(verts, {
          color: '#22C55E', weight: 2.5, dashArray: '8 4', interactive: false,
        }).addTo(m);
      }
    };

    // ── MOUSE MOVE ────────────────────────────────────────────────────────────
    const onMouseMove = (e) => {
      if (drawingDisabledRef.current || isDrawingObs.current) return;
      const shape = currentDrawMode.current;
      if (!shape) return;

      const cursor = { lat: e.latlng.lat, lng: e.latlng.lng };
      tmpGrp.current.clearLayers();

      if (shape === 'Circle' && circleCenter.current) {
        const rad = haversineDist(circleCenter.current, cursor);
        if (rad > 0) {
          if (liveCircle.current) { try { m.removeLayer(liveCircle.current); } catch (_) {} }
          liveCircle.current = L.circle([circleCenter.current.lat, circleCenter.current.lng], {
            radius: rad, color: '#22C55E', weight: 2, fillColor: '#22C55E',
            fillOpacity: 0.08, dashArray: '6 3', interactive: false,
          }).addTo(m);

          const pSqm = Math.PI * rad ** 2;
          const html = `<div style="font-size:11px;font-weight:900">r: ${fmtM(rad)}</div>`
            + `<div style="font-size:10px;color:#4ade80">${(pSqm).toFixed(1)} m²</div>`;
          if (liveHintMk.current) { try { m.removeLayer(liveHintMk.current); } catch (_) {} }
          liveHintMk.current = L.marker([cursor.lat, cursor.lng], {
            icon: L.divIcon({ className: 'me-hint-label', html, iconSize: [120, 40], iconAnchor: [60, -10] }),
            interactive: false, zIndexOffset: 3000,
          }).addTo(m);
        }
        return;
      }

      const verts = liveVertices.current;
      if (verts.length === 0) return;
      const last = verts[verts.length - 1];

      if (liveCursorLine.current) { try { m.removeLayer(liveCursorLine.current); } catch (_) {} }
      liveCursorLine.current = L.polyline([last, cursor], {
        color: '#F59E0B', weight: 2, dashArray: '6 4', opacity: 0.9,
        interactive: false, className: 'me-live-line',
      }).addTo(m);

      if ((shape === 'Polygon' || shape === 'Rectangle') && verts.length >= 2) {
        const first = verts[0];
        L.polyline([cursor, first], {
          color: '#F59E0B', weight: 1.5, dashArray: '4 6', opacity: 0.55, interactive: false,
        }).addTo(tmpGrp.current);

        if (livePolygon.current) { try { m.removeLayer(livePolygon.current); } catch (_) {} }
        livePolygon.current = L.polygon([...verts, cursor], {
          color: '#22C55E', weight: 2, fillColor: '#22C55E',
          fillOpacity: 0.10, dashArray: '8 4', interactive: false,
        }).addTo(m);
      }

      if (shape === 'Line' || shape === 'Polyline') {
        if (livePolyline.current) { try { m.removeLayer(livePolyline.current); } catch (_) {} }
        livePolyline.current = L.polyline([...verts, cursor], {
          color: '#22C55E', weight: 2.5, dashArray: '8 4', interactive: false,
        }).addTo(m);
      }

      const dist = haversineDist(last, cursor);
      const midLat = (last.lat + cursor.lat) / 2;
      const midLng = (last.lng + cursor.lng) / 2;

      // Build a label inside the overlay div (position:absolute, container-relative coords)
      // The overlay div is a sibling of .leaflet-map-pane and never gets a CSS transform
      const mkLiveEl = (ll, d, bc) => {
        if (!labelDivRef.current) return null;
        const el = document.createElement('div');
        el.style.cssText =
          'position:absolute;transform:translate(-50%,-50%);' +
          'width:120px;height:56px;box-sizing:border-box;' +
          'background:#fff;border:2px solid ' + bc + ';' +
          'border-radius:8px;overflow:hidden;' +
          'box-shadow:0 2px 10px rgba(0,0,0,.18);' +
          'display:flex;flex-direction:column;align-items:stretch;' +
          'font-family:"Urbanist",sans-serif;pointer-events:none;';
        el.innerHTML =
          '<div style="flex:1;display:flex;align-items:center;justify-content:center;background:' + bc + ';padding:0 6px;">' +
            '<span style="font-size:13px;font-weight:800;color:#fff;white-space:nowrap">' + fmtM(d) + '</span>' +
          '</div>' +
          '<div style="flex:1;display:flex;align-items:center;justify-content:center;padding:0 6px;">' +
            '<span style="font-size:11px;font-weight:600;color:#475569;white-space:nowrap">' + (d * M_TO_FT).toFixed(2) + ' ft</span>' +
          '</div>';
        const pt = m.latLngToContainerPoint(ll); // already container-relative
        el.style.left = pt.x + 'px';
        el.style.top  = pt.y + 'px';
        el._ll = ll; // stored for syncPos repositioning
        labelDivRef.current.appendChild(el);
        return el;
      };

      // Clear previous live labels
      if (hintLabelElRef.current) { try { hintLabelElRef.current.remove(); } catch (_) {} hintLabelElRef.current = null; }
      tmpLabelElsRef.current.forEach(({ el }) => { try { el.remove(); } catch (_) {} });
      tmpLabelElsRef.current = [];

      // Current-segment hint label
      hintLabelElRef.current = mkLiveEl(L.latLng(midLat, midLng), dist, '#F59E0B');

      // Labels for already-placed segments
      for (let i = 0; i < verts.length - 1; i++) {
        const a = verts[i], b = verts[i + 1];
        const d = haversineDist(a, b);
        const mid = L.latLng((a.lat + b.lat) / 2, (a.lng + b.lng) / 2);
        const segEl = mkLiveEl(mid, d, '#22C55E');
        if (segEl) tmpLabelElsRef.current.push({ el: segEl, ll: mid });
      }
    };

    // ── DRAW END ──────────────────────────────────────────────────────────────
    const onDrawEnd = () => {
      clearLivePreview(m);
      tmpGrp.current.clearLayers();
      currentDrawMode.current = null;
    };

    // ── SHAPE CREATED ─────────────────────────────────────────────────────────
    const onCreate = async ({ layer, shape, noAutoRestart }) => {
      if (drawingDisabledRef.current) {
        try { m.removeLayer(layer); } catch (_) {}
        return;
      }

      clearLivePreview(m);
      tmpGrp.current.clearLayers();
      const completedShape = shape || currentDrawMode.current;

      // ── Obstruction ────────────────────────────────────────────────────────
      if (layer._isObstruction || isDrawingObs.current) {
        const obType = pendingObsType.current || 'Obstruction';
        isDrawingObs.current = false;
        pendingObsType.current = null;
        layer.setStyle?.({ color: '#EF4444', fillColor: '#EF4444', fillOpacity: 0.3, weight: 2, dashArray: '4 2' });
        try {
          const c = layer.getBounds().getCenter();
          const lm = L.marker([c.lat, c.lng], {
            icon: L.divIcon({
              className: 'me-obstruction-label',
              html: `<div>${obType.toUpperCase()}</div>`,
              iconSize: null, iconAnchor: [0, 0],
            }),
            interactive: false, zIndexOffset: 3000,
          });
          lm._isObstructionLabel = true;
          lm.addTo(m);
          layer._obstructionCentreLabel = lm;
          lm.on('add', () => {
            const el = lm.getElement();
            if (el) el.style.transform += ' translate(-50%,-50%)';
          });
        } catch (_) {}
        return;
      }
      isDrawingObs.current = false;
      pendingObsType.current = null;

      // ── Circle ────────────────────────────────────────────────────────────
      if (completedShape === 'Circle') {
        const rad = layer.getRadius(), cp = pitchRef.current;
        const pSqm = Math.PI * rad ** 2, fi = pitchFactor(cp);
        const aSqm = pSqm * fi, aSqft = aSqm * SQ_M_TO_SQ_FT, per = 2 * Math.PI * rad;

        onMeasureTypeChange?.('circle');
        setTotalDisplay(aSqm.toFixed(2));
        setTotalDisplayFt?.(aSqft.toFixed(2));
        setProjectedDisplay?.(pSqm.toFixed(2));

        if (!onRoofDataFetched) return;
        const c = layer.getLatLng(), dR = rad / 111320;
        const box = [
          { lat: c.lat - dR, lng: c.lng - dR },
          { lat: c.lat - dR, lng: c.lng + dR },
          { lat: c.lat + dR, lng: c.lng + dR },
          { lat: c.lat + dR, lng: c.lng - dR },
        ];
        const circleAzimuth = computeAzimuthFromPolygon(box);
        const bPl = {
          pitch: cp || null, azimuth: circleAzimuth, material: null,
          areaSqm: aSqm.toFixed(2), areaSqft: aSqft.toFixed(2),
          projectedSqm: pSqm.toFixed(2), projectedSqft: (pSqm * SQ_M_TO_SQ_FT).toFixed(2),
          perimeterM: per.toFixed(2), confidence: null,
          areaSource: 'geodesic', pitchCorrected: cp > 0, pitchFactor: fi.toFixed(4),
          detectedObstructions: null,
        };

        onRoofDataFetched(bPl, true);

        // Try Nearmap then Solar for circle shapes
        if (hasNearmapRef.current && nearmapApiKey) {
          const ai = await fetchNearmapRoofData(box, nearmapApiKey);
          if (ai) {
            const nm = ai.areaSqm ? parseFloat(ai.areaSqm) : aSqm;
            if (ai.areaSqm) {
              setTotalDisplay(nm.toFixed(2));
              setTotalDisplayFt?.((nm * SQ_M_TO_SQ_FT).toFixed(2));
            }
            if (ai.detectedObstructions?.length && onAutoObstructionsDetected) {
              onAutoObstructionsDetected(ai.detectedObstructions);
            }
            onRoofDataFetched({
              pitch: ai.pitch !== null && ai.pitch !== undefined ? ai.pitch : (cp || null),
              azimuth: ai.azimuth !== null && ai.azimuth !== undefined ? ai.azimuth : circleAzimuth,
              material: ai.material || null,
              areaSqm: nm.toFixed(2), areaSqft: (nm * SQ_M_TO_SQ_FT).toFixed(2),
              projectedSqm: pSqm.toFixed(2), projectedSqft: (pSqm * SQ_M_TO_SQ_FT).toFixed(2),
              perimeterM: per.toFixed(2), confidence: ai.confidence,
              areaSource: ai.areaSource || 'nearmap',
              pitchCorrected: cp > 0, pitchFactor: fi.toFixed(4),
              detectedObstructions: ai.detectedObstructions,
            }, false);
          } else if (googleSolarApiKey) {
            const solar = await fetchGoogleSolarRoofData(box, googleSolarApiKey);
            if (solar) {
              const solarSqm = solar.areaSqm ? parseFloat(solar.areaSqm) : aSqm;
              onRoofDataFetched({ ...bPl, pitch: solar.pitch ?? bPl.pitch, azimuth: solar.azimuth ?? circleAzimuth, areaSqm: solarSqm.toFixed(2), areaSqft: (solarSqm * SQ_M_TO_SQ_FT).toFixed(2), areaSource: 'google_solar' }, false);
            } else {
              onRoofDataFetched(bPl, false);
            }
          } else {
            onRoofDataFetched(bPl, false);
          }
        } else if (googleSolarApiKey) {
          const solar = await fetchGoogleSolarRoofData(box, googleSolarApiKey);
          if (solar) {
            const solarSqm = solar.areaSqm ? parseFloat(solar.areaSqm) : aSqm;
            onRoofDataFetched({ ...bPl, pitch: solar.pitch ?? bPl.pitch, azimuth: solar.azimuth ?? circleAzimuth, areaSqm: solarSqm.toFixed(2), areaSqft: (solarSqm * SQ_M_TO_SQ_FT).toFixed(2), areaSource: 'google_solar' }, false);
          } else {
            onRoofDataFetched(bPl, false);
          }
        } else {
          onRoofDataFetched(bPl, false);
        }

        setTimeout(() => {
          if (m?.pm && currentDrawMode.current === 'Circle' && !drawingDisabledRef.current) m.pm.enableDraw('Circle');
        }, 150);
        return;
      }

      // ── Rectangle / Polygon ───────────────────────────────────────────────
      if (completedShape === 'Rectangle' || completedShape === 'Polygon') {
        const pts = flattenRing(layer.getLatLngs());
        if (pts.length >= 3) await finishArea({ pts, layer, isLine: false });
        setTimeout(() => {
          if (m?.pm && !isDrawingObs.current && !drawingDisabledRef.current) {
            if (completedShape === 'Rectangle') m.pm.enableDraw('Rectangle');
            else m.pm.enableDraw('Polygon');
          }
        }, 150);
        return;
      }

      // ── Line / Polyline ───────────────────────────────────────────────────
      if (completedShape === 'Line' || completedShape === 'Polyline') {
        const pts = flattenRing(layer.getLatLngs());
        if (pts.length < 2) { console.warn('[ME] Need ≥2 pts for line'); return; }

        layer._isDrawnLine = true;
        layer.setStyle?.({ color: '#22C55E', weight: 2, dashArray: '10 5' });

        if (pts.length >= 3) {
          const segs = [];
          for (let i = 0; i < pts.length; i++) {
            const a = pts[i], b = pts[(i + 1) % pts.length];
            segs.push({ dist: haversineDist(a, b), distFt: haversineDist(a, b) * M_TO_FT, bearing: getBearing(a, b), isClosing: i === pts.length - 1 });
          }
          onTapeSegments?.(segs);
          await finishArea({ pts, layer, isLine: true });
        } else {
          const d = haversineDist(pts[0], pts[1]);
          onTapeSegments?.([{ dist: d, distFt: d * M_TO_FT, bearing: getBearing(pts[0], pts[1]), isClosing: false }]);
          addLabel(
            L.latLng((pts[0].lat + pts[1].lat) / 2, (pts[0].lng + pts[1].lng) / 2),
            d, '#fde68a', '#F59E0B', getBearing(pts[0], pts[1]) + '°',
            layer._leaflet_id
          );
          setTotalDisplay(d.toFixed(2));
          setTotalDisplayFt?.((d * M_TO_FT).toFixed(2));
          onMeasureTypeChange?.('line');
        }

        syncVertexDots();

        setTimeout(() => {
          if (m?.pm && !isDrawingObs.current && !drawingDisabledRef.current && !noAutoRestart) m.pm.enableDraw('Line');
        }, 150);
        return;
      }
    };

    const onLayerRemove = (e) => {
      if (e.layer._isDrawnLine) { syncVertexDots(); removeLabels(e.layer._leaflet_id); }
      if (e.layer._isDrawnPoly) removeLabels(e.layer._leaflet_id);
    };

    m.on('pm:drawstart', onDrawStart);
    m.on('pm:drawvertex', onDrawVertex);
    m.on('pm:create', onCreate);
    m.on('pm:drawend', onDrawEnd);
    m.on('mousemove', onMouseMove);
    m.on('layerremove', onLayerRemove);

    return () => {
      m.off('pm:drawstart', onDrawStart);
      m.off('pm:drawvertex', onDrawVertex);
      m.off('pm:create', onCreate);
      m.off('pm:drawend', onDrawEnd);
      m.off('mousemove', onMouseMove);
      m.off('layerremove', onLayerRemove);
      delete m._setObstructionDrawPending;
      clearLivePreview(m);
      rotCleanups.current.forEach(fn => { try { fn(); } catch (_) {} });
      rotCleanups.current = [];
    };
  }, [map, setTotalDisplay, setTotalDisplayFt, setProjectedDisplay, onMeasureTypeChange, onTapeSegments, nearmapApiKey, googleSolarApiKey, onRoofDataFetched, onEditModeChange]);

  return <style>{LABEL_CSS}</style>;
}