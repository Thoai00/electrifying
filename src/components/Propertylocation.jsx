import React, { useState, useRef, useEffect, useCallback } from 'react';
import { MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { azimuthToDirection, SOLAR_SCORE_COL, SOLAR_SCORE_LABEL, consolidateRoofSegments } from '../utils/roofScore';

const PLG_CSS = `
  .pl-map-wrap .leaflet-container { background: #1a2035; }
  .pl-map-wrap { position: relative; }
  .leaflet-container { width: 100%; height: 100%; }
  .pl-draggable-pin { cursor: grab !important; }
  .pl-draggable-pin:active { cursor: grabbing !important; }
  @keyframes plDrop {
    0%   { transform: translateY(-30px) scale(0.85); opacity: 0; }
    70%  { transform: translateY(4px)   scale(1.05); opacity: 1; }
    100% { transform: translateY(0)     scale(1);    opacity: 1; }
  }
  @keyframes spinArc { to { transform: rotate(360deg); } }
`;

// ─── Helpers ─────────────────────────────────────────────────────────────────
function getClimateZone(lat) {
  const a = Math.abs(lat);
  if (a < 18) return { label:'Zone 1', desc:'Hot Humid Tropical',  color:'#EF4444' };
  if (a < 22) return { label:'Zone 2', desc:'Warm Humid',          color:'#F97316' };
  if (a < 27) return { label:'Zone 5', desc:'Warm Temperate',      color:'#F59E0B' };
  if (a < 31) return { label:'Zone 4', desc:'Hot Dry',             color:'#EAB308' };
  if (a < 37) return { label:'Zone 3', desc:'Temperate',           color:'#22C55E' };
  if (a < 40) return { label:'Zone 6', desc:'Mild Temperate',      color:'#06B6D4' };
  return            { label:'Zone 7', desc:'Cool Temperate',       color:'#6366F1' };
}

// Fallback: latitude-based shading estimate (used when no API data)
function latitudeShadingFallback(lat) {
  const a = Math.abs(lat);
  const baseLoss = a > 55 ? 24 : a > 45 ? 20 : a > 35 ? 16 : a > 25 ? 12 : a > 15 ? 9 : 7;
  return { shadingLossPct: baseLoss, source: 'latitude_estimate' };
}

function fmtDeg(v, pos, neg) { return `${Math.abs(v).toFixed(6)}° ${v>=0?pos:neg}`; }
function shortAddress(dn) {
  if (!dn) return '';
  return dn.split(',').map(p => p.trim()).filter(Boolean).slice(0, 4).join(', ');
}
function isInAuNz(lat, lng) {
  if (lat >= -44 && lat <= -10 && lng >= 113 && lng <= 154) return true;
  if (lat >= -47 && lat <= -34 && lng >= 166 && lng <= 178) return true;
  return false;
}

// ─── Google Solar API ─────────────────────────────────────────────────────────
// Real endpoint: https://solar.googleapis.com/v1/buildingInsights:findClosest
// Returns: solarPotential.maxSunshineHoursPerYear, roofSegmentStats, etc.
async function fetchGoogleSolarData(lat, lng, apiKey) {
  try {
    const url = `https://solar.googleapis.com/v1/buildingInsights:findClosest?location.latitude=${lat.toFixed(6)}&location.longitude=${lng.toFixed(6)}&requiredQuality=LOW&key=${apiKey}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { error: err?.error?.message || `HTTP ${res.status}`, data: null };
    }
    const data = await res.json();
    return { error: null, data };
  } catch (e) {
    return { error: e.message || 'Network error', data: null };
  }
}

// Parse Google Solar API response into shading metrics
function parseSolarInsights(solarData) {
  if (!solarData?.solarPotential) return null;
  const sp = solarData.solarPotential;

  const maxSunHrs = sp.maxSunshineHoursPerYear ?? null;
  const shadingLossPct = maxSunHrs != null
    ? parseFloat(Math.max(0, Math.min(45, (1 - maxSunHrs / 2190) * 100)).toFixed(1))
    : null;

  const segments = sp.roofSegmentStats ?? [];
  const bestSeg = segments.reduce((best, seg) => {
    const score = (seg.stats?.areaMeters2 ?? 0);
    return score > (best?.stats?.areaMeters2 ?? 0) ? seg : best;
  }, null);

  const roofAreaSqm = sp.maxArrayAreaMeters2 ?? sp.wholeRoofStats?.areaMeters2 ?? null;
  const pitchDeg    = bestSeg?.pitchDegrees  ?? null;
  const azimuthDeg  = bestSeg?.azimuthDegrees ?? null;
  const panelCount  = sp.maxArrayPanelsCount  ?? null;
  const panelW      = sp.panelCapacityWatts   ?? null;

  const energyLossKwh = (shadingLossPct != null && roofAreaSqm != null)
    ? Math.round((shadingLossPct / 100) * roofAreaSqm * 150 * 0.15)
    : null;

  // Yearly energy production from best panel config
  const configs = sp.solarPanelConfigs ?? [];
  const maxConfig = configs.length > 0 ? configs[configs.length - 1] : null;
  const yearlyEnergyKwh = maxConfig?.yearlyEnergyDcKwh != null ? Math.round(maxConfig.yearlyEnergyDcKwh) : null;

  const carbonFactor = sp.carbonOffsetFactorKgPerMwh ?? 400;
  const yearlyCarbon = yearlyEnergyKwh != null
    ? parseFloat((yearlyEnergyKwh * carbonFactor / 1000000).toFixed(2))
    : null;

  // Roof segments (up to 8 largest)
  const roofSegments = segments.slice(0, 8).map((seg, i) => ({
    id: i,
    pitchDeg:    seg.pitchDegrees    != null ? Math.round(seg.pitchDegrees)    : null,
    azimuthDeg:  seg.azimuthDegrees  != null ? Math.round(seg.azimuthDegrees)  : null,
    areaSqm:     seg.stats?.areaMeters2 != null ? parseFloat(seg.stats.areaMeters2.toFixed(1)) : null,
    sunshineHrs: seg.stats?.sunshineQuantiles?.[5] != null ? Math.round(seg.stats.sunshineQuantiles[5]) : null,
  })).filter(s => s.areaSqm != null);

  const imgDate = solarData.imageryDate
    ? `${solarData.imageryDate.year}-${String(solarData.imageryDate.month).padStart(2,'0')}-${String(solarData.imageryDate.day).padStart(2,'0')}`
    : null;

  return {
    shadingLossPct,
    energyLossKwh,
    pitchDeg:       pitchDeg   != null ? Math.round(pitchDeg)   : null,
    azimuthDeg:     azimuthDeg != null ? Math.round(azimuthDeg) : null,
    roofAreaSqm:    roofAreaSqm != null ? parseFloat(roofAreaSqm.toFixed(2)) : null,
    maxSunHrs:      maxSunHrs  != null ? Math.round(maxSunHrs)  : null,
    panelCount,
    panelW,
    imageryQuality: solarData.imageryQuality ?? null,
    yearlyEnergyKwh,
    yearlyCarbon,
    roofSegments,
    imageryDate:    imgDate,
    source:         'google_solar',
  };
}

// ─── Nearmap Coverage API ─────────────────────────────────────────────────────
async function checkNearmapCoverage(lat, lng, apiKey) {
  if (!apiKey) return false;
  try {
    const res = await fetch(
      `https://api.nearmap.com/coverage/v2/point/${lng},${lat}?apikey=${apiKey}&limit=1&fields=id`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) return false;
    const data = await res.json();
    return Array.isArray(data?.surveys) && data.surveys.length > 0;
  } catch (_) { return false; }
}

// ─── Geocoding ────────────────────────────────────────────────────────────────
const NOM_HDR = { 'Accept-Language':'en', 'User-Agent':'SolarRoofingApp/1.0' };

async function nominatimSearch(query, limit = 6) {
  const base = 'https://nominatim.openstreetmap.org/search';
  const q    = encodeURIComponent(query.trim());
  const score = item => {
    const a = item.address || {}; let s = 0;
    if (a.house_number) s += 10; if (a.road) s += 5;
    if (a.suburb || a.city_district) s += 3; if (a.postcode) s += 2;
    if (['house','residential','building','yes'].includes((item.type||'').toLowerCase())) s += 8;
    return s;
  };
  // Try AU/NZ first — only use these results if we get a good specific match (house-level)
  try {
    const r = await fetch(`${base}?format=json&q=${q}&limit=${limit}&countrycodes=au,nz&addressdetails=1`, { headers: NOM_HDR });
    const d = await r.json();
    if (d?.length && score(d[0]) >= 10) return [...d].sort((a,b) => score(b)-score(a));
  } catch (_) {}
  // Global search — works for Turkey, US, Europe, etc.
  try {
    const r = await fetch(`${base}?format=json&q=${q}&limit=${limit}&addressdetails=1`, { headers: NOM_HDR });
    const d = await r.json(); if (d?.length) return [...d].sort((a,b) => score(b)-score(a));
  } catch (_) {}
  return [];
}

async function nominatimSuggest(query) {
  if (query.trim().length < 3) return [];
  const base = 'https://nominatim.openstreetmap.org/search', q = encodeURIComponent(query.trim());
  // Run both AU/NZ and global in parallel; merge preferring AU/NZ results at top
  const [auNzRes, globalRes] = await Promise.allSettled([
    fetch(`${base}?format=json&q=${q}&limit=5&countrycodes=au,nz&addressdetails=1`, { headers: NOM_HDR }).then(r => r.json()).catch(() => []),
    fetch(`${base}?format=json&q=${q}&limit=8&addressdetails=1`, { headers: NOM_HDR }).then(r => r.json()).catch(() => []),
  ]);
  const auNz   = auNzRes.status === 'fulfilled' ? (auNzRes.value ?? []) : [];
  const global = globalRes.status === 'fulfilled' ? (globalRes.value ?? []) : [];
  // Deduplicate by place_id, AU/NZ first
  const seen = new Set();
  const merged = [];
  for (const item of [...auNz, ...global]) {
    if (!seen.has(item.place_id)) { seen.add(item.place_id); merged.push(item); }
  }
  return merged.slice(0, 8);
}

async function reverseGeocode(lat, lng) {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`, { headers: NOM_HDR });
    const d = await r.json(); return d?.display_name ?? null;
  } catch (_) { return null; }
}

// ─── Compass Rose SVG ─────────────────────────────────────────────────────────
const CompassRose = ({ azimuthDeg, lat = 0, size = 78 }) => {
  const c = size / 2, ro = c - 3;
  const toSvgRad = a => (a - 90) * Math.PI / 180;
  const aRad = toSvgRad(azimuthDeg ?? 180);
  const arrowLen = ro - 14;
  const tx = c + arrowLen * Math.cos(aRad), ty = c + arrowLen * Math.sin(aRad);
  const bRad = toSvgRad(lat >= 0 ? 180 : 0);
  const bx = c + arrowLen * 0.55 * Math.cos(bRad), by = c + arrowLen * 0.55 * Math.sin(bRad);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{flexShrink:0}}>
      <circle cx={c} cy={c} r={ro} fill="#EEF2FF" stroke="#C7D2FE" strokeWidth="1.5"/>
      {[0,45,90,135,180,225,270,315].map(d => {
        const a = toSvgRad(d), len = d%90===0 ? 5 : 3;
        return <line key={d} x1={c+(ro-len)*Math.cos(a)} y1={c+(ro-len)*Math.sin(a)} x2={c+ro*Math.cos(a)} y2={c+ro*Math.sin(a)} stroke={d%90===0?'#A5B4FC':'#C7D2FE'} strokeWidth={d%90===0?1.5:1}/>;
      })}
      {[['N',0,'#EF4444'],['E',90,'#94a3b8'],['S',180,'#94a3b8'],['W',270,'#94a3b8']].map(([l,d,col]) => {
        const a = toSvgRad(d), lx = c+(ro-9)*Math.cos(a), ly = c+(ro-9)*Math.sin(a)+3.5;
        return <text key={l} x={lx} y={ly} textAnchor="middle" fontSize="8" fontWeight="800" fill={col} fontFamily="Inter,sans-serif">{l}</text>;
      })}
      <line x1={c} y1={c} x2={bx} y2={by} stroke="#22C55E" strokeWidth="1.5" strokeDasharray="3 2" strokeLinecap="round" opacity="0.6"/>
      <line x1={c} y1={c} x2={tx} y2={ty} stroke="#4E61F6" strokeWidth="2.5" strokeLinecap="round"/>
      <circle cx={tx} cy={ty} r={4} fill="#4E61F6"/>
      <circle cx={c} cy={c} r={2.5} fill="#4E61F6"/>
    </svg>
  );
};

// ─── Icons ───────────────────────────────────────────────────────────────────
const PinIcon   = ({ color='#94A3B8', size=16 }) => (<svg width={size} height={size} viewBox="0 0 16 16" fill="none" style={{flexShrink:0}}><path d="M8 1.33C5.42 1.33 3.33 3.42 3.33 6c0 3.5 4.67 8.67 4.67 8.67S12.67 9.5 12.67 6C12.67 3.42 10.58 1.33 8 1.33zm0 6.34a1.67 1.67 0 1 1 0-3.34 1.67 1.67 0 0 1 0 3.34z" fill={color}/></svg>);
const SearchIcon = () => (<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4.25" stroke="white" strokeWidth="1.4"/><path d="M9.5 9.5L12 12" stroke="white" strokeWidth="1.4" strokeLinecap="round"/></svg>);
const CheckIcon  = () => (<svg width="15" height="15" viewBox="0 0 15 15" fill="none"><circle cx="7.5" cy="7.5" r="6.5" stroke="white" strokeWidth="1.3"/><path d="M4.2 7.5L6.4 9.8L10.8 5.2" stroke="white" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>);
const SunIconSm  = () => (<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="3" stroke="currentColor" strokeWidth="1.3"/><path d="M7 1.5V2.5M7 11.5V12.5M1.5 7H2.5M11.5 7H12.5M3.4 3.4L4.1 4.1M9.9 9.9L10.6 10.6M3.4 10.6L4.1 9.9M9.9 4.1L10.6 3.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>);
const DragIcon   = () => (<svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 1V11M1 6H11M3 3L1 6L3 9M9 3L11 6L9 9" stroke="white" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>);
const Spinner    = ({ size=16, color='#4E61F6' }) => (<div style={{width:size,height:size,borderRadius:'50%',border:`2px solid ${color}22`,borderTopColor:color,animation:'spinArc 0.7s linear infinite',flexShrink:0}}/>);
const GlobeIcon  = () => (<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.3"/><path d="M7 1.5C7 1.5 5 4 5 7C5 10 7 12.5 7 12.5M7 1.5C7 1.5 9 4 9 7C9 10 7 12.5 7 12.5M1.5 7H12.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>);

// ─── Draggable map marker ────────────────────────────────────────────────────
function createPinIcon(dragging = false) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="48" viewBox="0 0 36 48"><defs><filter id="ps" x="-40%" y="-20%" width="180%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="rgba(78,97,246,0.4)"/></filter></defs><path d="M18 2C10.27 2 4 8.27 4 16C4 26 18 46 18 46C18 46 32 26 32 16C32 8.27 25.73 2 18 2Z" fill="${dragging?'#3B4FD8':'#4E61F6'}" filter="url(#ps)"/><circle cx="18" cy="16" r="7" fill="white" opacity="0.95"/><circle cx="18" cy="16" r="3.5" fill="#4E61F6"/><path d="M18 10V11.5M18 20.5V22M12 16H13.5M22.5 16H24M13.8 11.8L14.9 12.9M21.1 19.1L22.2 20.2M13.8 20.2L14.9 19.1M21.1 12.9L22.2 11.8" stroke="#4E61F6" strokeWidth="1.2" strokeLinecap="round"/></svg>`;
  return L.divIcon({ html:`<div class="pl-draggable-pin" style="animation:plDrop 0.35s cubic-bezier(0.34,1.56,0.64,1) both;">${svg}</div>`, iconSize:[36,48], iconAnchor:[18,48], className:'' });
}

function DraggableMarker({ position, onMove, onMoveEnd }) {
  const map = useMap(), markerRef = useRef(null);
  useEffect(() => {
    if (!map || !position) return;
    if (markerRef.current) { try { map.removeLayer(markerRef.current); } catch (_) {} markerRef.current = null; }
    const m = L.marker(position, { icon: createPinIcon(false), draggable: true, zIndexOffset: 1000 }).addTo(map);
    m.on('dragstart', () => m.setIcon(createPinIcon(true)));
    m.on('drag',    e => { const {lat,lng} = e.target.getLatLng(); onMove?.({lat,lng}); });
    m.on('dragend', e => { m.setIcon(createPinIcon(false)); const {lat,lng} = e.target.getLatLng(); onMoveEnd?.({lat,lng}); });
    markerRef.current = m;
    return () => { try { map.removeLayer(m); } catch (_) {} };
  }, [map, position?.[0], position?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function MapClickHandler({ onMapClick, enabled }) {
  useMapEvents({ click(e) { if (enabled) onMapClick?.(e.latlng.lat, e.latlng.lng); } });
  return null;
}

function FlyTo({ target, zoom }) {
  const map = useMap(), prev = useRef(null);
  useEffect(() => {
    if (!target) return;
    const key = `${target[0].toFixed(6)},${target[1].toFixed(6)}`;
    if (key === prev.current) return; prev.current = key;
    setTimeout(() => { map.invalidateSize(); map.flyTo(target, zoom ?? 20, { duration: 1.4 }); }, 100);
  }, [target, zoom, map]);
  return null;
}

function MapResizeHandler() {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    const obs = new ResizeObserver(() => setTimeout(() => map.invalidateSize(), 50));
    const el = map.getContainer(); if (el) obs.observe(el.parentElement || el);
    setTimeout(() => map.invalidateSize(), 100);
    return () => obs.disconnect();
  }, [map]);
  return null;
}

function DynTileLayer({ nearmapApiKey, hasNearmapCoverage }) {
  return (
    <>
      {/* Esri base — reliable globally, no rate-limit issues */}
      <TileLayer
        url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        attribution="Esri World Imagery"
        minZoom={1} maxZoom={28} maxNativeZoom={20} tileSize={256} zIndex={90}
      />
      {/* Google Satellite — higher res where available, subdomain rotation for reliability */}
      <TileLayer
        url="https://mt{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}"
        subdomains="0123"
        attribution="Google Satellite"
        minZoom={1} maxZoom={28} maxNativeZoom={22} tileSize={256}
        errorTileUrl="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=" zIndex={100}
      />
      {hasNearmapCoverage && (
        <TileLayer
          url={`https://api.nearmap.com/tiles/v3/Vert/{z}/{x}/{y}.jpg?apikey=${nearmapApiKey}`}
          minZoom={1} maxZoom={25} maxNativeZoom={21} tileSize={256}
          errorTileUrl="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=" opacity={1} zIndex={200}
        />
      )}
    </>
  );
}

// ─── Metric chip ─────────────────────────────────────────────────────────────
const DataChip = ({ label, value, color, bg }) => (
  <div style={{display:'flex',flexDirection:'column',gap:'2px',background:bg??'#F8FAFC',borderRadius:'10px',padding:'8px 10px',flex:1,minWidth:0}}>
    <div style={{fontSize:'9px',fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'0.4px',fontFamily:'Inter'}}>{label}</div>
    <div style={{fontSize:'13px',fontWeight:700,color:color??'#2D3748',fontFamily:'Urbanist',lineHeight:1.2}}>{value}</div>
  </div>
);

// Quality badge colour
const qualityColor = q => ({ HIGH:'#22C55E', MEDIUM:'#F59E0B', BASE:'#94a3b8', LOW:'#94a3b8' }[q] ?? '#94a3b8');

// ═══════════════════════════════════════════════════════════════════════════
export default function PropertyLocation({ nearmapApiKey = '', googleSolarApiKey = '', onConfirm, initialAddress = '' }) {
  const [query,            setQuery]            = useState(initialAddress);
  const [busy,             setBusy]             = useState(false);
  const [target,           setTarget]           = useState(null);
  const [markerPos,        setMarkerPos]        = useState(null);
  const [pin,              setPin]              = useState(null);
  const [errMsg,           setErrMsg]           = useState('');
  const [suggestions,      setSuggestions]      = useState([]);
  const [showSugg,         setShowSugg]         = useState(false);
  const [auNzMode,         setAuNzMode]         = useState(true);
  const [clickToPin,       setClickToPin]       = useState(false);
  const [nearmapCoverage,  setNearmapCoverage]  = useState(null);
  const [loadingCoverage,  setLoadingCoverage]  = useState(false);
  const [solarData,        setSolarData]        = useState(null);
  const [solarInsights,    setSolarInsights]    = useState(null);
  const [loadingSolar,     setLoadingSolar]     = useState(false);
  const [solarError,       setSolarError]       = useState(null);

  const mapRef = useRef(null), suggTimer = useRef(null);

  // ── Fetch all data for a pin location ────────────────────────────────────
  const fetchAllData = useCallback(async (lat, lng) => {
    // Parallel: Nearmap coverage + Google Solar
    setLoadingCoverage(true); setLoadingSolar(true);
    setNearmapCoverage(null); setSolarData(null); setSolarInsights(null); setSolarError(null);

    const [nmCov, solarResult] = await Promise.all([
      checkNearmapCoverage(lat, lng, nearmapApiKey),
      fetchGoogleSolarData(lat, lng, googleSolarApiKey),
    ]);

    setNearmapCoverage(nmCov); setLoadingCoverage(false);

    if (solarResult.error) {
      setSolarError(solarResult.error);
      setSolarInsights(latitudeShadingFallback(lat));
    } else {
      const parsed = parseSolarInsights(solarResult.data);
      setSolarData(solarResult.data);
      setSolarInsights(parsed ?? latitudeShadingFallback(lat));
    }
    setLoadingSolar(false);
  }, [nearmapApiKey, googleSolarApiKey]);

  const placePin = useCallback(async (lat, lng, displayName = null) => {
    let addr = displayName;
    if (!addr) { setBusy(true); addr = await reverseGeocode(lat, lng); setBusy(false); }
    const climate = getClimateZone(lat), shortAddr = shortAddress(addr ?? ''), inAuNz = isInAuNz(lat, lng);
    setMarkerPos([lat, lng]); setAuNzMode(inAuNz);
    setPin({ lat, lng, climate, shortAddr, fullAddr: addr ?? `${lat.toFixed(6)}, ${lng.toFixed(6)}`, inAuNz });
    setErrMsg(''); setClickToPin(true);
    fetchAllData(lat, lng);
  }, [fetchAllData]);

  const fetchSuggestions = async (val) => {
    if (val.trim().length < 3) { setSuggestions([]); setShowSugg(false); return; }
    try { const data = await nominatimSuggest(val); setSuggestions(data); setShowSugg(data.length > 0); } catch (_) {}
  };

  const handleQueryChange = e => {
    const v = e.target.value; setQuery(v); setErrMsg('');
    clearTimeout(suggTimer.current); suggTimer.current = setTimeout(() => fetchSuggestions(v), 320);
  };

  const applyResult = async (lat, lng, displayName) => {
    setTarget([lat, lng]); setQuery(displayName); setSuggestions([]); setShowSugg(false);
    await placePin(lat, lng, displayName);
  };

  const search = async () => {
    const s = query.trim(); if (!s) return;
    setBusy(true); setErrMsg('');
    try {
      const data = await nominatimSearch(s, 6);
      if (data?.length) await applyResult(parseFloat(data[0].lat), parseFloat(data[0].lon), data[0].display_name);
      else setErrMsg('Address not found. Try adding suburb, city or postcode.');
    } catch { setErrMsg('Search failed. Check your connection.'); }
    finally { setBusy(false); }
  };

  const handleMarkerMove    = ({ lat, lng }) => { setMarkerPos([lat,lng]); setPin(prev => prev ? {...prev,lat,lng} : prev); };
  const handleMarkerMoveEnd = useCallback(async ({ lat, lng }) => {
    setMarkerPos([lat, lng]); setBusy(true);
    const addr = await reverseGeocode(lat, lng);
    const climate = getClimateZone(lat), shortAddr = shortAddress(addr ?? ''), inAuNz = isInAuNz(lat, lng);
    setPin({ lat, lng, climate, shortAddr, fullAddr: addr ?? `${lat.toFixed(6)}, ${lng.toFixed(6)}`, inAuNz });
    setQuery(addr ?? `${lat.toFixed(6)}, ${lng.toFixed(6)}`); setAuNzMode(inAuNz); setBusy(false);
    fetchAllData(lat, lng);
  }, [fetchAllData]);

  const handleMapClick = useCallback(async (lat, lng) => {
    setTarget([lat, lng]); await placePin(lat, lng, null);
  }, [placePin]);

  const handleConfirm = () => {
    if (!pin) return;
    const si = solarInsights;
    onConfirm?.({
      lat: pin.lat, lng: pin.lng, latlng: [pin.lat, pin.lng],
      climate: `${pin.climate.label} — ${pin.climate.desc}`,
      address: pin.shortAddr || pin.fullAddr,
      shadingLossPct: si?.shadingLossPct ?? null,
      energyLossKwh:  si?.energyLossKwh  ?? null,
      pitchDeg:       si?.pitchDeg       ?? null,
      azimuthDeg:     si?.azimuthDeg     ?? null,
      roofAreaSqm:    si?.roofAreaSqm    ?? null,
      shadingSource:  si?.source         ?? 'latitude_estimate',
      nearmapCoverage,
      solarInsights: si,
    });
  };

  const climate   = pin?.climate;
  const isLoading = loadingSolar || loadingCoverage;
  const hasGoogleSolar = solarInsights?.source === 'google_solar';
  const imagerySource  = (nearmapCoverage && pin?.inAuNz) ? 'Nearmap HD' : 'Esri + Google Satellite';

  // ── quality indicator
  const qualityBadge = solarData?.imageryQuality;

  return (
    <div style={S.wrap}>
      <style>{PLG_CSS}</style>

      <div style={S.hdr}>
        <h1 style={S.title}>Property Location</h1>
        <p  style={S.sub}>Search the installation address, then drag the pin to the exact rooftop.</p>
      </div>

      {/* ── Search ── */}
      <div style={S.searchWrap}>
        <div style={S.searchRow}>
          <div style={{...S.inputBox, borderColor:pin?'#4E61F6':'#E2E8F0', boxShadow:pin?'0 0 0 3px rgba(78,97,246,0.08)':'0 1px 6px rgba(0,0,0,0.05)'}}>
            {busy ? <Spinner size={14}/> : <PinIcon color={pin?'#4E61F6':'#94A3B8'}/>}
            <input
              style={S.inp} value={query} onChange={handleQueryChange}
              onKeyDown={e => e.key==='Enter' && search()}
              onFocus={() => suggestions.length>0 && setShowSugg(true)}
              onBlur={() => setTimeout(() => setShowSugg(false), 180)}
              placeholder="e.g. 10 Tankstream Way, Sydney NSW 2000" autoComplete="off"
            />
            {query && (<button style={S.clearBtn} onClick={() => { setQuery(''); setPin(null); setTarget(null); setMarkerPos(null); setSuggestions([]); setErrMsg(''); setClickToPin(false); setNearmapCoverage(null); setSolarData(null); setSolarInsights(null); setSolarError(null); }}><svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M9 3L3 9M3 3L9 9" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round"/></svg></button>)}
          </div>
          <button style={{...S.btn, opacity:busy?0.75:1}} onClick={search} disabled={busy}>
            <SearchIcon/><span style={S.btnTxt}>{busy?'Searching…':'Search'}</span>
          </button>
        </div>

        {showSugg && suggestions.length > 0 && (
          <div style={S.suggBox}>
            {suggestions.map((s,i) => (<button key={i} style={S.suggItem} onMouseDown={() => applyResult(parseFloat(s.lat),parseFloat(s.lon),s.display_name)}><PinIcon color="#CBD5E1"/><span style={S.suggText}>{s.display_name}</span></button>))}
          </div>
        )}
        {errMsg && <div style={S.errMsg}>{errMsg}</div>}
        {pin && (<div style={S.dragHint}><DragIcon/><span>Drag the pin to the exact rooftop, or click anywhere on the map to repin</span></div>)}
      </div>

      {/* ── Map + Info ── */}
      <div style={S.mapRow}>
        <div style={S.mapWrap} className="pl-map-wrap">
          <MapContainer center={target ?? [-33.8688,151.2093]} zoom={18} style={{width:'100%',height:'100%'}} zoomControl={false} attributionControl={false} whenReady={e => { mapRef.current=e.target; setTimeout(()=>e.target.invalidateSize(),100); }}>
            <DynTileLayer nearmapApiKey={nearmapApiKey} hasNearmapCoverage={nearmapCoverage===true && pin?.inAuNz}/>
            {target && <FlyTo target={target} zoom={auNzMode?20:18}/>}
            <MapResizeHandler/>
            {markerPos && <DraggableMarker position={markerPos} onMove={handleMarkerMove} onMoveEnd={handleMarkerMoveEnd}/>}
            <MapClickHandler onMapClick={handleMapClick} enabled={clickToPin}/>
          </MapContainer>

          {(busy || isLoading) && (
            <div style={S.loadingOverlay}>
              <Spinner size={18} color="#4E61F6"/>
              <span style={{fontSize:'12px',color:'#fff',fontFamily:'Urbanist',fontWeight:600}}>
                {loadingSolar ? 'Fetching solar data…' : loadingCoverage ? 'Checking imagery…' : 'Looking up address…'}
              </span>
            </div>
          )}

          <div style={S.nearmapBadge}>
            <div style={{width:7,height:7,borderRadius:'50%',background:(nearmapCoverage&&pin?.inAuNz)?'#22C55E':'#94a3b8',flexShrink:0}}/>
            <span>{imagerySource}</span>
          </div>

          <div style={S.zoomPanel}>
            <button style={S.zBtn} onClick={()=>mapRef.current?.zoomIn()}>+</button>
            <div style={S.zDivider}/>
            <button style={S.zBtn} onClick={()=>mapRef.current?.zoomOut()}>−</button>
          </div>
        </div>

        {/* ── Info panel ── */}
        <div style={S.infoPanel}>
          {!pin ? (
            <div style={S.emptyState}>
              <div style={S.emptyIcon}><GlobeIcon/></div>
              <div style={S.emptyTitle}>No location selected</div>
              <div style={S.emptyDesc}>Search for an address or click the map to pin a location.</div>
              <div style={S.tipList}>
                {['Include house number for best results','Drag pin to fine-tune rooftop position','Google Solar API provides real shading data','Nearmap HD imagery for AU & NZ addresses'].map((t,i) => (
                  <div key={i} style={S.tipItem}><div style={S.tipDot}/><span>{t}</span></div>
                ))}
              </div>
            </div>
          ) : (
            <div style={S.detailPanel}>
              {/* Header */}
              <div style={S.detailHeader}>
                <div style={S.detailHeaderIcon}><PinIcon color="#fff"/></div>
                <div><div style={S.detailTitle}>Location Confirmed</div><div style={S.detailSub}>Drag pin to refine position</div></div>
              </div>

              {/* Address */}
              <div style={S.detailCard}>
                <div style={S.detailLabel}>ADDRESS</div>
                <div style={S.detailValue}>{pin.shortAddr || pin.fullAddr}</div>
              </div>

              {/* Coordinates */}
              <div style={S.detailCard}>
                <div style={S.detailLabel}>COORDINATES</div>
                <div style={{display:'flex',gap:'6px',marginTop:'4px'}}>
                  <div style={S.coordPill}><span style={S.coordAxis}>LAT</span><span style={S.coordVal}>{fmtDeg(pin.lat,'N','S')}</span></div>
                  <div style={S.coordPill}><span style={S.coordAxis}>LNG</span><span style={S.coordVal}>{fmtDeg(pin.lng,'E','W')}</span></div>
                </div>
              </div>

              {/* Climate zone */}
              <div style={S.detailCard}>
                <div style={S.detailLabel}>CLIMATE ZONE</div>
                <div style={{display:'flex',alignItems:'center',gap:'8px',marginTop:'6px'}}>
                  <div style={{...S.climateTag,background:climate.color+'22',borderColor:climate.color+'44'}}>
                    <div style={{width:8,height:8,borderRadius:'50%',background:climate.color,flexShrink:0}}/>
                    <span style={{color:climate.color,fontWeight:700,fontSize:'12px',fontFamily:'Urbanist'}}>{climate.label}</span>
                  </div>
                  <span style={S.climateDesc}>{climate.desc}</span>
                </div>
              </div>

              {/* Roof Orientation */}
              {!loadingSolar && solarInsights?.roofSegments?.length > 0 && (()=>{
                const consolidated = consolidateRoofSegments(solarInsights.roofSegments, pin.lat);
                const top = consolidated[0];
                const az = top.azimuthDeg ?? solarInsights.azimuthDeg;
                const dir = top.isFlat ? 'Flat Roof' : azimuthToDirection(az);
                const score = top.score;
                const col = SOLAR_SCORE_COL(score);
                const mergedCount = solarInsights.roofSegments.length - consolidated.length;
                return (
                  <div style={S.detailCard}>
                    <div style={S.detailLabel}>ROOF ORIENTATION</div>
                    <div style={{display:'flex',alignItems:'center',gap:'12px',marginTop:'8px'}}>
                      <CompassRose azimuthDeg={az ?? 180} lat={pin.lat} size={78}/>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontFamily:'Urbanist',fontSize:'15px',fontWeight:'800',color:'#2D3748',lineHeight:1.2}}>{dir}</div>
                        <div style={{fontFamily:'Inter',fontSize:'10px',color:'#94a3b8',marginTop:'2px'}}>{az!=null?`${az}° · `:''}{pin.lat>=0?'Northern Hemisphere':'Southern Hemisphere'}</div>
                        <div style={{display:'inline-flex',alignItems:'center',gap:'4px',marginTop:'6px',padding:'3px 9px',background:col+'18',border:`1px solid ${col}33`,borderRadius:'20px'}}>
                          <div style={{width:5,height:5,borderRadius:'50%',background:col,flexShrink:0}}/>
                          <span style={{fontFamily:'Urbanist',fontSize:'10px',fontWeight:'700',color:col}}>{SOLAR_SCORE_LABEL(score)} solar potential</span>
                        </div>
                      </div>
                    </div>
                    {consolidated.length > 1 && (
                      <div style={{marginTop:'8px',display:'flex',flexDirection:'column',gap:'3px'}}>
                        <div style={{fontFamily:'Inter',fontSize:'9px',fontWeight:'700',color:'#94a3b8',letterSpacing:'0.5px',textTransform:'uppercase',marginBottom:'2px'}}>
                          Roof Segments{mergedCount>0?` (${solarInsights.roofSegments.length} merged into ${consolidated.length})`:''}
                        </div>
                        {consolidated.slice(0,4).map((seg,i)=>{
                          const sDir = seg.isFlat ? `Flat · ${seg.consolidatedCount} planes` : azimuthToDirection(seg.azimuthDeg);
                          const sCol = SOLAR_SCORE_COL(seg.score);
                          return (
                            <div key={i} style={{display:'flex',alignItems:'center',gap:'6px',padding:'4px 7px',borderRadius:'7px',background:'#F8FAFC'}}>
                              <div style={{width:6,height:6,borderRadius:'50%',background:sCol,flexShrink:0}}/>
                              <span style={{flex:1,fontFamily:'Urbanist',fontSize:'10px',fontWeight:'600',color:'#334155',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{sDir??'—'}</span>
                              {seg.pitchDeg!=null&&<span style={{fontFamily:'Inter',fontSize:'9px',color:'#94a3b8'}}>{seg.pitchDeg}°tilt</span>}
                              {seg.areaSqm!=null&&<span style={{fontFamily:'Inter',fontSize:'9px',color:'#94a3b8'}}>{seg.areaSqm}m²</span>}
                              {seg.score!=null&&<span style={{fontFamily:'Urbanist',fontSize:'9px',fontWeight:'700',color:sCol}}>{seg.score}%</span>}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Solar Data */}
              <div style={S.detailCard}>
                <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'8px'}}>
                  <div style={S.detailLabel}>SOLAR DATA</div>
                  {loadingSolar ? (
                    <div style={{display:'flex',alignItems:'center',gap:'4px'}}><Spinner size={10}/><span style={{fontSize:'9px',color:'#4E61F6',fontFamily:'Urbanist',fontWeight:600}}>Loading…</span></div>
                  ) : (
                    <span style={{fontSize:'9px',fontFamily:'Urbanist',fontWeight:700,color:hasGoogleSolar?'#22C55E':'#F59E0B',background:hasGoogleSolar?'#F0FDF4':'#FFFBEB',padding:'2px 7px',borderRadius:'20px'}}>
                      {hasGoogleSolar ? '● Google Solar API' : '● Sun-position model'}
                    </span>
                  )}
                </div>

                {loadingSolar ? (
                  <div style={{display:'flex',gap:'6px'}}>
                    {['Shading Loss','Sunshine Hrs','Roof Area'].map(l => (<DataChip key={l} label={l} value="…" color="#94a3b8"/>))}
                  </div>
                ) : (
                  <>
                    <div style={{display:'flex',gap:'6px',marginBottom:'6px'}}>
                      <DataChip
                        label="Shading Loss"
                        value={solarInsights?.shadingLossPct != null ? `${solarInsights.shadingLossPct}%` : '—'}
                        color="#F59E0B" bg="#FFFBEB"
                      />
                      <DataChip
                        label="Sun Hrs/Year"
                        value={solarInsights?.maxSunHrs != null ? `${solarInsights.maxSunHrs.toLocaleString()}` : '—'}
                        color="#4E61F6" bg="#EEF2FF"
                      />
                      <DataChip
                        label="Roof Area"
                        value={solarInsights?.roofAreaSqm != null ? `${solarInsights.roofAreaSqm} m²` : '—'}
                        color="#22C55E" bg="#F0FDF4"
                      />
                    </div>

                    {hasGoogleSolar && (
                      <>
                        <div style={{display:'flex',gap:'6px',marginBottom:'6px'}}>
                          <DataChip label="Pitch" value={solarInsights?.pitchDeg != null ? `${solarInsights.pitchDeg}°` : '—'} color="#0EA5E9" bg="#F0F9FF"/>
                          <DataChip label="Azimuth" value={solarInsights?.azimuthDeg != null ? `${solarInsights.azimuthDeg}°` : '—'} color="#8B5CF6" bg="#FAF5FF"/>
                          <DataChip label="Max Panels" value={solarInsights?.panelCount != null ? solarInsights.panelCount : '—'} color="#EC4899" bg="#FDF2F8"/>
                        </div>
                        <div style={{display:'flex',gap:'6px',marginBottom:'6px'}}>
                          <DataChip label="Est. Production" value={solarInsights?.yearlyEnergyKwh != null ? `${solarInsights.yearlyEnergyKwh.toLocaleString()} kWh/yr` : '—'} color="#F59E0B" bg="#FFFBEB"/>
                          <DataChip label="CO₂ Offset" value={solarInsights?.yearlyCarbon != null ? `${solarInsights.yearlyCarbon} t/yr` : '—'} color="#22C55E" bg="#F0FDF4"/>
                        </div>
                        {solarInsights?.imageryDate && (
                          <div style={{fontSize:'9px',color:'#94a3b8',marginBottom:'2px'}}>
                            Imagery: {solarInsights.imageryDate}{solarInsights.imageryQuality ? ` · ${solarInsights.imageryQuality}` : ''}
                          </div>
                        )}
                      </>
                    )}

                    {solarError && (
                      <div style={{fontSize:'10px',color:'#92400E',background:'#FFFBEB',border:'1px solid #FDE68A',borderRadius:'8px',padding:'6px 10px',lineHeight:1.6}}>
                        <div style={{fontWeight:700,marginBottom:'2px'}}>
                          {solarError.includes('NOT_FOUND') ? '⚠ No building data at this location' :
                           solarError.includes('PERMISSION_DENIED') ? '⚠ API key error' :
                           solarError.includes('RESOURCE_EXHAUSTED') ? '⚠ API quota exceeded' :
                           '⚠ Google Solar unavailable here'}
                        </div>
                        <div style={{color:'#B45309'}}>
                          {solarError.includes('NOT_FOUND')
                            ? 'Google Solar doesn\'t cover this area yet. Shading is estimated from sun-position model.'
                            : solarError.includes('PERMISSION_DENIED')
                            ? 'Check your Google Solar API key is valid and Solar API is enabled.'
                            : solarError.includes('RESOURCE_EXHAUSTED')
                            ? 'API daily quota reached. Solar estimates shown instead.'
                            : 'This region may not be in Google Solar coverage. Using latitude-based estimate.'}
                        </div>
                      </div>
                    )}

                    {qualityBadge && (
                      <div style={{display:'flex',alignItems:'center',gap:'4px',marginTop:'4px'}}>
                        <div style={{width:6,height:6,borderRadius:'50%',background:qualityColor(qualityBadge)}}/>
                        <span style={{fontSize:'9px',color:'#94a3b8',fontFamily:'Urbanist'}}>Imagery quality: {qualityBadge}</span>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Imagery notice */}
              <div style={S.solarCard}>
                <div style={{color:'#F97316',marginTop:'1px',lineHeight:0}}><SunIconSm/></div>
                <div style={S.solarText}>
                  {pin.inAuNz && nearmapCoverage
                    ? 'Nearmap HD imagery available. Drag the pin to the exact rooftop for best results.'
                    : pin.inAuNz && nearmapCoverage === false
                    ? 'Outside Nearmap coverage area. Using Esri + Google Satellite imagery.'
                    : 'Using Esri World Imagery + Google Satellite. Nearmap HD is only available for AU & NZ addresses.'}
                </div>
              </div>

              {/* Confirm button */}
              <button
                style={{...S.confirmBtn, opacity: (isLoading && !solarInsights) ? 0.6 : 1}}
                disabled={isLoading && !solarInsights}
                onClick={handleConfirm}
                onMouseDown={e => e.currentTarget.style.transform='scale(0.97)'}
                onMouseUp={e => e.currentTarget.style.transform='scale(1)'}
                onMouseLeave={e => e.currentTarget.style.transform='scale(1)'}
              >
                <CheckIcon/><span style={S.confirmTxt}>Confirm & Continue</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const S = {
  wrap:       { display:'flex', flexDirection:'column', alignItems:'center', width:'100%', maxWidth:'1320px', margin:'0 auto', padding:'24px 12px 70px', boxSizing:'border-box', gap:'12px' },
  hdr:        { display:'flex', flexDirection:'column', alignItems:'center', gap:'8px' },
  title:      { margin:0, fontFamily:'Urbanist', fontSize:'24px', fontWeight:700, lineHeight:'32px', letterSpacing:'-0.24px', color:'#2D3748', textAlign:'center' },
  sub:        { margin:0, fontFamily:'Urbanist', fontSize:'14px', fontWeight:400, lineHeight:'22px', color:'#718096', textAlign:'center', maxWidth:'560px' },
  searchWrap: { width:'100%', maxWidth:'680px', position:'relative' },
  searchRow:  { display:'flex', alignItems:'center', gap:'10px' },
  inputBox:   { display:'flex', alignItems:'center', flex:1, height:'48px', background:'#fff', border:'1.5px solid #E2E8F0', borderRadius:'14px', padding:'0 14px', gap:'9px', boxShadow:'0 1px 6px rgba(0,0,0,0.05)', transition:'border-color 0.15s,box-shadow 0.15s' },
  inp:        { flex:1, border:'none', outline:'none', fontFamily:'Urbanist', fontSize:'14px', color:'#2D3748', background:'transparent' },
  clearBtn:   { background:'none', border:'none', cursor:'pointer', padding:'4px', display:'flex', alignItems:'center', borderRadius:'4px' },
  btn:        { display:'flex', alignItems:'center', gap:'7px', height:'48px', padding:'0 22px', background:'#4E61F6', border:'none', borderRadius:'14px', cursor:'pointer', flexShrink:0, transition:'opacity 0.15s' },
  btnTxt:     { color:'#fff', fontFamily:'Urbanist', fontSize:'14px', fontWeight:600 },
  suggBox:    { position:'absolute', top:'100%', left:0, right:'100px', marginTop:'6px', background:'#fff', border:'1px solid #E2E8F0', borderRadius:'12px', boxShadow:'0 8px 32px rgba(0,0,0,0.12)', zIndex:9000, overflow:'hidden' },
  suggItem:   { display:'flex', alignItems:'flex-start', gap:'8px', width:'100%', padding:'10px 14px', border:'none', background:'none', cursor:'pointer', textAlign:'left', borderBottom:'1px solid #F1F5F9', transition:'background 0.1s' },
  suggText:   { fontFamily:'Urbanist', fontSize:'13px', color:'#2D3748', lineHeight:1.5, flex:1 },
  errMsg:     { marginTop:'8px', fontSize:'13px', color:'#EF4444', fontFamily:'Urbanist', fontWeight:500 },
  dragHint:   { display:'flex', alignItems:'center', gap:'7px', marginTop:'8px', padding:'7px 12px', background:'rgba(78,97,246,0.06)', border:'1px solid rgba(78,97,246,0.14)', borderRadius:'10px', color:'#4E61F6', fontSize:'11px', fontFamily:'Urbanist', fontWeight:500 },
  mapRow:     { display:'flex', gap:'10px', width:'100%', maxWidth:'1320px', alignItems:'stretch', minHeight:'440px' },
  mapWrap:    { flex:1, height:'440px', borderRadius:'18px', overflow:'hidden', position:'relative', border:'1px solid #E2E8F0', boxShadow:'0 4px 24px rgba(0,0,0,0.08)', minWidth:0 },
  loadingOverlay: { position:'absolute', top:12, left:'50%', transform:'translateX(-50%)', display:'flex', alignItems:'center', gap:'8px', background:'rgba(15,23,42,0.82)', backdropFilter:'blur(8px)', borderRadius:'10px', padding:'7px 14px', zIndex:2000 },
  nearmapBadge:   { position:'absolute', bottom:12, left:12, display:'flex', alignItems:'center', gap:'5px', background:'rgba(15,23,42,0.85)', backdropFilter:'blur(8px)', borderRadius:'8px', padding:'4px 10px', fontSize:'11px', color:'#94a3b8', fontFamily:'Inter', zIndex:1000 },
  zoomPanel:  { position:'absolute', right:12, bottom:12, display:'flex', flexDirection:'column', background:'#fff', borderRadius:'10px', border:'1px solid #E2E8F0', overflow:'hidden', boxShadow:'0 2px 10px rgba(0,0,0,0.10)', zIndex:1000 },
  zBtn:       { width:34, height:34, border:'none', background:'#fff', cursor:'pointer', fontSize:'20px', fontWeight:300, color:'#2D3748', display:'flex', alignItems:'center', justifyContent:'center' },
  zDivider:   { height:1, background:'#E2E8F0' },
  infoPanel:  { width:'330px', flexShrink:0, borderRadius:'18px', border:'1px solid #E2E8F0', background:'#fff', boxShadow:'0 4px 24px rgba(0,0,0,0.05)', overflowX:'hidden', overflowY:'auto', display:'flex', flexDirection:'column' },
  emptyState: { display:'flex', flexDirection:'column', alignItems:'center', padding:'28px 14px', gap:'10px', flex:1, justifyContent:'center', textAlign:'center' },
  emptyIcon:  { width:44, height:44, borderRadius:'14px', background:'#F8FAFC', border:'1px solid #E2E8F0', display:'flex', alignItems:'center', justifyContent:'center', color:'#94A3B8' },
  emptyTitle: { fontFamily:'Urbanist', fontSize:'15px', fontWeight:700, color:'#2D3748' },
  emptyDesc:  { fontFamily:'Urbanist', fontSize:'13px', color:'#94A3B8', lineHeight:1.6 },
  tipList:    { display:'flex', flexDirection:'column', gap:'8px', width:'100%', marginTop:'8px' },
  tipItem:    { display:'flex', alignItems:'flex-start', gap:'8px', fontFamily:'Urbanist', fontSize:'12px', color:'#718096', lineHeight:1.5, textAlign:'left' },
  tipDot:     { width:5, height:5, borderRadius:'50%', background:'#CBD5E1', flexShrink:0, marginTop:6 },
  detailPanel:  { display:'flex', flexDirection:'column', flex:1 },
  detailHeader: { display:'flex', alignItems:'center', gap:'10px', padding:'14px 10px', background:'#4E61F6' },
  detailHeaderIcon: { width:34, height:34, borderRadius:'10px', background:'rgba(255,255,255,0.2)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 },
  detailTitle:  { fontFamily:'Urbanist', fontSize:'14px', fontWeight:700, color:'#fff' },
  detailSub:    { fontFamily:'Urbanist', fontSize:'11px', color:'rgba(255,255,255,0.7)' },
  detailCard:   { padding:'11px 10px', borderBottom:'1px solid #F1F5F9' },
  detailLabel:  { fontFamily:'Inter', fontSize:'10px', fontWeight:700, color:'#94A3B8', letterSpacing:'0.8px', textTransform:'uppercase', marginBottom:'4px' },
  detailValue:  { fontFamily:'Urbanist', fontSize:'12px', fontWeight:500, color:'#2D3748', lineHeight:1.5 },
  coordPill:    { display:'flex', flexDirection:'column', gap:'1px', background:'#F8FAFC', border:'1px solid #E2E8F0', borderRadius:'8px', padding:'5px 8px', flex:1 },
  coordAxis:    { fontFamily:'Inter', fontSize:'9px', fontWeight:700, color:'#94A3B8', letterSpacing:'0.6px' },
  coordVal:     { fontFamily:'Urbanist', fontSize:'11px', fontWeight:600, color:'#2D3748' },
  climateTag:   { display:'flex', alignItems:'center', gap:'5px', padding:'4px 10px', borderRadius:'20px', border:'1px solid', flexShrink:0 },
  climateDesc:  { fontFamily:'Urbanist', fontSize:'12px', color:'#64748B', fontWeight:500 },
  solarCard:    { margin:'8px 10px', padding:'9px 11px', background:'rgba(249,115,22,0.06)', border:'1px solid rgba(249,115,22,0.15)', borderRadius:'10px', display:'flex', gap:'8px', alignItems:'flex-start', color:'#F97316' },
  solarText:    { fontFamily:'Urbanist', fontSize:'11px', color:'#92400E', lineHeight:1.6, flex:1 },
  confirmBtn:   { display:'flex', alignItems:'center', justifyContent:'center', margin:'10px 10px 14px', height:'42px', gap:'7px', background:'#22C55E', border:'none', borderRadius:'12px', cursor:'pointer', boxShadow:'0 4px 16px rgba(34,197,94,0.3)', transition:'transform 0.1s' },
  confirmTxt:   { color:'#fff', fontFamily:'Urbanist', fontSize:'13px', fontWeight:700 },
};