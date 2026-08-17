import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import * as turf from '@turf/turf';
import html2canvas from 'html2canvas';
import 'leaflet/dist/leaflet.css';
import '@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css';
import '@geoman-io/leaflet-geoman-free';

import RightPanel        from './components/RightPanel';
import LeftPanel         from './components/LeftPanel';
import BottomToolbar     from './components/BottomToolbar';
import CustomerForm      from './components/CustomerForm';
import MeasurementEngine from './components/MeasurementEngine';
import StepNavigation    from './components/StepNavigation';
import UpperProgressBar  from './components/UpperProgressBar';
import PropertyLocation          from './components/PropertyLocation';
import EnergyConsumptionProfile  from './components/EnergyConsumptionProfile';
import SystemComponents          from './components/SystemComponents';
import GovernmentIncentives      from './components/GovernmentIncentives';
import EquipmentMaterials        from './components/EquipmentMaterials';
import PaymentOptions            from './components/PaymentOptions';
import ShadingInfoPanel          from './components/ShadingInfoPanel';
import ProposalModal             from './components/ProposalModal';
import ProposalViewer            from './components/ProposalViewer';
import ProposalDocument          from './components/ProposalDocument';
import ProposalCoverModal        from './components/ProposalCoverModal';

import MapToolbar           from './components/step_three/MapToolbar';
import LeftSide             from './components/step_three/LeftSide';
import RightSide            from './components/step_three/RightSide';
import ProductSelectorModal from './components/step_three/leftside/ProductSelectorModal';

// ─── Nearmap oblique imagery layer + controls (NEW) ──────────────────────
// DynamicTileLayer is the default export (replaces the old inline version).
// useNearmapCoverageHistory is a named export that fetches capture-date history.
import DynamicTileLayer, { useNearmapCoverageHistory } from './components/NearmapImageryLayer';
import { fetchRealShadingData } from './utils/googleSolarDataLayers';
import { azimuthToDirection, roofSolarScore, roofSegmentScore, SOLAR_SCORE_COL } from './utils/roofScore';

// ─── API Keys ─────────────────────────────────────────────────────────────
const NEARMAP_API_KEY      = 'ZDk1YjU0NjMtMzM0ZC00YzViLTkyOGQtY2U0NzQ2YWJhOGMz';
const GOOGLE_SOLAR_API_KEY = 'AIzaSyDJYT41WS6Z7ZjH7ZFwZQLEtJtkhL_tS1U';

// ─── Global styles ────────────────────────────────────────────────────────
const globalStyle = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Urbanist:wght@400;500;600;700;800;900&display=swap');
  :root{--font-main:'Urbanist',sans-serif;--font-secondary:'Inter',sans-serif;}
  body{margin:0;padding:0;overflow:hidden;font-family:var(--font-main);background:#F8FAFC;-webkit-font-smoothing:antialiased;}
  .me-area-label{background:#0f172a!important;border:2px solid #22C55E!important;color:#fff!important;padding:6px 12px;border-radius:8px;font-size:14px;font-weight:bold;white-space:nowrap;box-shadow:0 4px 16px rgba(34,197,94,0.4);pointer-events:none;z-index:4000!important;text-align:center;}
  .leaflet-draw,.leaflet-pm-toolbar,.leaflet-top.leaflet-left{display:none!important;}
  .leaflet-pm-tooltip{display:none!important;}
  ::-webkit-scrollbar{width:8px;}
  ::-webkit-scrollbar-track{background:#f1f5f9;}
  ::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:4px;}
  ::-webkit-scrollbar-thumb:hover{background:#94a3b8;}
  .roof-selection-box{border:2px solid #4E61F6!important;background:rgba(78,97,246,0.08)!important;box-shadow:0 0 0 2px rgba(78,97,246,0.25)!important;}
  .roof-corner-handle{width:10px!important;height:10px!important;background:#fff!important;border:2px solid #4E61F6!important;border-radius:2px!important;box-shadow:0 2px 8px rgba(78,97,246,0.4)!important;margin:-5px!important;}
  @keyframes badgePulse{0%,100%{opacity:0.4}50%{opacity:1}}
  @keyframes panelGhostPulse{0%,100%{opacity:0.85}50%{opacity:1}}
  @keyframes stepBarSlide{0%{left:-35%;width:35%;}50%{width:55%;}100%{left:100%;width:35%;}}
  .roof-score-label{color:#fff!important;padding:4px 10px;border-radius:8px;font-size:12px;font-weight:800;white-space:nowrap;pointer-events:none;text-align:center;box-shadow:0 2px 10px rgba(0,0,0,0.28);font-family:'Urbanist',sans-serif;}
`;

// ─── Helpers ──────────────────────────────────────────────────────────────
const PANEL_W_M = 1.0, PANEL_H_M = 1.7;
const mToDegLat = m => m / 111320;
const mToDegLng = (m, lat) => m / (111320 * Math.cos((lat * Math.PI) / 180));
const PANEL_GAP_M = 0.05;

// Palette cycled for each MPPT string created in the Inverter panel — used
// both for the dropdown's swatches and the on-roof assignment dots.
const MPPT_COLORS = ['#4E61F6','#F59E0B','#10B981','#EF4444','#8B5CF6','#EC4899','#06B6D4','#F97316'];

const rowGapForMount = (m, slopeRad = 0) => {
  if (m === 'tilt') {
    const footprint = PANEL_H_M * Math.cos(slopeRad);
    const peakH     = PANEL_H_M * Math.sin(slopeRad);
    const shadowGap = 1.75 * peakH;
    return Math.max(PANEL_GAP_M, footprint + shadowGap - PANEL_H_M);
  }
  return PANEL_GAP_M;
};
const rowStepForMount = (m, slopeRad = 0) => PANEL_H_M + rowGapForMount(m, slopeRad);

function roofAzimuthToSvgRotation(az) {
  if (az == null || isNaN(Number(az))) return 0;
  const a = ((Number(az) % 360) + 360) % 360;
  return a > 180 ? a - 360 : a;
}

// Inverse of roofAzimuthToSvgRotation — turns a panel's stored SVG rotation
// (which keeps accumulating unbounded during a canvas drag-rotate, e.g. 545°)
// back into a normalized 0-360° compass azimuth for display in the Solar tab.
function rotationToAzimuth(rot) {
  if (rot == null || isNaN(Number(rot))) return null;
  return Math.round(((Number(rot) % 360) + 360) % 360);
}

// ─── Site-driven mounting defaults ─────────────────────────────────────────
// Real design tools (OpenSolar included) don't hand every site the same
// rack angle — they start from the site's own latitude. These give the
// Solar tab realistic starting points instead of one fixed number for
// every property on Earth.

// Fixed-tilt regression for a site's best year-round production angle
// (tilt ≈ latitude×0.76+3.1°, the standard rule for ~25-50° latitude band
// most populated areas fall in), clamped to angles real racking hardware
// actually offers.
function optimalTiltForLatitude(latDeg) {
  if (latDeg == null || isNaN(Number(latDeg))) return null;
  const lat = Math.abs(Number(latDeg));
  return Math.round(Math.max(10, Math.min(45, lat * 0.76 + 3.1)));
}

// Dual-tilt (East-West) racking trades per-face optimal angle for a lower,
// denser profile — real systems run roughly half the single-tilt optimum,
// within the 8-15° band manufacturers actually offer.
function optimalDualTiltForLatitude(latDeg) {
  const single = optimalTiltForLatitude(latDeg);
  if (single == null) return null;
  return Math.round(Math.max(8, Math.min(15, single * 0.5)));
}

// Equator-facing azimuth — the production-optimal default before any roof
// edge has been measured: North (0°) south of the equator (e.g. Australia/
// NZ, this app's primary market), South (180°) north of it.
function equatorFacingAzimuth(latDeg) {
  if (latDeg == null || isNaN(Number(latDeg))) return 180;
  return Number(latDeg) < 0 ? 0 : 180;
}

function computeAzimuthFromGeoJSON(geoJSON) {
  if (!geoJSON?.features?.length) return null;
  const haversine = (a,b) => { const R=6371008.8,r=d=>d*Math.PI/180;const dA=r(b[1]-a[1]),dO=r(b[0]-a[0]);const s=Math.sin(dA/2)**2+Math.cos(r(a[1]))*Math.cos(r(b[1]))*Math.sin(dO/2)**2;return R*2*Math.atan2(Math.sqrt(s),Math.sqrt(1-s));};
  const bearing   = (a,b) => { const r=d=>d*Math.PI/180;const dL=r(b[0]-a[0]);const y=Math.sin(dL)*Math.cos(r(b[1]));const x=Math.cos(r(a[1]))*Math.sin(r(b[1]))-Math.sin(r(a[1]))*Math.cos(r(b[1]))*Math.cos(dL);return(Math.atan2(y,x)*180/Math.PI+360)%360;};
  let ld=0,lb=null;
  for (const feat of geoJSON.features) {
    let coords=[];
    if(feat.geometry?.type==='Polygon')coords=feat.geometry.coordinates[0];
    else if(feat.geometry?.type==='MultiPolygon')coords=feat.geometry.coordinates[0][0];
    else if(feat.geometry?.type==='LineString')coords=feat.geometry.coordinates;
    for(let i=0;i<coords.length-1;i++){const d=haversine(coords[i],coords[i+1]);if(d>ld){ld=d;lb=bearing(coords[i],coords[i+1]);}}
  }
  if(lb===null)return null;
  const p=(lb+90)%360;return Math.round(p>90&&p<270?p:(p+180)%360);
}

// Same longest-edge → perpendicular-azimuth heuristic as computeAzimuthFromGeoJSON,
// but scoped to a single closed ring of [lat,lng] pairs (e.g. one specific roof
// section) instead of every shape mixed together in capturedGeoJSON — used so
// Auto Place aligns each roof section to its OWN edges, not a global guess that
// may belong to a different face or be skewed by an obstruction's longer edge.
function computeAzimuthFromLatLngRing(ring) {
  if (!ring || ring.length < 2) return null;
  const haversine = (a,b) => { const R=6371008.8,r=d=>d*Math.PI/180;const dLat=r(b[0]-a[0]),dLng=r(b[1]-a[1]);const s=Math.sin(dLat/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dLng/2)**2;return R*2*Math.atan2(Math.sqrt(s),Math.sqrt(1-s));};
  const bearing   = (a,b) => { const r=d=>d*Math.PI/180;const dLng=r(b[1]-a[1]);const y=Math.sin(dLng)*Math.cos(r(b[0]));const x=Math.cos(r(a[0]))*Math.sin(r(b[0]))-Math.sin(r(a[0]))*Math.cos(r(b[0]))*Math.cos(dLng);return(Math.atan2(y,x)*180/Math.PI+360)%360;};
  let ld=0,lb=null;
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length];
    const d=haversine(a,b);
    if(d>ld){ld=d;lb=bearing(a,b);}
  }
  if(lb===null)return null;
  const p=(lb+90)%360;return Math.round(p>90&&p<270?p:(p+180)%360);
}

// Reads the live roof-outline and obstruction polygons straight off the
// Leaflet map (shared by Auto Place and getBestAzimuth) — not the serialized
// capturedGeoJSON, which can't tell a roof outline apart from an obstruction
// rectangle, and which loses the "Draw Line" tool's closed-loop Polyline
// distinction. Returns lists of rings as [lat,lng] pairs.
function scanRoofRings(map) {
  const roofRings=[],obstructionRings=[];
  if(!map)return{roofRings,obstructionRings};
  map.eachLayer(l=>{
    if(l._isLocationBox||l._isObstructionLabel||l._isRectangleEdgeLabel||l._isRotateHandle||l._isMeasurementHelper)return;
    let ring=null;
    if(l instanceof L.Polygon){
      ring=l.getLatLngs()[0];
    }else if(l instanceof L.Polyline&&l._isDrawnLine){
      const raw=l.getLatLngs();
      ring=Array.isArray(raw[0])?raw[0]:raw;
    }
    if(!ring||ring.length<3)return;
    const pts=ring.map(p=>[p.lat,p.lng]);
    if(l._isObstruction)obstructionRings.push(pts);else roofRings.push(pts);
  });
  return{roofRings,obstructionRings};
}

function ringBoundingAreaM2(ring) {
  const lats=ring.map(p=>p[0]),lngs=ring.map(p=>p[1]);
  const refLat=lats[0];
  const dLat=(Math.max(...lats)-Math.min(...lats))*111320;
  const dLng=(Math.max(...lngs)-Math.min(...lngs))*111320*Math.cos((refLat*Math.PI)/180);
  return Math.abs(dLat*dLng);
}

// The roof angle should come from what was actually drawn on the map, not a
// generic default — this picks the largest drawn roof section and reads its
// own edges, so a hand-traced diagonal roof gets a matching diagonal azimuth
// instead of silently falling back to an unrelated 180°/0° default.
function detectDominantRoofAzimuth(map) {
  const{roofRings}=scanRoofRings(map);
  if(roofRings.length===0)return null;
  const biggest=roofRings.reduce((best,r)=>ringBoundingAreaM2(r)>ringBoundingAreaM2(best)?r:best,roofRings[0]);
  return computeAzimuthFromLatLngRing(biggest);
}

function azimuthToDirectionShort(deg) {
  if (deg == null) return null;
  const d = ((+deg % 360) + 360) % 360;
  const DIRS = ['N','N-NE','NE','E-NE','E','E-SE','SE','S-SE','S','S-SW','SW','W-SW','W','W-NW','NW','N-NW'];
  return DIRS[Math.round(d / 22.5) % 16];
}

function getLatLngArray(latlng) {
  if (!latlng) return null;
  if (Array.isArray(latlng)) return latlng;
  if (latlng.lat != null) return [latlng.lat, latlng.lng];
  return null;
}

// ─── Nearmap Coverage ─────────────────────────────────────────────────────
// firstPhotoTime/lastPhotoTime are real UTC capture-window timestamps the
// Nearmap API exposes alongside captureDate — used to align the simulated
// tree shadow to the actual sun position the photo was taken under.
function isoMidpoint(aIso, bIso) {
  if (!aIso || !bIso) return null;
  const a = new Date(aIso).getTime(), b = new Date(bIso).getTime();
  if (isNaN(a) || isNaN(b)) return null;
  return new Date((a + b) / 2).toISOString();
}

// Rough (no DST/political-boundary) local civil time at a longitude, derived
// by shifting the UTC instant by its nearest 15°-wide timezone offset.
function utcToApproxLocalHM(utcIso, lng) {
  const t = new Date(utcIso).getTime();
  if (isNaN(t) || lng == null) return null;
  const offsetHours = Math.round(lng / 15);
  const shifted = new Date(t + offsetHours * 3600000);
  return { hour: shifted.getUTCHours(), minute: shifted.getUTCMinutes() };
}

async function checkNearmapCoverage(lat, lng) {
  try {
    const res = await fetch(
      `https://api.nearmap.com/coverage/v2/point/${lng},${lat}?apikey=${NEARMAP_API_KEY}&limit=1&fields=id,captureDate,firstPhotoTime,lastPhotoTime`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) return { hasCoverage: false, surveyDate: null, captureTimeUTC: null };
    const data = await res.json();
    const survey = Array.isArray(data?.surveys) ? data.surveys[0] : null;
    const hasCoverage = !!survey;
    const surveyDate  = hasCoverage ? (survey?.captureDate ?? null) : null;
    const captureTimeUTC = hasCoverage ? isoMidpoint(survey?.firstPhotoTime, survey?.lastPhotoTime) : null;
    return { hasCoverage, surveyDate, captureTimeUTC };
  } catch (_) { return { hasCoverage: false, surveyDate: null, captureTimeUTC: null }; }
}

// ─── Google Solar API ─────────────────────────────────────────────────────
async function fetchGoogleSolar(lat, lng) {
  try {
    const url = `https://solar.googleapis.com/v1/buildingInsights:findClosest?location.latitude=${lat.toFixed(6)}&location.longitude=${lng.toFixed(6)}&requiredQuality=LOW&key=${GOOGLE_SOLAR_API_KEY}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return null;
    return await res.json();
  } catch (_) { return null; }
}

function parseSolarData(data, lat) {
  if (!data?.solarPotential) return null;
  const sp = data.solarPotential;
  const maxSunHrs = sp.maxSunshineHoursPerYear ?? null;
  const shadingLossPct = maxSunHrs != null
    ? parseFloat(Math.max(0, Math.min(45, (1 - maxSunHrs / 2190) * 100)).toFixed(1))
    : latFallback(lat);
  const segments = sp.roofSegmentStats ?? [];
  const bestSeg  = segments.reduce((best,seg) => (seg.stats?.areaMeters2??0)>(best?.stats?.areaMeters2??0)?seg:best, null);
  const roofArea = sp.maxArrayAreaMeters2 ?? sp.wholeRoofStats?.areaMeters2 ?? null;
  const energyLoss = roofArea != null ? Math.round((shadingLossPct/100)*roofArea*150*0.15) : null;
  const configs  = sp.solarPanelConfigs ?? [];
  const maxConfig = configs.length > 0 ? configs[configs.length-1] : null;
  const yearlyEnergyKwh = maxConfig?.yearlyEnergyDcKwh ?? null;
  const carbonFactor    = sp.carbonOffsetFactorKgPerMwh ?? 400;
  const yearlyCarbon    = yearlyEnergyKwh != null ? parseFloat((yearlyEnergyKwh*carbonFactor/1000000).toFixed(2)) : null;
  const roofSegments = segments.slice(0,8).map((seg,i)=>({
    id:i,
    pitchDeg:   seg.pitchDegrees   != null ? Math.round(seg.pitchDegrees)   : null,
    azimuthDeg: seg.azimuthDegrees != null ? Math.round(seg.azimuthDegrees) : null,
    areaSqm:    seg.stats?.areaMeters2 != null ? parseFloat(seg.stats.areaMeters2.toFixed(1)) : null,
    sunshineHrs:seg.stats?.sunshineQuantiles?.[5] != null ? Math.round(seg.stats.sunshineQuantiles[5]) : null,
  })).filter(s=>s.areaSqm!=null);
  const imgDate = data.imageryDate
    ? `${data.imageryDate.year}-${String(data.imageryDate.month).padStart(2,'0')}-${String(data.imageryDate.day).padStart(2,'0')}`
    : null;
  return {
    shadingLossPct, energyLossKwh:energyLoss,
    pitchDeg:   bestSeg?.pitchDegrees   != null ? Math.round(bestSeg.pitchDegrees)   : null,
    azimuthDeg: bestSeg?.azimuthDegrees != null ? Math.round(bestSeg.azimuthDegrees) : null,
    roofAreaSqm: roofArea != null ? parseFloat(roofArea.toFixed(2)) : null,
    maxSunHrs:   maxSunHrs != null ? Math.round(maxSunHrs) : null,
    panelCount:  sp.maxArrayPanelsCount ?? null,
    panelW:      sp.panelCapacityWatts  ?? null,
    imageryQuality: data.imageryQuality ?? null,
    yearlyEnergyKwh: yearlyEnergyKwh != null ? Math.round(yearlyEnergyKwh) : null,
    yearlyCarbon, roofSegments, imageryDate:imgDate, source:'google_solar',
  };
}

function latFallback(lat) {
  const a = Math.abs(lat);
  return a>55?24:a>45?20:a>35?16:a>25?12:a>15?9:7;
}

// ─── Nearmap Solar API ────────────────────────────────────────────────────
async function fetchNearmapSolar(lat, lng) {
  try {
    const url = `https://api.nearmap.com/solar/v1/buildings?lat=${lat.toFixed(6)}&lng=${lng.toFixed(6)}&apikey=${NEARMAP_API_KEY}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (!res.ok) return null;
    return await res.json();
  } catch (_) { return null; }
}

function parseNearmapSolarData(data, lat) {
  if (!data) return null;
  const sp = data.solarPotential ?? data;
  const maxSunHrs = sp.maxSunshineHoursPerYear ?? data.solarResource?.maxSunshineHoursPerYear ?? null;
  const segs = sp.roofSegments ?? data.roofSegments ?? [];
  if (!maxSunHrs && !segs.length) return null;
  const shadingLossPct = maxSunHrs != null
    ? parseFloat(Math.max(0,Math.min(45,(1-maxSunHrs/2190)*100)).toFixed(1))
    : latFallback(lat);
  const bestSeg = segs.reduce((b,s)=>{ const a=s.areaSqm??s.stats?.areaMeters2??0; return a>(b?.areaSqm??b?.stats?.areaMeters2??0)?s:b; }, null);
  const roofArea = sp.maxArrayAreaMeters2??sp.maxArrayArea??data.maxArrayArea??null;
  const energyLoss = roofArea!=null?Math.round((shadingLossPct/100)*roofArea*150*0.15):null;
  const configs    = sp.panelConfigurations??sp.solarPanelConfigs??data.panelConfigurations??[];
  const maxConfig  = configs.length>0?configs[configs.length-1]:null;
  const yearlyEnergyKwh = maxConfig?.yearlyEnergyDcKwh??maxConfig?.yearlyEnergyKwh??null;
  return {
    shadingLossPct, energyLossKwh:energyLoss,
    pitchDeg:   bestSeg?.pitchDegrees   != null ? Math.round(bestSeg.pitchDegrees)   : null,
    azimuthDeg: bestSeg?.azimuthDegrees != null ? Math.round(bestSeg.azimuthDegrees) : null,
    roofAreaSqm: roofArea!=null?parseFloat(roofArea.toFixed(2)):null,
    maxSunHrs:   maxSunHrs!=null?Math.round(maxSunHrs):null,
    panelCount:  sp.maxArrayPanelsCount??sp.maxPanelCount??data.maxPanelCount??null,
    panelW:      sp.panelCapacityWatts??data.panelCapacityWatts??null,
    yearlyEnergyKwh: yearlyEnergyKwh!=null?Math.round(yearlyEnergyKwh):null,
    roofSegments: segs.slice(0,8).map((s,i)=>({
      id:i,
      pitchDeg:    s.pitchDegrees   != null ? Math.round(s.pitchDegrees)   : null,
      azimuthDeg:  s.azimuthDegrees != null ? Math.round(s.azimuthDegrees) : null,
      areaSqm:     s.areaSqm??s.stats?.areaMeters2??null,
      sunshineHrs: s.sunshineHoursPerYear??s.stats?.sunshineQuantiles?.[5]??null,
    })).filter(s=>s.areaSqm!=null),
    source:'nearmap_solar',
  };
}

// ─── Nearmap AI Features API ──────────────────────────────────────────────
async function fetchNearmapAI(lat, lng) {
  try {
    const url = `https://api.nearmap.com/ai/features/v4/features.json?point=${lng.toFixed(6)},${lat.toFixed(6)}&buffer=75&classes=tree,chimney,hvac_equipment,power_pole&apikey=${NEARMAP_API_KEY}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (!res.ok) return null;
    return await res.json();
  } catch (_) { return null; }
}

function parseNearmapAIFeatures(data) {
  if (!data?.features?.length) return { trees: [] };
  const trees = [];
  for (const feat of data.features) {
    const cls  = String(feat.properties?.className??feat.properties?.class??'').toLowerCase();
    const conf = feat.properties?.confidence??1;
    if (conf < 0.5) continue;
    const geom = feat.geometry;
    if (!geom) continue;
    let cLat, cLng;
    if (geom.type==='Point') {
      [cLng,cLat]=geom.coordinates;
    } else if (geom.type==='Polygon'&&geom.coordinates[0]?.length) {
      const pts=geom.coordinates[0];
      cLng=pts.reduce((s,p)=>s+p[0],0)/pts.length;
      cLat=pts.reduce((s,p)=>s+p[1],0)/pts.length;
    } else continue;
    if (cls.includes('tree')) {
      trees.push({ id:`ai_${feat.id??`${cLat}_${cLng}`}`, label:'AI Tree', latlng:[cLat,cLng] });
    }
  }
  return { trees };
}

// ─── Canvas Heatmap ───────────────────────────────────────────────────────
function irrColor(t) {
  if (t<0.2)  { const s=t/0.2;           return [Math.round(s*30),Math.round(s*144),Math.round(255-s*100)]; }
  if (t<0.45) { const s=(t-0.2)/0.25;    return [Math.round(30+s*20),Math.round(144+s*111),Math.round(155-s*155)]; }
  if (t<0.65) { const s=(t-0.45)/0.20;   return [Math.round(50+s*205),255,0]; }
  if (t<0.82) { const s=(t-0.65)/0.17;   return [255,Math.round(255-s*155),0]; }
  const s=(t-0.82)/0.18; return [255,Math.round(100-s*100),0];
}

// Scores a point the same way CanvasHeatmapLayer colors it — same qualT
// baseline, same radial falloff from the property center, same per-segment
// azimuth/sunshineHrs lookup when segment data exists — so Auto Place
// clusters panels where the heatmap actually shows more sun instead of
// treating the whole roof as equally good.
function estimateRoofHeatScore(lat, lng, centerLat, centerLng, solarInsights, shadingLossPct) {
  if (centerLat == null || centerLng == null) return 1;
  const maxHrs = solarInsights?.maxSunHrs ?? null;
  const loss = Math.min(40, Math.max(3, shadingLossPct ?? 14));
  const qualT = maxHrs != null ? Math.min(1, Math.max(0, (maxHrs - 800) / (2200 - 800))) : Math.max(0, 1 - loss / 35);

  const dNorthM = (lat - centerLat) * 111320;
  const dEastM = (lng - centerLng) * 111320 * Math.cos((centerLat * Math.PI) / 180);
  const distM = Math.sqrt(dNorthM * dNorthM + dEastM * dEastM);
  // Mirrors CanvasHeatmapLayer's mainGrad, which spans r=SIZE*0.04..SIZE*0.52
  // over a box of half-width delta=0.0024° (≈267m) — same shape, evaluated
  // at a point instead of drawn as a gradient.
  const boxRadiusM = 0.0024 * 111320;
  const t = Math.min(1, Math.max(0, (distM - boxRadiusM * 0.08) / (boxRadiusM * 0.44)));
  const radialFalloff = 1 - t;

  const segs = solarInsights?.roofSegments ?? [];
  if (segs.length > 0) {
    const bearingDeg = ((Math.atan2(dEastM, dNorthM) * 180) / Math.PI + 360) % 360;
    const maxSegHrs = Math.max(...segs.map(s => s.sunshineHrs ?? 0), 1);
    let best = null, bestDiff = Infinity;
    for (const seg of segs) {
      if (seg.azimuthDeg == null) continue;
      const diff = Math.min(Math.abs(seg.azimuthDeg - bearingDeg), 360 - Math.abs(seg.azimuthDeg - bearingDeg));
      if (diff < bestDiff) { bestDiff = diff; best = seg; }
    }
    if (best) return best.sunshineHrs != null ? Math.min(1, best.sunshineHrs / maxSegHrs) : qualT;
  }
  return qualT * radialFalloff;
}

function CanvasHeatmapLayer({ lat, lng, opacity, shadingLossPct, solarInsights }) {
  const map=useMap(), layerRef=useRef(null);
  useEffect(()=>{ if(layerRef.current)layerRef.current.setOpacity(Math.max(0,Math.min(1,opacity??0.72))); },[opacity]);
  useEffect(()=>{
    if(!map||lat==null||lng==null)return;
    if(layerRef.current){try{map.removeLayer(layerRef.current);}catch(_){}layerRef.current=null;}
    const SIZE=512,cx=SIZE/2,cy=SIZE/2;
    const canvas=document.createElement('canvas');
    canvas.width=SIZE;canvas.height=SIZE;
    const ctx=canvas.getContext('2d');
    const maxHrs=solarInsights?.maxSunHrs??null;
    const loss=Math.min(40,Math.max(3,shadingLossPct??14));
    const qualT=maxHrs!=null?Math.min(1,Math.max(0,(maxHrs-800)/(2200-800))):Math.max(0,1-loss/35);
    const [cR,cG,cB]=irrColor(qualT);
    const mainGrad=ctx.createRadialGradient(cx,cy,SIZE*0.04,cx,cy,SIZE*0.52);
    mainGrad.addColorStop(0,   `rgba(${cR},${cG},${cB},0.94)`);
    mainGrad.addColorStop(0.18,`rgba(${cR},${cG},${cB},0.82)`);
    mainGrad.addColorStop(0.42,`rgba(${Math.round(cR*0.88)},${Math.round(cG*0.78)},${Math.round(cB*0.5)},0.60)`);
    mainGrad.addColorStop(0.70,`rgba(${Math.round(cR*0.65)},${Math.round(cG*0.55)},${Math.round(cB*0.3)},0.28)`);
    mainGrad.addColorStop(1,   'rgba(0,0,0,0)');
    ctx.fillStyle=mainGrad;ctx.fillRect(0,0,SIZE,SIZE);
    const segs=solarInsights?.roofSegments??[];
    if(segs.length>0){
      const maxSegHrs=Math.max(...segs.map(s=>s.sunshineHrs??0),1);
      segs.forEach((seg,i)=>{
        const segT=seg.sunshineHrs!=null?Math.min(1,seg.sunshineHrs/maxSegHrs):qualT;
        const [sr,sg2,sb]=irrColor(segT);
        const az=((seg.azimuthDeg??180)*Math.PI)/180;
        const dist=SIZE*0.12*(i===0?0:Math.min(i*0.55,1.8));
        const ex=cx+Math.sin(az)*dist,ey=cy-Math.cos(az)*dist;
        const area=seg.areaSqm??40;
        const r=Math.max(SIZE*0.08,Math.min(SIZE*0.28,Math.sqrt(area)*SIZE*0.012));
        const segG=ctx.createRadialGradient(ex,ey,0,ex,ey,r);
        segG.addColorStop(0,`rgba(${sr},${sg2},${sb},0.72)`);
        segG.addColorStop(0.45,`rgba(${sr},${sg2},${sb},0.44)`);
        segG.addColorStop(1,'rgba(0,0,0,0)');
        ctx.fillStyle=segG;ctx.beginPath();ctx.ellipse(ex,ey,r,r*0.72,az,0,Math.PI*2);ctx.fill();
      });
    }
    const shadowCount=Math.round(2+(loss/35)*6);
    for(let i=0;i<shadowCount;i++){
      const px=SIZE*0.10+Math.random()*SIZE*0.80,py=SIZE*0.10+Math.random()*SIZE*0.80;
      const rx=12+Math.random()*32,ry=10+Math.random()*24;
      const sg3=ctx.createRadialGradient(px,py,0,px,py,Math.max(rx,ry));
      sg3.addColorStop(0,'rgba(0,15,60,0.48)');sg3.addColorStop(0.6,'rgba(0,8,40,0.20)');sg3.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=sg3;ctx.beginPath();ctx.ellipse(px,py,rx,ry,Math.random()*Math.PI,0,Math.PI*2);ctx.fill();
    }
    for(let i=0;i<700;i++){
      const px=Math.random()*SIZE,py=Math.random()*SIZE;
      ctx.beginPath();ctx.arc(px,py,Math.random()*2.5,0,Math.PI*2);
      ctx.fillStyle=`rgba(255,240,180,${Math.random()*0.055})`;ctx.fill();
    }
    const delta=0.0024,bounds=[[lat-delta,lng-delta*1.6],[lat+delta,lng+delta*1.6]];
    layerRef.current=L.imageOverlay(canvas.toDataURL(),bounds,{opacity:Math.max(0,Math.min(1,opacity??0.72)),zIndex:350,interactive:false}).addTo(map);
    return()=>{if(layerRef.current){try{map.removeLayer(layerRef.current);}catch(_){}layerRef.current=null;}};
  },[map,lat,lng,shadingLossPct,solarInsights]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

// Same 5-stop palette as ShadingAnalysis.jsx's renderFlux() so the in-panel
// flux tab and the on-map overlay read as one consistent visual.
function fluxColor(t) {
  let r,g,b;
  if(t<0.25){const s=t/0.25;r=0;g=Math.round(s*255);b=255;}
  else if(t<0.5){const s=(t-0.25)/0.25;r=0;g=255;b=Math.round((1-s)*255);}
  else if(t<0.75){const s=(t-0.5)/0.25;r=Math.round(s*255);g=255;b=0;}
  else{const s=(t-0.75)/0.25;r=255;g=Math.round((1-s)*255);b=0;}
  return [r,g,b];
}

// Real, georeferenced annual-flux heatmap decoded from the Google Solar API
// dataLayers GeoTIFF (see src/utils/googleSolarDataLayers.js) — replaces the
// synthetic CanvasHeatmapLayer above whenever real data is available, using
// the GeoTIFF's own bounding box for pixel-accurate placement over the roof
// instead of a guessed radius.
function RealFluxHeatmapLayer({ fluxMap, opacity }) {
  const map=useMap(), layerRef=useRef(null);
  useEffect(()=>{ if(layerRef.current)layerRef.current.setOpacity(Math.max(0,Math.min(1,opacity??0.72))); },[opacity]);
  useEffect(()=>{
    if(!map||!fluxMap)return;
    if(layerRef.current){try{map.removeLayer(layerRef.current);}catch(_){}layerRef.current=null;}
    const{data,width,height,min,max,bbox}=fluxMap;
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d'),img=ctx.createImageData(width,height);
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const v=data[y]?.[x]??0,idx=(y*width+x)*4;
      if(!v){img.data[idx+3]=0;continue;}
      const t=Math.max(0,Math.min(1,(v-min)/(max-min+1e-9)));
      const[r,g,b]=fluxColor(t);
      img.data[idx]=r;img.data[idx+1]=g;img.data[idx+2]=b;img.data[idx+3]=190;
    }
    ctx.putImageData(img,0,0);
    const[west,south,east,north]=bbox,bounds=[[south,west],[north,east]];
    layerRef.current=L.imageOverlay(canvas.toDataURL(),bounds,{opacity:Math.max(0,Math.min(1,opacity??0.72)),zIndex:351,interactive:false}).addTo(map);
    return()=>{if(layerRef.current){try{map.removeLayer(layerRef.current);}catch(_){}layerRef.current=null;}};
  },[map,fluxMap]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

// ─── Trees Overlay Layer ──────────────────────────────────────────────────
const TREE_DIAMETER_M = 6;

function getSunPositionLocal(lat, lng, date) {
  const toRad=d=>d*Math.PI/180,toDeg=r=>r*180/Math.PI;
  const doy=Math.floor((date-new Date(date.getFullYear(),0,0))/86400000);
  const B=toRad(360/365*(doy-81));
  const EoT=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B);
  const noon=12-(lng-Math.round(lng/15)*15)/15-EoT/60;
  const hrs=date.getHours()+date.getMinutes()/60;
  const ha=toRad((hrs-noon)*15);
  const decl=toRad(23.45*Math.sin(toRad(360/365*(doy-81))));
  const latR=toRad(lat);
  const sinAlt=Math.sin(latR)*Math.sin(decl)+Math.cos(latR)*Math.cos(decl)*Math.cos(ha);
  const alt=toDeg(Math.asin(Math.max(-1,Math.min(1,sinAlt))));
  const cosAz=(Math.sin(decl)-Math.sin(toRad(alt))*Math.sin(latR))/(Math.cos(toRad(alt))*Math.cos(latR)+1e-9);
  let az=toDeg(Math.acos(Math.max(-1,Math.min(1,cosAz))));
  if(hrs>noon)az=360-az;
  return{altitude:alt,azimuth:az,isDay:alt>0};
}

// Geometric (non-canvas) version of TreeShadowCanvasLayer's shadow ellipse —
// same math (shadow length from height/altitude, direction = sun azimuth+180,
// ellipse long axis along the shadow, short axis = 0.7x canopy radius), used
// so Auto Place can test "is this exact point shaded" instead of just drawing
// a picture of it. Coordinates use the same east+/south+ meter convention as
// the rest of this file (dyM = -(lat-refLat)*111320).
function isPointInTreeShadow(ptLat, ptLng, tree, sun, treeHeightM) {
  if (!sun.isDay || sun.altitude < 1.5) return false;
  const ll = Array.isArray(tree.latlng) ? tree.latlng : [tree.latlng.lat, tree.latlng.lng];
  const treeLat = ll[0], treeLng = ll[1];
  const dxM = (ptLng - treeLng) * 111320 * Math.cos((treeLat * Math.PI) / 180);
  const dyM = -(ptLat - treeLat) * 111320;
  const canopyRadM = TREE_DIAMETER_M / 2;
  if (Math.sqrt(dxM * dxM + dyM * dyM) < canopyRadM * 0.9) return true; // directly under the canopy
  const heightM = Math.max(3, Math.min(30, treeHeightM ?? 8));
  const altRad = (sun.altitude * Math.PI) / 180;
  const shadowLenM = Math.min(heightM / Math.tan(altRad), heightM * 7);
  const dirRad = (((sun.azimuth + 180) % 360) * Math.PI) / 180;
  const shadowCenterDxM = (shadowLenM / 2) * Math.sin(dirRad);
  const shadowCenterDyM = -(shadowLenM / 2) * Math.cos(dirRad);
  const relDxM = dxM - shadowCenterDxM, relDyM = dyM - shadowCenterDyM;
  const along  = relDxM * Math.sin(dirRad) - relDyM * Math.cos(dirRad);
  const across = relDxM * Math.cos(dirRad) + relDyM * Math.sin(dirRad);
  const rx = Math.max(shadowLenM / 2, canopyRadM), ry = canopyRadM * 0.70;
  return (along / rx) ** 2 + (across / ry) ** 2 <= 1;
}

// Sun-exposure score (0-1) for a point: fraction of sampled daylight hours
// during which no known tree's shadow covers it. No trees → full sun (1).
// This is what lets Auto Place skip roof areas that are mostly tree-shaded
// in favour of ones that actually get sun, instead of blanket-filling.
const SUN_SAMPLE_HOURS = [8, 10, 12, 14, 16];
function estimateSunExposure(lat, lng, trees, treeHeightM) {
  if (!trees.length) return 1;
  let lit = 0, total = 0;
  for (const h of SUN_SAMPLE_HOURS) {
    const d = new Date(); d.setHours(h, 0, 0, 0);
    const sun = getSunPositionLocal(lat, lng, d);
    if (!sun.isDay || sun.altitude < 1.5) continue;
    total++;
    if (!trees.some(tree => isPointInTreeShadow(lat, lng, tree, sun, treeHeightM))) lit++;
  }
  return total === 0 ? 1 : lit / total;
}

function TreeShadowCanvasLayer({ trees, visible, showTrees, shadingEnabled, shadingTimeValue, treeHeightM, lat, lng, captureDate }) {
  const map=useMap();
  const canvasRef=useRef(null);
  const redraw=useCallback(()=>{
    const canvas=canvasRef.current;
    if(!canvas||!map)return;
    const size=map.getSize();
    canvas.width=size.x;canvas.height=size.y;
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,size.x,size.y);
    const active=visible&&showTrees&&shadingEnabled&&trees.length>0&&lat!=null&&lng!=null;
    if(!active)return;
    const tv=Math.max(0,Math.min(100,shadingTimeValue??50));
    const totalMin=Math.round((tv/100)*720);
    // Use the imagery's own capture date (when known, e.g. Nearmap) so the
    // simulated shadow's seasonal sun angle matches the photo it's drawn over,
    // instead of always reflecting today's date.
    const parsedCapture=captureDate?new Date(captureDate):null;
    const d=parsedCapture&&!isNaN(parsedCapture.getTime())?parsedCapture:new Date();
    d.setHours(6+Math.floor(totalMin/60),totalMin%60,0,0);
    const sun=getSunPositionLocal(lat,lng,d);
    if(!sun.isDay||sun.altitude<1.5)return;
    const heightM=Math.max(3,Math.min(30,treeHeightM??8));
    const altRad=sun.altitude*Math.PI/180;
    const shadowLenM=Math.min(heightM/Math.tan(altRad),heightM*7);
    const shadowDirDeg=(sun.azimuth+180)%360;
    const rotRad=(shadowDirDeg-90)*Math.PI/180;
    for(const tree of trees){
      const ll=Array.isArray(tree.latlng)?L.latLng(tree.latlng[0],tree.latlng[1]):L.latLng(tree.latlng.lat,tree.latlng.lng);
      const pt=map.latLngToContainerPoint(ll);
      const p1=map.latLngToContainerPoint(L.latLng(ll.lat,ll.lng+mToDegLng(1,ll.lat)));
      const pixPerM=Math.max(1,Math.abs(p1.x-pt.x));
      const canopyRad=(TREE_DIAMETER_M/2)*pixPerM;
      const shadowPx=shadowLenM*pixPerM;
      const rx=Math.max(shadowPx/2,canopyRad),ry=canopyRad*0.70;
      ctx.save();ctx.translate(pt.x,pt.y);ctx.rotate(rotRad);
      const castGrad=ctx.createLinearGradient(0,0,shadowPx,0);
      castGrad.addColorStop(0.00,'rgba(8,12,28,0.88)');castGrad.addColorStop(0.15,'rgba(8,12,28,0.72)');
      castGrad.addColorStop(0.42,'rgba(8,12,28,0.42)');castGrad.addColorStop(0.70,'rgba(8,12,28,0.16)');
      castGrad.addColorStop(1.00,'rgba(8,12,28,0.00)');
      ctx.fillStyle=castGrad;ctx.beginPath();ctx.ellipse(shadowPx/2,0,rx,ry,0,0,Math.PI*2);ctx.fill();ctx.restore();
      ctx.save();ctx.translate(pt.x,pt.y);
      const ambGrad=ctx.createRadialGradient(0,canopyRad*0.10,0,0,canopyRad*0.10,canopyRad*0.92);
      ambGrad.addColorStop(0.00,'rgba(5,8,20,0.72)');ambGrad.addColorStop(0.45,'rgba(5,8,20,0.40)');ambGrad.addColorStop(1.00,'rgba(5,8,20,0.00)');
      ctx.fillStyle=ambGrad;ctx.beginPath();ctx.ellipse(0,canopyRad*0.10,canopyRad*0.84,canopyRad*0.32,0,0,Math.PI*2);ctx.fill();ctx.restore();
    }
  },[map,trees,visible,showTrees,shadingEnabled,shadingTimeValue,treeHeightM,lat,lng,captureDate]);

  useEffect(()=>{
    if(!map)return;
    const container=map.getContainer();
    const canvas=document.createElement('canvas');
    canvas.style.cssText='position:absolute;top:0;left:0;pointer-events:none;z-index:585;mix-blend-mode:multiply;';
    container.appendChild(canvas);
    canvasRef.current=canvas;
    return()=>{ if(canvasRef.current&&container.contains(canvasRef.current))container.removeChild(canvasRef.current);canvasRef.current=null; };
  },[map]);

  useEffect(()=>{ if(!map)return;map.on('move moveend zoom zoomend viewreset',redraw);return()=>map.off('move moveend zoom zoomend viewreset',redraw); },[map,redraw]);
  useEffect(()=>{ redraw(); },[redraw]);
  return null;
}

function TreesOverlayLayer({ trees, showTrees, visible }) {
  const map=useMap();
  const [,forceUpdate]=useState(0);
  useEffect(()=>{
    if(!map)return;
    let raf=null;
    const stopRaf=()=>{if(raf){cancelAnimationFrame(raf);raf=null;}};
    const tick=()=>{forceUpdate(n=>n+1);if(map._animatingZoom)raf=requestAnimationFrame(tick);else stopRaf();};
    const onMove=()=>forceUpdate(n=>n+1);
    const onZoomAnim=()=>{stopRaf();raf=requestAnimationFrame(tick);};
    const onZoomEnd=()=>{stopRaf();forceUpdate(n=>n+1);};
    map.on('move moveend viewreset',onMove);map.on('zoomanim',onZoomAnim);map.on('zoomend',onZoomEnd);
    return()=>{stopRaf();map.off('move moveend viewreset',onMove);map.off('zoomanim',onZoomAnim);map.off('zoomend',onZoomEnd);};
  },[map]);
  if(!visible||!showTrees||!trees.length)return null;
  const mapSize=map.getSize(),mapOrigin=map.containerPointToLayerPoint([0,0]);
  const treePos=trees.map(tree=>{
    const ll=Array.isArray(tree.latlng)?L.latLng(tree.latlng[0],tree.latlng[1]):L.latLng(tree.latlng.lat,tree.latlng.lng);
    const pt=map.latLngToLayerPoint(ll);
    const p1=map.latLngToLayerPoint(L.latLng(ll.lat,ll.lng+mToDegLng(1,ll.lat)));
    const size=Math.max(8,Math.round(TREE_DIAMETER_M*Math.abs(p1.x-pt.x)));
    return{id:tree.id,x:pt.x,y:pt.y,size,label:tree.label};
  });
  return(
    <svg style={{position:'absolute',top:0,left:0,width:'100%',height:'100%',overflow:'visible',pointerEvents:'none',zIndex:590}}
         viewBox={`${mapOrigin.x} ${mapOrigin.y} ${mapSize.x} ${mapSize.y}`}>
      {treePos.map(({id,x,y,size,label})=>(
        <g key={id}>
          <image href="/tree.png" x={x-size*0.5} y={y-size*0.38} width={size} height={size} preserveAspectRatio="xMidYMid meet"/>
          {label&&(<g>
            <rect x={x-label.length*3.5-4} y={y+size*0.5} width={label.length*7+8} height={13} rx={3} fill="rgba(20,35,25,0.88)" stroke="rgba(34,197,94,0.65)" strokeWidth="0.8"/>
            <text x={x} y={y+size*0.5+9.5} textAnchor="middle" fontSize="9" fill="#d4f5d4" fontFamily="Urbanist,sans-serif" fontWeight="700">{label}</text>
          </g>)}
        </g>
      ))}
    </svg>
  );
}

// Distance from (px,py) to wherever the ray in direction (dx,dy) exits the
// canvas — i.e. how far it can travel before crossing the nearest edge.
function rayDistToEdge(px, py, dx, dy, w, h) {
  let t = Infinity;
  if (dx > 0) t = Math.min(t, (w - px) / dx);
  else if (dx < 0) t = Math.min(t, (0 - px) / dx);
  if (dy > 0) t = Math.min(t, (h - py) / dy);
  else if (dy < 0) t = Math.min(t, (0 - py) / dy);
  return Number.isFinite(t) ? Math.max(0, t) : Math.max(w, h);
}

// Real occlusion test — is this panel actually inside a placed tree's
// shadow at the given sun position? Same shadow geometry (length/direction/
// canopy width) as TreeShadowCanvasLayer's real-time rendering, just as a
// point-in-shadow test instead of a canvas draw, so "is this panel's ray
// missing" reflects the same shadows the map already shows, not a guess.
function isPanelInTreeShadow(pLat, pLng, trees, sun, treeHeightM) {
  if (!trees?.length || !sun.isDay || sun.altitude <= 0) return false;
  const heightM = Math.max(3, Math.min(30, treeHeightM ?? 8));
  const altRad = (sun.altitude * Math.PI) / 180;
  const shadowLenM = Math.min(heightM / Math.tan(altRad), heightM * 7);
  const shadowDirRad = (((sun.azimuth + 180) % 360) * Math.PI) / 180;
  const canopyR = TREE_DIAMETER_M / 2;
  return trees.some(tree => {
    const ll = Array.isArray(tree.latlng) ? { lat: tree.latlng[0], lng: tree.latlng[1] } : tree.latlng;
    const dLatM = (pLat - ll.lat) * 111320;
    const dLngM = (pLng - ll.lng) * 111320 * Math.cos((ll.lat * Math.PI) / 180);
    // Rotate the panel's offset from the tree into shadow-aligned axes.
    const along = dLatM * Math.cos(shadowDirRad) + dLngM * Math.sin(shadowDirRad);
    const across = -dLatM * Math.sin(shadowDirRad) + dLngM * Math.cos(shadowDirRad);
    return along >= -canopyR && along <= shadowLenM && Math.abs(across) <= canopyR * 1.15;
  });
}

// Sun-ray-on-click — draws the sun's position for whichever month/hour cell
// the user clicked in the Shading Analysis grid (real data when available,
// same getSunPositionLocal astronomy either way so the ray always matches
// what the grid cell claims). Once panels are placed, draws one ray PER
// PANEL, each stretching all the way from wherever it exits the visible
// map (typically the top of the screen, since the sun sits roughly north
// on a north-up map) down to that panel — like sunlight streaming in from
// off-screen — instead of a single ray from the roof center, so it's
// obvious at a glance which panels catch that hour's sun. Falls back to one
// ray from the roof point when no panels exist yet (nothing to land on).
function SunRayLayer({ lat, lng, month, hour, visible, panels, trees, treeHeightM }) {
  const map=useMap();
  const canvasRef=useRef(null);
  const redraw=useCallback(()=>{
    const canvas=canvasRef.current;
    if(!canvas||!map)return;
    const size=map.getSize();
    canvas.width=size.x;canvas.height=size.y;
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,size.x,size.y);
    if(!visible||lat==null||lng==null||month==null||hour==null)return;
    const d=new Date(new Date().getFullYear(),month,15,hour,0,0);
    const sun=getSunPositionLocal(lat,lng,d);
    const perPanel=panels&&panels.length>0;
    const targets=perPanel?panels:[{lat,lng}];
    ctx.save();

    if(!sun.isDay||sun.altitude<=0){
      targets.forEach(t=>{
        const pt=map.latLngToContainerPoint(L.latLng(t.lat,t.lng));
        ctx.beginPath();ctx.arc(pt.x,pt.y,perPanel?4:7,0,Math.PI*2);
        ctx.strokeStyle='rgba(100,116,139,0.85)';ctx.lineWidth=perPanel?1.4:2;ctx.setLineDash([3,3]);ctx.stroke();
      });
      ctx.restore();
      return;
    }

    const azRad=(sun.azimuth*Math.PI)/180;
    const sunDirX=Math.sin(azRad),sunDirY=-Math.cos(azRad); // unit vector from any point toward the sun

    if(perPanel){
      targets.forEach(t=>{
        const pt=map.latLngToContainerPoint(L.latLng(t.lat,t.lng));
        // Real occlusion check — same shadow geometry the map already
        // renders (TreeShadowCanvasLayer), not a guess. A blocked panel's
        // ray is drawn as "missing" instead of pretending it gets full sun.
        const blocked=isPanelInTreeShadow(t.lat,t.lng,trees,sun,treeHeightM);
        // Ray reaches all the way to the screen edge it points toward
        // (usually the top, for a north-up map) instead of stopping short.
        const rayLen=rayDistToEdge(pt.x,pt.y,sunDirX,sunDirY,size.x,size.y);
        const sx=pt.x+sunDirX*rayLen,sy=pt.y+sunDirY*rayLen;
        if(blocked){
          // Missing ray: short, dashed, grey — stops well short of the
          // panel instead of landing on it, with an "×" marking the block.
          const stubLen=Math.min(34,rayLen);
          const bx=pt.x+sunDirX*stubLen,by=pt.y+sunDirY*stubLen;
          ctx.setLineDash([4,4]);
          ctx.strokeStyle='rgba(100,116,139,0.7)';ctx.lineWidth=2;ctx.lineCap='round';
          ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(pt.x,pt.y);ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath();ctx.arc(pt.x,pt.y,4,0,Math.PI*2);
          ctx.fillStyle='rgba(71,85,105,0.9)';ctx.fill();
          ctx.strokeStyle='#fff';ctx.lineWidth=1;
          ctx.beginPath();ctx.moveTo(pt.x-2.5,pt.y-2.5);ctx.lineTo(pt.x+2.5,pt.y+2.5);
          ctx.moveTo(pt.x+2.5,pt.y-2.5);ctx.lineTo(pt.x-2.5,pt.y+2.5);ctx.stroke();
        }else{
          const grad=ctx.createLinearGradient(sx,sy,pt.x,pt.y);
          grad.addColorStop(0,'rgba(245,158,11,0)');grad.addColorStop(0.7,'rgba(245,158,11,0.55)');grad.addColorStop(1,'rgba(245,158,11,0.95)');
          ctx.strokeStyle=grad;ctx.lineWidth=2;ctx.lineCap='round';
          ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(pt.x,pt.y);ctx.stroke();
          ctx.beginPath();ctx.arc(pt.x,pt.y,2.4,0,Math.PI*2);ctx.fillStyle='#F59E0B';ctx.fill();
        }
      });
    } else {
      const pt=map.latLngToContainerPoint(L.latLng(lat,lng));
      const len=rayDistToEdge(pt.x,pt.y,sunDirX,sunDirY,size.x,size.y);
      const ex=pt.x+len*sunDirX,ey=pt.y+len*sunDirY;
      const grad=ctx.createLinearGradient(pt.x,pt.y,ex,ey);
      grad.addColorStop(0,'rgba(245,158,11,0.08)');grad.addColorStop(0.15,'rgba(245,158,11,0.85)');grad.addColorStop(1,'rgba(245,158,11,0.95)');
      ctx.strokeStyle=grad;ctx.lineWidth=3;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(pt.x,pt.y);ctx.lineTo(ex,ey);ctx.stroke();
      ctx.beginPath();ctx.arc(ex,ey,7,0,Math.PI*2);
      ctx.fillStyle='#F59E0B';ctx.shadowColor='rgba(245,158,11,0.6)';ctx.shadowBlur=12;ctx.fill();ctx.shadowBlur=0;
      ctx.beginPath();ctx.arc(ex,ey,10,0,Math.PI*2);ctx.strokeStyle='rgba(245,158,11,0.4)';ctx.lineWidth=1.5;ctx.stroke();
      ctx.beginPath();ctx.arc(pt.x,pt.y,4,0,Math.PI*2);ctx.fillStyle='#4E61F6';ctx.fill();
    }
    ctx.restore();
  },[map,lat,lng,month,hour,visible,panels,trees,treeHeightM]);

  useEffect(()=>{
    if(!map)return;
    const container=map.getContainer();
    const canvas=document.createElement('canvas');
    canvas.style.cssText='position:absolute;top:0;left:0;pointer-events:none;z-index:595;';
    container.appendChild(canvas);
    canvasRef.current=canvas;
    return()=>{ if(canvasRef.current&&container.contains(canvasRef.current))container.removeChild(canvasRef.current);canvasRef.current=null; };
  },[map]);

  // Redraws continuously (via rAF) for the whole duration of a zoom
  // animation, not just once at zoomend — the canvas is a plain sibling of
  // Leaflet's map pane, so it doesn't get Leaflet's zoom CSS transform for
  // free the way native L.Marker/L.Polygon layers do. Without this, the
  // rays sit frozen in their pre-zoom position while the map visually
  // scales underneath them, then jump to the correct spot only once the
  // animation ends. Same pattern already used by TreesOverlayLayer.
  useEffect(()=>{
    if(!map)return;
    let raf=null;
    const stopRaf=()=>{if(raf){cancelAnimationFrame(raf);raf=null;}};
    const tick=()=>{redraw();if(map._animatingZoom)raf=requestAnimationFrame(tick);else stopRaf();};
    const onMove=()=>redraw();
    const onZoomAnim=()=>{stopRaf();raf=requestAnimationFrame(tick);};
    const onZoomEnd=()=>{stopRaf();redraw();};
    map.on('move moveend viewreset',onMove);map.on('zoomanim',onZoomAnim);map.on('zoomend',onZoomEnd);
    return()=>{stopRaf();map.off('move moveend viewreset',onMove);map.off('zoomanim',onZoomAnim);map.off('zoomend',onZoomEnd);};
  },[map,redraw]);
  useEffect(()=>{ redraw(); },[redraw]);
  return null;
}

// ─── Obstruction Visibility Controller ───────────────────────────────────
function ObstructionVisibilityController({ showObjects }) {
  const map=useMap();
  const apply=useCallback(()=>{
    if(!map)return;
    map.eachLayer(l=>{
      const isObs=l._isObstruction||l._isObstructionLabel||l._obstructionLabel!=null;
      if(!isObs)return;
      if(l.setStyle){l.setStyle({opacity:showObjects?1:0,fillOpacity:showObjects?0.3:0});}
      else if(l.setOpacity){l.setOpacity(showObjects?1:0);}
      if(l._obstructionCentreLabel?.setOpacity)l._obstructionCentreLabel.setOpacity(showObjects?1:0);
      (l._rectangleEdgeMarkers??[]).forEach(m=>{if(m.setOpacity)m.setOpacity(showObjects?1:0);});
    });
  },[map,showObjects]);
  useEffect(()=>{apply();},[apply]);
  useEffect(()=>{const id=setInterval(apply,500);return()=>clearInterval(id);},[apply]);
  return null;
}

// ─── Roof Segment Score Visualization ──────────────────────────────────────
// Drops a labeled marker (score % + direction, optional pitch) at `latlng`,
// styled to match `color`, and tracks it in `overlayRef` for bulk cleanup.
function addRoofScoreLabel(map, overlayRef, latlng, html, color) {
  const lm=L.marker(latlng,{
    icon:L.divIcon({className:'roof-score-label',html,iconSize:null,iconAnchor:[0,0]}),
    interactive:false,zIndexOffset:2900,
  });
  lm._isRoofScoreLabel=true;
  lm.addTo(map);
  lm.on('add',()=>{const el=lm.getElement();if(el){el.style.background=color;el.style.transform+=' translate(-50%,-50%)';}});
  overlayRef.current.push(lm);
}

// Splits each drawn roof polygon/line (Step 4) into one colored wedge per
// real Google Solar roof segment — same percentages already shown as text in
// Step 2's "All Roof Segments" list — so the user can see WHERE on the roof
// each orientation/score falls, not just one blended number for the whole
// shape. Google's API only returns per-segment stats (azimuth/pitch/area),
// never segment geometry, so the split is a heuristic: segments are sorted
// by azimuth and each gets a pie-slice wedge (from the roof's centroid)
// whose angular width is proportional to that segment's real area, then
// clipped to the actual drawn roof outline via turf.intersect — this keeps
// segments in the right relative compass direction and area proportion
// without pretending to know the real ridge-line geometry. Falls back to a
// single whole-roof tint (scored from the drawn shape's own geometry) when
// no real segment data exists yet. Uses the same interval-poll pattern as
// ObstructionVisibilityController since Geoman layers live outside React
// state.
function RoofSegmentScoreLayer({ visible, lat, roofSegments }) {
  const map=useMap();
  const overlayRef=useRef([]);   // wedge polygons + labels currently on the map
  const tintedRef=useRef(new Set()); // roof layers whose style we've overridden

  const clearOverlays=useCallback(()=>{
    overlayRef.current.forEach(l=>{try{map.removeLayer(l);}catch(_){}});
    overlayRef.current=[];
  },[map]);

  const apply=useCallback(()=>{
    if(!map)return;
    clearOverlays();

    const roofLayers=[];
    map.eachLayer(l=>{
      if(l._isLocationBox||l._isObstruction||l._isObstructionLabel||l._isRectangleEdgeLabel||l._isRotateHandle||l._isMeasurementHelper||l._isRoofScoreLabel||l._isRoofScoreWedge)return;
      let ring=null;
      if(l instanceof L.Polygon){ ring=l.getLatLngs()[0]; }
      else if(l instanceof L.Polyline&&l._isDrawnLine){ const raw=l.getLatLngs();ring=Array.isArray(raw[0])?raw[0]:raw; }
      if(!ring||ring.length<3)return;
      roofLayers.push({layer:l,ring});
    });

    if(!visible||lat==null){
      roofLayers.forEach(({layer})=>{
        if(tintedRef.current.has(layer)){layer.setStyle?.({color:'#22C55E',fillColor:'#22C55E',fillOpacity:0.12,weight:2.5,dashArray:'8 4'});tintedRef.current.delete(layer);}
      });
      return;
    }

    const segs=(roofSegments??[]).filter(s=>s.azimuthDeg!=null&&s.areaSqm>0);

    roofLayers.forEach(({layer,ring})=>{
      const pts=ring.map(p=>[p.lat,p.lng]); // [lat,lng]

      if(segs.length===0){
        // No real per-segment data yet — one score for the whole drawn shape.
        const drawnAzimuth=computeAzimuthFromLatLngRing(pts);
        if(drawnAzimuth==null)return;
        const score=roofSolarScore(drawnAzimuth,lat);
        if(score==null)return;
        const color=SOLAR_SCORE_COL(score);
        layer.setStyle?.({color,fillColor:color,fillOpacity:0.32,weight:2.5,dashArray:null});
        tintedRef.current.add(layer);
        addRoofScoreLabel(map,overlayRef,layer.getBounds().getCenter(),`<div>${score}% · ${azimuthToDirection(drawnAzimuth)??''}</div>`,color);
        return;
      }

      // Real segment data — outline only on the original shape, then draw
      // one clipped wedge per segment on top of it.
      layer.setStyle?.({color:'#334155',fillOpacity:0,weight:2,dashArray:'6 4'});
      tintedRef.current.add(layer);

      try {
        const closed=(pts[0][0]===pts[pts.length-1][0]&&pts[0][1]===pts[pts.length-1][1])?pts:[...pts,pts[0]];
        const roofPoly=turf.polygon([closed.map(([la,ln])=>[ln,la])]);
        const centroid=turf.centroid(roofPoly);
        const[cLng,cLat]=centroid.geometry.coordinates;
        let maxDist=0.05;
        closed.forEach(([la,ln])=>{const d=turf.distance(centroid,turf.point([ln,la]),{units:'kilometers'});if(d>maxDist)maxDist=d;});
        const radius=maxDist*1.6;

        const sorted=[...segs].sort((a,b)=>a.azimuthDeg-b.azimuthDeg);
        const totalArea=sorted.reduce((s,x)=>s+x.areaSqm,0)||1;
        let cursor=sorted[0].azimuthDeg-((sorted[0].areaSqm/totalArea)*360)/2;

        sorted.forEach(seg=>{
          const width=(seg.areaSqm/totalArea)*360;
          const b1=cursor,b2=cursor+width;
          cursor=b2;
          const score=roofSegmentScore(seg,segs,lat);
          if(score==null)return;
          const color=SOLAR_SCORE_COL(score);
          let sector,clipped;
          try{ sector=turf.sector([cLng,cLat],radius,b1,b2,{units:'kilometers',steps:48}); }catch(_){ return; }
          try{ clipped=turf.intersect(turf.featureCollection([sector,roofPoly])); }catch(_){ clipped=null; }
          if(!clipped)return;
          const gj=L.geoJSON(clipped,{
            style:{color,fillColor:color,fillOpacity:0.42,weight:1.5},
            onEachFeature:(f,lyr)=>{lyr._isRoofScoreWedge=true;},
          }).addTo(map);
          gj._isRoofScoreWedge=true;
          overlayRef.current.push(gj);
          let wLng=cLng,wLat=cLat;
          try{ [wLng,wLat]=turf.centroid(clipped).geometry.coordinates; }catch(_){ /* keep roof centroid */ }
          const dir=azimuthToDirection(seg.azimuthDeg)??'';
          const html=`<div>${score}% · ${dir}${seg.pitchDeg!=null?` · ${seg.pitchDeg}°`:''}</div>`;
          addRoofScoreLabel(map,overlayRef,L.latLng(wLat,wLng),html,color);
        });
      } catch(_) { /* malformed/self-intersecting drawn shape — skip wedges for it */ }
    });
  },[map,visible,lat,roofSegments,clearOverlays]);

  useEffect(()=>{apply();},[apply]);
  useEffect(()=>{const id=setInterval(apply,700);return()=>clearInterval(id);},[apply]);
  useEffect(()=>()=>{clearOverlays();},[map,clearOverlays]);
  return null;
}

// ─── Geoman Init ──────────────────────────────────────────────────────────
function GeomanInit() {
  const map=useMap();
  useEffect(()=>{
    if(!map?.pm)return;
    map.options.maxZoom=28;map.setMaxZoom(28);
    map.pm.addControls({drawPolyline:false,drawRectangle:false,drawPolygon:false,drawCircle:false,drawMarker:false,drawCircleMarker:false,drawText:false,editMode:false,dragMode:false,cutPolygon:false,removalMode:false,rotateMode:false});
    map.pm.setGlobalOptions({snappable:true,snapDistance:20,tooltips:false});
  },[map]);
  return null;
}

const SelectionBoxFixed=({x,y})=>{
  const S=200,B=18;
  return(
    <div style={{position:'absolute',left:x-S/2,top:y-S/2,width:S,height:S,pointerEvents:'none',zIndex:1500}}>
      <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`} fill="none" style={{position:'absolute',inset:0}}>
        <rect x="1" y="1" width={S-2} height={S-2} stroke="rgba(78,97,246,0.85)" strokeWidth="1.5" strokeDasharray="6 5" fill="rgba(78,97,246,0.07)"/>
        <polyline points={`1,${B} 1,1 ${B},1`}                               stroke="#4E61F6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        <polyline points={`${S-B},1 ${S-1},1 ${S-1},${B}`}                   stroke="#4E61F6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        <polyline points={`1,${S-B} 1,${S-1} ${B},${S-1}`}                   stroke="#4E61F6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        <polyline points={`${S-B},${S-1} ${S-1},${S-1} ${S-1},${S-B}`}       stroke="#4E61F6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </div>
  );
};

function GeoJSONOverlay({geoData,visible}){
  const map=useMap(),layerRef=useRef(null);
  useEffect(()=>{
    if(!map||!geoData||!visible){if(layerRef.current){try{map.removeLayer(layerRef.current);}catch(_){}layerRef.current=null;}return;}
    if(layerRef.current){try{map.removeLayer(layerRef.current);}catch(_){}}
    layerRef.current=L.geoJSON(geoData,{style:{color:'#4E61F6',weight:3,fillColor:'#4E61F6',fillOpacity:0.12}}).addTo(map);
    return()=>{if(layerRef.current){try{map.removeLayer(layerRef.current);}catch(_){}}};
  },[map,geoData,visible]);
  return null;
}

function LocationBoxLayer({ lat, lng, roofArea }) {
  const map=useMap(),rectRef=useRef(null);
  useEffect(()=>{
    if(!map||lat==null||lng==null)return;
    if(rectRef.current){try{map.removeLayer(rectRef.current);}catch(_){}rectRef.current=null;}
    const area=parseFloat(roofArea)||60,side=Math.sqrt(area);
    const halfH=side*1.4,halfW=side*1.7;
    const dLat=halfH/111320,dLng=halfW/(111320*Math.cos(lat*Math.PI/180));
    rectRef.current=L.rectangle([[lat-dLat,lng-dLng],[lat+dLat,lng+dLng]],{color:'#ffffff',weight:2,fill:false,fillOpacity:0,dashArray:'10 7',interactive:false,opacity:0.85}).addTo(map);
    rectRef.current._isLocationBox=true;
    return()=>{if(rectRef.current){try{map.removeLayer(rectRef.current);}catch(_){}rectRef.current=null;}};
  },[map,lat,lng,roofArea]);
  return null;
}

// ─── Helper: neighbor panel detection ────────────────────────────────────
function hasNeighborInDirection(panel, panels, direction, mounting, slopeRad=0) {
  const rotRad=((panel.rotation||0)*Math.PI)/180;
  const isPortrait=panel.orientation==='portrait';
  const rStep=rowStepForMount(mounting||panel.mounting||'flush',slopeRad);
  const colStep=isPortrait?PANEL_H_M+PANEL_GAP_M:PANEL_W_M+PANEL_GAP_M;
  const rowStep=isPortrait?PANEL_W_M+PANEL_GAP_M:rStep;
  let lx=0,ly=0;
  if(direction==='right')lx=1; if(direction==='left')lx=-1;
  if(direction==='bottom')ly=1; if(direction==='top')ly=-1;
  const fwdX=lx*Math.cos(rotRad)-ly*Math.sin(rotRad);
  const fwdY=lx*Math.sin(rotRad)+ly*Math.cos(rotRad);
  const perpX=-fwdY,perpY=fwdX;
  const isCol=direction==='right'||direction==='left';
  const step=isCol?colStep:rowStep;
  const perpHalfM=isCol?rowStep/2:colStep/2;
  const minFwd=0.30,maxFwd=step*1.5;
  return panels.some(p=>{
    if(p.id===panel.id)return false;
    const dxM=(p.lng-panel.lng)*111320*Math.cos((panel.lat*Math.PI)/180);
    const dyM=-(p.lat-panel.lat)*111320;
    const fwd=dxM*fwdX+dyM*fwdY,perp=dxM*perpX+dyM*perpY;
    return fwd>minFwd&&fwd<maxFwd&&Math.abs(perp)<perpHalfM;
  });
}

// Same step-offset math as App's computeAdjacentLatLng, but as a standalone
// function so the hint-suppression checks below (outside the App component)
// can reuse it without prop-drilling a callback.
function adjacentPanelLatLng(panel, direction, mounting, slopeRad=0) {
  const rotRad=((panel.rotation||0)*Math.PI)/180, isPortrait=panel.orientation==='portrait';
  const rStep=rowStepForMount(mounting||panel.mounting||'flush',slopeRad);
  const colStep=isPortrait?PANEL_H_M+PANEL_GAP_M:PANEL_W_M+PANEL_GAP_M;
  const rowStep=isPortrait?PANEL_W_M+PANEL_GAP_M:rStep;
  let lx=0,ly=0;
  if(direction==='right')lx=colStep; if(direction==='left')lx=-colStep;
  if(direction==='bottom')ly=rowStep; if(direction==='top')ly=-rowStep;
  const dxM=lx*Math.cos(rotRad)-ly*Math.sin(rotRad), dyM=lx*Math.sin(rotRad)+ly*Math.cos(rotRad);
  return { lat: panel.lat-mToDegLat(dyM), lng: panel.lng+mToDegLng(dxM,panel.lat) };
}

// General "is anything else already sitting here" check — unlike
// hasNeighborInDirection (which only matches a panel exactly one grid-step
// away, in-line), this catches a candidate spot landing on a panel from a
// different row/group/rotation that a hint would otherwise miss.
function panelOverlapsAny(lat, lng, panels, excludeId) {
  const MIN_DIST = Math.min(PANEL_W_M, PANEL_H_M) * 0.6;
  return panels.some(p => {
    if (p.id === excludeId) return false;
    const dLat = (p.lat-lat)*111320, dLng=(p.lng-lng)*111320*Math.cos((p.lat*Math.PI)/180);
    return Math.sqrt(dLat*dLat+dLng*dLng) < MIN_DIST;
  });
}

// Ray-casting point-in-polygon over scanRoofRings' [lat,lng]-pair rings.
function pointInsideRoofRings(lat, lng, rings) {
  return rings.some(ring => {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const yi = ring[i][0], xi = ring[i][1];
      const yj = ring[j][0], xj = ring[j][1];
      if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  });
}

// ─── Solar Panel SVG ──────────────────────────────────────────────────────
const SolarPanelSVG=({panel,pos,isSelected,isLast,onClick,onPlaceAdjacent,allPanels,sharedArmGuard,solarMounting,solarSlope,showHints,inAddMode,roofRings,showStringPickDot})=>{
  const[hoverDir,setHoverDir]=useState(null);
  if(!pos)return null;
  const{cx,cy,pw,ph}=pos;
  const hw=pw/2,hh=ph/2;
  const mg=Math.max(1,pw*0.06);
  const gw=pw-mg*2,gh=ph-mg*2;
  const COLS=3;
  const lw=Math.max(0.3,pw*0.018),blw=Math.max(0.4,pw*0.035);
  const pad=Math.max(2,pw*0.12),dr=Math.max(1.5,pw*0.075);
  const slopeRad=((solarSlope||0)*Math.PI)/180;
  const vph=ph*Math.cos(slopeRad),vhh=vph/2,vgh=Math.max(0,vph-mg*2);
  const VROWS=Math.max(2,Math.min(Math.round((vgh/gw)*COLS),12));
  const isTilt=solarMounting==='tilt',isDual=solarMounting==='dual';
  const isRaised=isTilt||isDual;
  const showRaisedPara=isRaised&&slopeRad>0.05;
  const raiseShiftY=showRaisedPara?Math.min(hh*0.55,ph*Math.sin(slopeRad)*0.40):0;
  const isPortrait=panel.orientation==='portrait';
  const mountRowStep=rowStepForMount(solarMounting,slopeRad);
  const mountRowPx=mountRowStep*(ph/PANEL_H_M);
  const offX=isPortrait?ph+(PANEL_GAP_M/PANEL_H_M)*ph:pw+(PANEL_GAP_M/PANEL_W_M)*pw;
  const offY=isPortrait?pw+(PANEL_GAP_M/PANEL_W_M)*pw:mountRowPx;
  // A hint must also disappear when there's no "official" grid neighbor yet
  // but the spot is still unusable: it would land on top of some other panel
  // that hasNeighborInDirection's narrow in-line check doesn't catch (e.g. a
  // different row/group/rotation), or it falls outside the roof outline the
  // user drew (polygon or Draw Line tool).
  const hintBlocked=(dir)=>{
    if(allPanels&&hasNeighborInDirection(panel,allPanels,dir,solarMounting,slopeRad))return true;
    const cand=adjacentPanelLatLng(panel,dir,solarMounting,slopeRad);
    if(allPanels&&panelOverlapsAny(cand.lat,cand.lng,allPanels,panel.id))return true;
    if(roofRings&&roofRings.length>0&&!pointInsideRoofRings(cand.lat,cand.lng,roofRings))return true;
    return false;
  };
  const hasTop=hintBlocked('top');
  const hasBottom=hintBlocked('bottom');
  const hasLeft=hintBlocked('left');
  const hasRight=hintBlocked('right');

  const renderHint=(dir)=>{
    const hov=hoverDir===dir;
    let gx=0,gy=0;
    if(isPortrait){if(dir==='right')gy=-offX;if(dir==='left')gy=offX;if(dir==='bottom')gx=offY;if(dir==='top')gx=-offY;}
    else{if(dir==='right')gx=offX;if(dir==='left')gx=-offX;if(dir==='bottom')gy=offY;if(dir==='top')gy=-offY;}
    const dash=`${Math.max(3,pw*0.1)} ${Math.max(2,pw*0.06)}`;
    return(
      <g key={dir}
        onPointerDown={e=>{e.stopPropagation();if(sharedArmGuard)sharedArmGuard.current=true;}}
        onMouseEnter={()=>setHoverDir(dir)}
        onMouseLeave={()=>setHoverDir(p=>p===dir?null:p)}
        onClick={e=>{e.stopPropagation();if(sharedArmGuard)sharedArmGuard.current=true;onPlaceAdjacent?.(panel.id,dir);setHoverDir(null);}}
        style={{cursor:'pointer',pointerEvents:'all'}}
      >
        <g transform={`translate(${gx},${gy})`} pointerEvents="none">
          <rect x={-gw/2} y={-gh/2} width={gw} height={gh} fill="none" stroke={hov?'rgba(255,255,255,0.85)':'rgba(255,255,255,0.4)'} strokeWidth={Math.max(0.5,pw*0.025)} strokeDasharray={dash}/>
          {(() => {
            const plusLen=Math.min(gw,gh)*0.18, plusStroke=Math.max(0.8,pw*0.05);
            const plusColor=hov?'rgba(255,255,255,0.95)':'rgba(255,255,255,0.55)';
            return(<>
              <line x1={-plusLen} y1={0} x2={plusLen} y2={0} stroke={plusColor} strokeWidth={plusStroke} strokeLinecap="round"/>
              <line x1={0} y1={-plusLen} x2={0} y2={plusLen} stroke={plusColor} strokeWidth={plusStroke} strokeLinecap="round"/>
            </>);
          })()}
        </g>
        <rect x={gx-hw-4} y={gy-hh-4} width={pw+8} height={ph+8} fill="transparent"/>
      </g>
    );
  };

  return(
    <g transform={`translate(${cx},${cy}) rotate(${(panel.rotation||0)+(panel.orientation==='portrait'?90:0)})`} style={{cursor:'pointer'}}
      onPointerDown={e=>{e.stopPropagation();if(sharedArmGuard)sharedArmGuard.current=true;}}
      onClick={e=>{e.stopPropagation();if(sharedArmGuard)sharedArmGuard.current=true;onClick?.(panel.id,e.shiftKey);}}>
      {!isRaised&&(<>
        <rect x={-hw} y={-vhh} width={pw} height={vph} rx={Math.max(1,pw*0.03)} fill="#1e2f3c"/>
        <rect x={-gw/2} y={-vgh/2} width={gw} height={vgh} fill="#0f2c3f"/>
        {pw>6&&(<g>
          {Array.from({length:VROWS-1},(_,r)=>{const y=-vgh/2+(vgh/VROWS)*(r+1);return<line key={`h${r}`} x1={-gw/2} y1={y} x2={gw/2} y2={y} stroke="rgba(46,112,156,0.7)" strokeWidth={lw}/>;}) }
          {Array.from({length:COLS-1},(_,c)=>{const xBase=-gw/2+(gw/COLS)*(c+1);return<line key={`v${c}`} x1={xBase} y1={-vgh/2} x2={xBase} y2={vgh/2} stroke="rgba(46,112,156,0.7)" strokeWidth={lw}/>;}) }
          <line x1={0} y1={-vgh/2} x2={0} y2={vgh/2} stroke="rgba(125,205,245,0.5)" strokeWidth={blw}/>
        </g>)}
      </>)}
      {isRaised&&(<>
        <polygon points={`${-hw},${-vhh-raiseShiftY} ${hw},${-vhh-raiseShiftY} ${hw},${vhh} ${-hw},${vhh}`} fill="#1e2f3c"/>
        <polygon points={`${-gw/2},${-vgh/2-raiseShiftY} ${gw/2},${-vgh/2-raiseShiftY} ${gw/2},${vgh/2} ${-gw/2},${vgh/2}`} fill="#0f2c3f"/>
        {pw>6&&(<g>
          {Array.from({length:VROWS-1},(_,r)=>{const totalH=vgh+raiseShiftY;const y=-vgh/2-raiseShiftY+totalH*(r+1)/VROWS;return<line key={`h${r}`} x1={-gw/2} y1={y} x2={gw/2} y2={y} stroke="rgba(46,112,156,0.7)" strokeWidth={lw}/>;}) }
          {Array.from({length:COLS-1},(_,c)=>{const xBase=-gw/2+(gw/COLS)*(c+1);return<line key={`v${c}`} x1={xBase} y1={-vgh/2-raiseShiftY} x2={xBase} y2={vgh/2} stroke="rgba(46,112,156,0.7)" strokeWidth={lw}/>;}) }
          <line x1={0} y1={-vgh/2-raiseShiftY} x2={0} y2={vgh/2} stroke="rgba(125,205,245,0.5)" strokeWidth={blw}/>
        </g>)}
        {showRaisedPara&&(<>
          <line x1={-hw} y1={-vhh-raiseShiftY} x2={hw} y2={-vhh-raiseShiftY} stroke="rgba(180,225,255,0.85)" strokeWidth={Math.max(0.8,pw*0.04)} strokeLinecap="round"/>
          <line x1={-hw} y1={vhh} x2={hw} y2={vhh} stroke="rgba(0,0,0,0.45)" strokeWidth={Math.max(0.8,pw*0.035)} strokeLinecap="round"/>
          {(()=>{
            const postH=Math.min(ph*0.14,raiseShiftY*0.8,10),postW=Math.max(0.8,pw*0.025),railW=Math.max(0.6,pw*0.018);
            const lx=-hw+pw*0.18,rx=hw-pw*0.18,by=vhh;
            return(<g opacity="0.80">
              <line x1={lx} y1={by} x2={lx} y2={by+postH} stroke="#8BAFC8" strokeWidth={postW} strokeLinecap="round"/>
              <line x1={rx} y1={by} x2={rx} y2={by+postH} stroke="#8BAFC8" strokeWidth={postW} strokeLinecap="round"/>
              <line x1={lx} y1={by+postH} x2={rx} y2={by+postH} stroke="#8BAFC8" strokeWidth={railW} strokeLinecap="round"/>
            </g>);
          })()}
        </>)}
      </>)}
      {isSelected&&(<g>
        <polygon points={`${-(hw+pad)},${-(vhh+raiseShiftY+pad)} ${hw+pad},${-(vhh+raiseShiftY+pad)} ${hw+pad},${vhh+pad} ${-(hw+pad)},${vhh+pad}`} fill="none" stroke="#4e61f6" strokeWidth={Math.max(1,pw*0.055)}/>
        {[[0,-(vhh+raiseShiftY+pad/2),-1],[0,-(vhh+raiseShiftY+pad/2),1],[0,vhh+pad/2,1],[0,vhh+pad/2,-1]].map(([xOff,y,sx],i)=>(<circle key={i} cx={sx*(hw+pad/2)+xOff} cy={y} r={dr} fill="#4e61f6"/>))}
      </g>)}
      {showStringPickDot&&(()=>{
        // Hollow "click to add" affordance shown at panel-center while
        // building a string (AddString mode) — only for panels not yet in
        // the string being drawn. Panels already wired into a string get
        // their filled dot + connecting line drawn once, in absolute layer
        // coordinates, by the overlay <g> in PanelsMapLayer instead (a
        // per-panel local-frame dot can't reach across panels to draw a line).
        const mdr=Math.max(4,pw*0.17),mcy=-raiseShiftY/2;
        return(
          <g pointerEvents="none">
            <circle cx={0} cy={mcy} r={mdr} fill="rgba(255,255,255,0.15)" stroke="rgba(255,255,255,0.8)" strokeWidth={Math.max(0.8,pw*0.025)} strokeDasharray={`${Math.max(2,pw*0.05)} ${Math.max(1.5,pw*0.035)}`}/>
            <line x1={-mdr*0.4} y1={mcy} x2={mdr*0.4} y2={mcy} stroke="rgba(255,255,255,0.9)" strokeWidth={Math.max(0.8,pw*0.03)} strokeLinecap="round"/>
            <line x1={0} y1={mcy-mdr*0.4} x2={0} y2={mcy+mdr*0.4} stroke="rgba(255,255,255,0.9)" strokeWidth={Math.max(0.8,pw*0.03)} strokeLinecap="round"/>
          </g>
        );
      })()}
      <rect x={-hw-6} y={-(vhh+raiseShiftY)-6} width={pw+12} height={vph+12+raiseShiftY} fill="transparent"/>
      {showHints&&!hasTop&&renderHint('top')}
      {showHints&&!hasBottom&&renderHint('bottom')}
      {showHints&&!hasLeft&&renderHint('left')}
      {showHints&&!hasRight&&renderHint('right')}
      {inAddMode&&(()=>{
        // Drawn directly in the panel's own (already-rotated) local frame —
        // no counter-rotation — so it stays glued to the panel's bottom-center
        // edge and turns together with it instead of staying screen-fixed.
        const arrowTipY=vhh-pw*0.3,arrowOff=arrowTipY-pw*0.06;
        return(
          <path d={`M ${-pw*0.08} ${-pw*0.03+arrowOff} L 0 ${pw*0.06+arrowOff} L ${pw*0.08} ${-pw*0.03+arrowOff}`} stroke="#fff" strokeWidth={Math.max(1,pw*0.03)} strokeLinecap="round" strokeLinejoin="round" fill="none" pointerEvents="none"/>
        );
      })()}
    </g>
  );
};

// ─── GroupControlBar ──────────────────────────────────────────────────────
function GroupControlBar({groupId,positions,onDragStart,onRotateStart,isFinished,sharedArmGuard}){
  const armGuard=e=>{e.stopPropagation();if(sharedArmGuard)sharedArmGuard.current=true;};
  if(!positions.length)return null;
  if(isFinished)return null;
  const minX=Math.min(...positions.map(p=>p.cx-p.pw/2));
  const maxX=Math.max(...positions.map(p=>p.cx+p.pw/2));
  const minY=Math.min(...positions.map(p=>p.cy-p.ph/2));
  const maxY=Math.max(...positions.map(p=>p.cy+p.ph/2));
  const cx=(minX+maxX)/2,groupCenterY=(minY+maxY)/2;

  const barY=minY-38,H=26;
  const W=64,x=cx-W/2,y=barY;
  return(<g pointerEvents="auto">
    <rect x={x} y={y} width={W} height={H} rx={6} fill="rgba(8,8,12,0.88)" stroke="rgba(255,255,255,0.16)" strokeWidth={0.6} onPointerDown={armGuard} onClick={armGuard}/>
    <g transform={`translate(${x+W*0.25},${y+H/2})`} style={{cursor:'move'}} onPointerDown={e=>{armGuard(e);onDragStart(groupId,e);}} onClick={armGuard}>
      <line x1={-4} y1={0} x2={4} y2={0} stroke="white" strokeWidth={1.5}/><line x1={0} y1={-4} x2={0} y2={4} stroke="white" strokeWidth={1.5}/>
      <polygon points="-2,-5 0,-8 2,-5" fill="white"/><polygon points="-2,5 0,8 2,5" fill="white"/>
      <polygon points="-5,-2 -8,0 -5,2" fill="white"/><polygon points="5,-2 8,0 5,2" fill="white"/>
      <circle r={13} fill="transparent"/>
    </g>
    <line x1={x+W*0.5} y1={y+5} x2={x+W*0.5} y2={y+H-5} stroke="rgba(255,255,255,0.18)" strokeWidth={0.5}/>
    <g transform={`translate(${x+W*0.75},${y+H/2})`} style={{cursor:'grab'}} onPointerDown={e=>{armGuard(e);onRotateStart(groupId,e,cx,groupCenterY);}} onClick={armGuard}>
      <path d="M -5.5 0.5 A 5.5 5.5 0 1 1 -2.3 5.1" stroke="white" strokeWidth="1.4" fill="none" strokeLinecap="round"/>
      <polygon points="-7.5,-1 -4.7,-3.2 -3.6,1.8" fill="white"/>
      <circle r={13} fill="transparent"/>
    </g>
  </g>);
}

// ─── MPPT String Card ─────────────────────────────────────────────────────
// Floating readout shown while a string is being drawn on the roof — mirrors
// the inverter's per-MPPT stat card (color + label, string count badge,
// voltage/current against the assigned inverter's rated MPPT limits).
function MpptStringCard({mppt,stringCount,panelCount,maxV,maxA}){
  if(!mppt)return null;
  return(
    <div style={{
      width:'212px',padding:'16px',borderRadius:'16px',background:'#fff',
      boxShadow:'0 20px 45px rgba(0,0,0,0.28)',fontFamily:'Urbanist, sans-serif',
      boxSizing:'border-box',
    }}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'6px',gap:'8px'}}>
        <div style={{display:'flex',alignItems:'center',gap:'8px',minWidth:0}}>
          <span style={{width:'14px',height:'14px',borderRadius:'50%',background:mppt.color,flexShrink:0}}/>
          <span style={{fontSize:'16px',fontWeight:800,color:'#1e293b',whiteSpace:'nowrap'}}>{mppt.label}</span>
        </div>
        <span style={{background:'#334155',color:'#fff',fontSize:'10px',fontWeight:700,padding:'5px 9px',borderRadius:'20px',whiteSpace:'nowrap',flexShrink:0}}>
          {String(stringCount).padStart(2,'0')} String{stringCount===1?'':'s'}
        </span>
      </div>
      {/* Live counter — grows by 1 with every panel clicked into the string
          currently being wired, so the click is visibly registering. */}
      <div style={{fontSize:'12px',fontWeight:600,color:mppt.color,marginBottom:'12px'}}>
        {panelCount} panel{panelCount===1?'':'s'} connected in this string
      </div>
      <div style={{display:'flex',gap:'18px'}}>
        <div>
          <div style={{fontSize:'12px',color:'#94a3b8',marginBottom:'4px'}}>Voltage</div>
          <div style={{fontSize:'15px',fontWeight:700,color:'#1e293b',whiteSpace:'nowrap'}}>0.0V / {maxV}V</div>
        </div>
        <div>
          <div style={{fontSize:'12px',color:'#94a3b8',marginBottom:'4px'}}>Current</div>
          <div style={{fontSize:'15px',fontWeight:700,color:'#1e293b',whiteSpace:'nowrap'}}>0.0A / {maxA}A</div>
        </div>
      </div>
    </div>
  );
}

function PanelsMapLayer({panels,setPanels,activeAction,placingPanel,lastPlacedPanelId,selectedPanelIds,setSelectedPanelIds,isHoveringUI,onPanelCountChange,visible,onPanelCopySource,sharedArmGuard,solarMounting,solarSlope,activeGroupId,setActiveGroupId,mppts,strings,activeStringId,visualStringing,onTogglePanelInString,inverterSpec}){
  const map=useMap();
  const[,forceUpdate]=useState(0);
  const activeRef=useRef(activeAction);activeRef.current=activeAction;
  const placingRef=useRef(placingPanel);placingRef.current=placingPanel;
  const draggingRef=useRef(null);
  const handleDragStart=(groupId,e)=>{
    if(!map)return;if(sharedArmGuard)sharedArmGuard.current=true;
    map.dragging.disable();document.body.style.cursor='grabbing';
    const startLL=map.mouseEventToContainerPoint(e.nativeEvent??e);
    const startLatLng=map.containerPointToLatLng(startLL);
    const basePanels=panels.filter(p=>p.groupId===groupId).map(p=>({id:p.id,lat:p.lat,lng:p.lng}));
    const lookup=Object.fromEntries(basePanels.map(p=>[p.id,p]));
    const others=panels.filter(p=>p.groupId!==groupId);
    const MIN_DIST=Math.min(PANEL_W_M,PANEL_H_M)*0.6;
    draggingRef.current={groupId,startLatLng,lookup};
    const onMouseMove=ev=>{
      const d=draggingRef.current;if(!d)return;
      const pt=map.mouseEventToContainerPoint(ev),ll=map.containerPointToLatLng(pt);
      const dLat=ll.lat-d.startLatLng.lat,dLng=ll.lng-d.startLatLng.lng;
      const blocked=Object.values(d.lookup).some(base=>{const nLat=base.lat+dLat,nLng=base.lng+dLng;return others.some(q=>{const dlat=(q.lat-nLat)*111320,dlng=(q.lng-nLng)*111320*Math.cos(nLat*Math.PI/180);return Math.sqrt(dlat*dlat+dlng*dlng)<MIN_DIST;});});
      if(blocked)return;
      setPanels(prev=>prev.map(p=>{if(p.groupId!==d.groupId)return p;const base=d.lookup[p.id];return base?{...p,lat:base.lat+dLat,lng:base.lng+dLng}:p;}));
    };
    const onMouseUp=()=>{if(sharedArmGuard)sharedArmGuard.current=true;draggingRef.current=null;document.body.style.cursor='';map.dragging.enable();document.removeEventListener('mousemove',onMouseMove);document.removeEventListener('mouseup',onMouseUp);};
    document.addEventListener('mousemove',onMouseMove);document.addEventListener('mouseup',onMouseUp);
  };
  const handleRotateStart=(groupId,e,centerLX,centerLY)=>{
    if(!map)return;if(sharedArmGuard)sharedArmGuard.current=true;
    map.dragging.disable();document.body.style.cursor='grabbing';
    const cp=map.mouseEventToContainerPoint(e.nativeEvent??e),mo=map.containerPointToLayerPoint([0,0]);
    const startAngle=Math.atan2(cp.y+mo.y-centerLY,cp.x+mo.x-centerLX);
    const group=panels.filter(p=>p.groupId===groupId);
    const cLat=group.reduce((s,p)=>s+p.lat,0)/group.length,cLng=group.reduce((s,p)=>s+p.lng,0)/group.length;
    const cosLat=Math.cos(cLat*Math.PI/180);
    const rotLookup=Object.fromEntries(group.map(p=>[p.id,{lat:p.lat,lng:p.lng,rotation:p.rotation||0}]));
    const state={groupId,startAngle,cLat,cLng,cosLat,rotLookup};
    const onMouseMove=ev=>{
      const pt=map.mouseEventToContainerPoint(ev),mo2=map.containerPointToLayerPoint([0,0]);
      const angle=Math.atan2(pt.y+mo2.y-centerLY,pt.x+mo2.x-centerLX);
      const delta=angle-state.startAngle,cosT=Math.cos(delta),sinT=Math.sin(delta),deltaDeg=delta*180/Math.PI;
      setPanels(prev=>prev.map(p=>{if(p.groupId!==state.groupId)return p;const base=state.rotLookup[p.id];if(!base)return p;const dLatM=(base.lat-state.cLat)*111320,dLngM=(base.lng-state.cLng)*111320*state.cosLat;return{...p,lat:state.cLat+(-dLngM*sinT+dLatM*cosT)/111320,lng:state.cLng+(dLngM*cosT+dLatM*sinT)/(111320*state.cosLat),rotation:base.rotation+deltaDeg};}));
    };
    const onMouseUp=()=>{if(sharedArmGuard)sharedArmGuard.current=true;document.body.style.cursor='';map.dragging.enable();document.removeEventListener('mousemove',onMouseMove);document.removeEventListener('mouseup',onMouseUp);};
    document.addEventListener('mousemove',onMouseMove);document.addEventListener('mouseup',onMouseUp);
  };
  const svgRef=useRef(null);
  const handlePlaceAdjacent=useCallback((id,direction)=>{
    const src=panels.find(p=>p.id===id);if(!src)return;
    const rotRad=((src.rotation||0)*Math.PI)/180,srcPortrait=src.orientation==='portrait';
    const slopeRad=((solarSlope||0)*Math.PI/180),rStep=rowStepForMount(solarMounting,slopeRad);
    const colStep=srcPortrait?PANEL_H_M+PANEL_GAP_M:PANEL_W_M+PANEL_GAP_M,rowStep=srcPortrait?PANEL_W_M+PANEL_GAP_M:rStep;
    let lx=0,ly=0;
    if(direction==='right')lx=colStep;else if(direction==='left')lx=-colStep;else if(direction==='bottom')ly=rowStep;else if(direction==='top')ly=-rowStep;
    const dxM=lx*Math.cos(rotRad)-ly*Math.sin(rotRad),dyM=lx*Math.sin(rotRad)+ly*Math.cos(rotRad);
    const newLat=src.lat-mToDegLat(dyM),newLng=src.lng+mToDegLng(dxM,src.lat);
    const MIN_DIST=Math.min(PANEL_W_M,PANEL_H_M)*0.6;
    const overlaps=panels.some(p=>{const dLat=(p.lat-newLat)*111320,dLng=(p.lng-newLng)*111320*Math.cos((p.lat*Math.PI)/180);return Math.sqrt(dLat*dLat+dLng*dLng)<MIN_DIST;});
    if(overlaps)return;
    const np={...src,id:`${Date.now()}_${Math.random()}`,lat:newLat,lng:newLng};
    setPanels(prev=>[...prev,np]);setSelectedPanelIds(new Set([np.id]));onPanelCountChange?.(1);
  },[panels,setPanels,setSelectedPanelIds,onPanelCountChange]);
  useEffect(()=>{
    if(!map)return;let raf=null;
    const stopRaf=()=>{if(raf){cancelAnimationFrame(raf);raf=null;}};
    const tick=()=>{forceUpdate(n=>n+1);if(map._animatingZoom)raf=requestAnimationFrame(tick);else stopRaf();};
    const onMove=()=>forceUpdate(n=>n+1);
    const onZoomAnim=()=>{stopRaf();raf=requestAnimationFrame(tick);};
    const onZoomEnd=()=>{stopRaf();forceUpdate(n=>n+1);};
    map.on('move moveend viewreset',onMove);map.on('zoomanim',onZoomAnim);map.on('zoomend',onZoomEnd);
    return()=>{stopRaf();map.off('move moveend viewreset',onMove);map.off('zoomanim',onZoomAnim);map.off('zoomend',onZoomEnd);};
  },[map]);
  const handlePanelClick=useCallback((id,shiftKey=false)=>{
    if(isHoveringUI)return;
    const action=activeRef.current;
    if(action==='AddString'){onTogglePanelInString?.(id);return;}
    // Quick-undo: while actively placing (Add mode with a placement session
    // open), clicking the exact panel you JUST placed (tracked separately
    // from general selection) removes it again instead of selecting it —
    // lets you correct a misclick with a second click. Clicking any OTHER
    // panel (an older/different array) must never delete it — it falls
    // through to normal select/activate below instead.
    if(action==='Add'&&placingRef.current&&id===lastPlacedPanelId){
      setPanels(prev=>prev.filter(p=>p.id!==id));
      setSelectedPanelIds(new Set());
      onPanelCountChange?.(-1);
      return;
    }
    if(action==='Copy'){onPanelCopySource?.(id);return;}
    const clicked=panels.find(p=>p.id===id);
    if(!clicked)return;
    if(action==='Select'||shiftKey){
      if(clicked.groupId&&clicked.groupId!==activeGroupId)setActiveGroupId(clicked.groupId);
      setSelectedPanelIds(prev=>{const s=new Set(prev);s.has(id)?s.delete(id):s.add(id);return s;});
      return;
    }
    // Default click, no tool armed: a panel belonging to the array that's
    // ALREADY selected/active gets deleted by clicking it again — that's
    // the explicit "confirm" step. A panel from any OTHER (not-yet-active)
    // array just selects/activates that array instead; it's never deleted
    // by a click until it's the active one.
    if(clicked.groupId&&clicked.groupId===activeGroupId){
      const remaining=panels.filter(p=>p.id!==id);
      if(!remaining.some(p=>p.groupId===clicked.groupId))setActiveGroupId(null);
      setPanels(remaining);
      setSelectedPanelIds(new Set());
      onPanelCountChange?.(-1);
      return;
    }
    if(clicked.groupId)setActiveGroupId(clicked.groupId);
    setSelectedPanelIds(new Set([id]));
  },[isHoveringUI,setPanels,setSelectedPanelIds,onPanelCountChange,onPanelCopySource,panels,activeGroupId,setActiveGroupId,onTogglePanelInString,lastPlacedPanelId]);
  if(!visible||panels.length===0)return null;
  const mapSize=map.getSize(),mapOrigin=map.containerPointToLayerPoint([0,0]);
  const{roofRings}=scanRoofRings(map);
  const panelPos=panels.reduce((acc,p)=>{
    const ce=map.latLngToLayerPoint([p.lat,p.lng]);
    const p1w=map.latLngToLayerPoint([p.lat,p.lng+mToDegLng(1,p.lat)]);
    const p1h=map.latLngToLayerPoint([p.lat+mToDegLat(1),p.lng]);
    acc[p.id]={cx:ce.x,cy:ce.y,pw:PANEL_W_M*Math.abs(p1w.x-ce.x),ph:PANEL_H_M*Math.abs(p1h.y-ce.y)};
    return acc;
  },{});
  const addStringMode=activeAction==='AddString';
  const activeString=addStringMode?strings.find(s=>s.id===activeStringId):null;
  const activeStringPanelSet=activeString?new Set(activeString.panelIds):null;
  // Finished strings stay on the roof permanently once wired — they don't
  // vanish just because you clicked "Done". "Visual Stringing" only controls
  // whether *other* (non-active) strings render at full brightness or dimmed,
  // so the one you're actively drawing always stands out.
  const visibleStrings=strings;
  const activeMppt=activeString?mppts.find(m=>m.id===activeString.mpptId):null;
  const cardAnchorId=activeString?.panelIds[activeString.panelIds.length-1];
  const cardAnchorPos=cardAnchorId?panelPos[cardAnchorId]:null;
  return(
    <svg ref={svgRef} style={{position:'absolute',top:0,left:0,width:'100%',height:'100%',overflow:'visible',pointerEvents:'auto',zIndex:400}} viewBox={`${mapOrigin.x} ${mapOrigin.y} ${mapSize.x} ${mapSize.y}`}>
      {panels.map((panel,idx)=>{
        const showStringPickDot=addStringMode&&!activeStringPanelSet.has(panel.id);
        return(<SolarPanelSVG key={panel.id} panel={panel} pos={panelPos[panel.id]} solarMounting={solarMounting} solarSlope={solarSlope} isSelected={selectedPanelIds.has(panel.id)} isLast={idx===panels.length-1} allPanels={panels} onClick={handlePanelClick} onPlaceAdjacent={handlePlaceAdjacent} sharedArmGuard={sharedArmGuard} showHints={!addStringMode&&(!panel.groupId||panel.groupId===activeGroupId)} inAddMode={activeAction==='Add'} roofRings={roofRings} showStringPickDot={showStringPickDot}/>);
      })}
      {/* String wiring overlay — drawn in absolute layer coords (spans across
          panels) on top of the panel bodies, matching the reference design:
          a colored line through each panel's center dot, in wiring order. */}
      <g pointerEvents="none">
        {visibleStrings.map(s=>{
          const mppt=mppts.find(m=>m.id===s.mpptId);
          const color=mppt?.color||'#4E61F6';
          const pts=s.panelIds.map(pid=>panelPos[pid]).filter(Boolean);
          if(pts.length===0)return null;
          const dr2=Math.max(3,pts[0].pw*0.14);
          const isActive=s.id===activeStringId;
          const opacity=isActive||visualStringing?1:0.55;
          return(
            <g key={s.id} opacity={opacity}>
              {pts.length>1&&(
                <polyline points={pts.map(p=>`${p.cx},${p.cy}`).join(' ')} fill="none" stroke={color} strokeWidth={Math.max(2,pts[0].pw*0.08)} strokeLinecap="round" strokeLinejoin="round"/>
              )}
              {pts.map((p,i)=>(<circle key={i} cx={p.cx} cy={p.cy} r={dr2} fill={color} stroke="#fff" strokeWidth={Math.max(1,p.pw*0.02)}/>))}
            </g>
          );
        })}
      </g>
      {activeMppt&&cardAnchorPos&&(
        <foreignObject x={cardAnchorPos.cx+24} y={cardAnchorPos.cy+16} width={228} height={165} style={{overflow:'visible'}} pointerEvents="none">
          <div xmlns="http://www.w3.org/1999/xhtml">
            <MpptStringCard
              mppt={activeMppt}
              stringCount={strings.filter(s=>s.mpptId===activeMppt.id).length}
              panelCount={activeString.panelIds.length}
              maxV={inverterSpec?.maxV}
              maxA={inverterSpec?.maxA}
            />
          </div>
        </foreignObject>
      )}
      {Object.entries(panels.reduce((acc,p)=>{if(p.groupId){(acc[p.groupId]=acc[p.groupId]||[]).push(p);}return acc;},{})).map(([gid,gPanels])=>{
        const positions=gPanels.map(p=>panelPos[p.id]).filter(Boolean);
        return positions.length?(<GroupControlBar key={gid} groupId={gid} positions={positions} onDragStart={handleDragStart} onRotateStart={handleRotateStart} isFinished={gid!==activeGroupId} sharedArmGuard={sharedArmGuard}/>):null;
      })}
    </svg>
  );
}

function MapClickHandlerForPanels({onMapClick,enabled,sharedArmGuard,onEmptyClick}){
  const map=useMap();
  useEffect(()=>{
    if(!map)return;
    const wrapped=e=>{if(sharedArmGuard?.current){sharedArmGuard.current=false;return;}if(enabled)onMapClick(e);else onEmptyClick?.();};
    map.on('click',wrapped);return()=>map.off('click',wrapped);
  },[map,enabled,onMapClick,sharedArmGuard,onEmptyClick]);
  return null;
}

function FlyToLocation({target,trigger,zoom}){
  const map=useMap(),prevKey=useRef(null);
  useEffect(()=>{if(!map||!target)return;const latlng=getLatLngArray(target);if(!latlng)return;const key=`${latlng.join(',')}::${trigger}`;if(key===prevKey.current)return;prevKey.current=key;setTimeout(()=>{try{map.invalidateSize();map.flyTo(latlng,zoom??19,{duration:1.2});}catch(_){}},120);},[map,target,trigger,zoom]);
  return null;
}

const getDrawnLayers=map=>{const layers=[];map.eachLayer(l=>{if(l._url||l._isObstructionLabel||l._isRectangleEdgeLabel||l._isRotateHandle)return;if(l instanceof L.Polyline||l instanceof L.Polygon||l instanceof L.Circle||l instanceof L.Marker||l instanceof L.CircleMarker)layers.push(l);});return layers;};
const removeLayerFully=(map,layer)=>{if(layer._obstructionCentreLabel){try{map.removeLayer(layer._obstructionCentreLabel);}catch(_){}};if(layer._rotateHandle){try{map.removeLayer(layer._rotateHandle);}catch(_){}};['_obstructionEdgeMarkers','_rectangleEdgeMarkers'].forEach(k=>(layer[k]||[]).forEach(mm=>{try{map.removeLayer(mm);}catch(_){}}));try{map.removeLayer(layer);}catch(_){};};
const captureGeoJSON=map=>{if(!map)return null;const features=[];map.eachLayer(l=>{if(l._url||l._isObstructionLabel||l._isRectangleEdgeLabel||l._isRotateHandle||l._isMeasurementHelper)return;if(l instanceof L.Polygon||l instanceof L.Polyline||l instanceof L.Circle){try{const gj=l.toGeoJSON();if(gj)features.push(gj);}catch(_){}}});return features.length===0?null:{type:'FeatureCollection',features};};
const SQ_M_TO_FT=10.76391;

// ═══════════════════════════════════════════════════════════════════════════
export default function App() {
  const totalSteps=9;
  const[step,setStep]=useState(1);
  const[stepTransitioning,setStepTransitioning]=useState(false);
  const[material,setMaterial]=useState('Tile');
  const[pitch,setPitch]=useState(22);
  const[azimuth,setAzimuth]=useState(180);
  const[solarMounting,setSolarMounting]=useState('flush');
  const[solarSlope,setSolarSlope]=useState(22);
  const[solarOrientation,setSolarOrientation]=useState('landscape');
  const[solarAzimuth,setSolarAzimuth]=useState(180);
  const[mapSource,setMapSource]=useState('Nearmap');

  const[confirmedLocation,setConfirmedLocation]=useState(null);
  const[hasNearmapCoverage,setHasNearmapCoverage]=useState(null);
  const[checkingNearmapCoverage,setCheckingNearmapCoverage]=useState(false);

  // ── Nearmap oblique direction + capture date ──────────────────────────
  const[nearmapDirection,setNearmapDirection]=useState('vertical');
  const[nearmapCaptureDate,setNearmapCaptureDate]=useState(null);

  const[shadingEnabled,setShadingEnabled]=useState(false);
  const[shadingToggles,setShadingToggles]=useState({trees:true,objects:true,heatmap:true,divideRoof:false});
  const[shadingTimeValue,setShadingTimeValue]=useState(50);
  const[treeHeightM,setTreeHeightM]=useState(8);
  const[shadingLossPct,setShadingLossPct]=useState(null);
  const[energyLossKwh,setEnergyLossKwh]=useState(null);
  const[shadingSource,setShadingSource]=useState(null);
  const[solarInsights,setSolarInsights]=useState(null);
  const[loadingShading,setLoadingShading]=useState(false);
  const[nearmapSurveyDate,setNearmapSurveyDate]=useState(null);
  const[nearmapCaptureTimeUTC,setNearmapCaptureTimeUTC]=useState(null);

  // ── Real per-pixel shading from Google Solar API's dataLayers GeoTIFFs ──
  // Fetched lazily (only once Shading Analysis is actually enabled for the
  // current address) since it's 13 GeoTIFF downloads — much heavier than the
  // aggregate buildingInsights call above. 'idle'|'loading'|'ready'|'unavailable'.
  const[realShadeGrid,setRealShadeGrid]=useState(null);
  const[realFluxMap,setRealFluxMap]=useState(null);
  const[dataLayersStatus,setDataLayersStatus]=useState('idle');
  const[sunRayTarget,setSunRayTarget]=useState(null); // {month,hour} from a clicked grid cell

  const[measureType,setMeasureType]=useState('none');
  const[roofArea,setRoofArea]=useState('0.00');
  const[roofAreaFt,setRoofAreaFt]=useState('0.00');
  const[projectedArea,setProjectedArea]=useState('0.00');
  const[isEditMode,setIsEditMode]=useState(false);

  const[activeMap,setActiveMap]=useState(null);
  const[measureKey,setMeasureKey]=useState(0);
  const[showSelectionBox,setShowSelectionBox]=useState(false);
  const[selBoxScreenPx,setSelBoxScreenPx]=useState(null);
  const[capturedGeoJSON,setCapturedGeoJSON]=useState(null);
  const[nearmapData,setNearmapData]=useState(null);
  const[isLoadingNearmapData,setIsLoadingNearmapData]=useState(false);

  const[panels,setPanels]=useState([]);
  const[panelCount,setPanelCount]=useState(0);
  const[activeGroupId,setActiveGroupId]=useState(null);
  const[activeAction,setActiveAction]=useState(null);
  const[mppts,setMppts]=useState([]);           // [{id,label,color}]
  const[strings,setStrings]=useState([]);       // [{id,mpptId,panelIds:[...ordered]}]
  const[activeMpptId,setActiveMpptId]=useState(null);   // MPPT selected in the Inverter list
  const[activeStringId,setActiveStringId]=useState(null); // string currently being drawn
  const[visualStringing,setVisualStringing]=useState(false);
  const[isHoveringUI,setIsHoveringUI]=useState(false);
  const[activeTab,setActiveTab]=useState(null);
  const[isDropdownOpen,setIsDropdownOpen]=useState(false);
  const[isModalOpen,setIsModalOpen]=useState(false);
  const[selectedPanelIds,setSelectedPanelIds]=useState(()=>new Set());
  const selectedPanelId=[...selectedPanelIds][selectedPanelIds.size-1]??null;
  const[selectedProduct,setSelectedProduct]=useState(null);

  // ── Multiple designs (same client, alternate equipment/layout options) ──
  // Only the step-5 solar layout is per-design — roof/site drawing from step
  // 4 (obstructions/trees/roof outline) stays shared across all of them.
  // "Duplicate Project" forks the active design; switching snapshots the
  // currently-live fields into `designs` then loads the target's snapshot
  // into the same live state variables everything else already renders from.
  const[designs,setDesigns]=useState(()=>[{id:'design_1',name:'Design 1'}]);
  const[activeDesignId,setActiveDesignId]=useState('design_1');

  // When a placed array is selected, the Solar tab switches from "set the
  // defaults for the next panel I place" to "edit this array" — reading its
  // live mounting/slope/orientation/rotation (so dragging the canvas rotate
  // handle updates the Azimuth field in real time) and writing edits back to
  // every panel sharing its groupId.
  const editingPanel=useMemo(()=>selectedPanelId?panels.find(p=>p.id===selectedPanelId):null,[selectedPanelId,panels]);
  // The app doesn't yet track a dedicated "selected inverter" separately from
  // the generic product-picker state, so fall back to sane defaults unless
  // the last product chosen while on the Inverter tab actually looks like one.
  const activeInverterSpec=useMemo(()=>{
    const looksLikeInverter=selectedProduct&&selectedProduct.mpptMaxInputVoltageV!=null;
    return{
      maxV:looksLikeInverter?selectedProduct.mpptMaxInputVoltageV:600,
      maxA:looksLikeInverter?selectedProduct.maxDcInputCurrentA:16,
    };
  },[selectedProduct]);
  const mpptsWithCounts=useMemo(()=>mppts.map(m=>{
    const ownStrings=strings.filter(s=>s.mpptId===m.id);
    return{...m,stringCount:ownStrings.length,panelCount:ownStrings.reduce((n,s)=>n+s.panelIds.length,0)};
  }),[mppts,strings]);

  // Keep strings from silently holding onto ids of panels that were deleted
  // through any of the several delete paths (Delete tool, Add-mode click
  // removal, group delete) — covers all of them in one place instead of
  // threading cleanup through each.
  useEffect(()=>{
    const validIds=new Set(panels.map(p=>p.id));
    setStrings(prev=>{
      let changed=false;
      const next=prev.map(s=>{
        const filtered=s.panelIds.filter(id=>validIds.has(id));
        if(filtered.length!==s.panelIds.length){changed=true;return{...s,panelIds:filtered};}
        return s;
      });
      return changed?next:prev;
    });
  },[panels]);
  const editingArrayId=editingPanel?.groupId??null;
  const editingAzimuth=editingPanel?rotationToAzimuth(editingPanel.rotation):null;

  // Derived "arrays" list for the Solar dropdown - groups placed panels by
  // groupId (same grouping used for drag/rotate handles) so each array card
  // reflects real placed data instead of hardcoded placeholders.
  const solarArrays=useMemo(()=>{
    const order=[];
    const byGroup=new Map();
    panels.forEach(p=>{
      if(!p.groupId)return;
      if(!byGroup.has(p.groupId)){byGroup.set(p.groupId,[]);order.push(p.groupId);}
      byGroup.get(p.groupId).push(p);
    });
    return order.map((groupId,idx)=>{
      const groupPanels=byGroup.get(groupId);
      const product=groupPanels[0].product;
      const wattageW=product?.ratingW||0;
      return{
        id:groupId,
        label:`Main Array ${idx+1}`,
        count:groupPanels.length,
        product,
        wattageW,
        totalKw:(groupPanels.length*wattageW)/1000,
        isActive:groupId===activeGroupId,
        azimuthDeg:roofAzimuthToSvgRotation(groupPanels[0].rotation||0),
        pitchDeg:groupPanels[0].slope??solarSlope,
      };
    });
  },[panels,activeGroupId,solarSlope]);

  // Applies the Solar dropdown's Roof Azimuth / Roof Pitch sliders to every
  // panel in the given array (mirrors onSolarSettingsChange's rotation/slope
  // write path but leaves mounting/orientation untouched).
  const handleArrayAzimuthPitchChange=useCallback((groupId,azimuthDeg,pitchDeg)=>{
    if(!groupId)return;
    const rotation=roofAzimuthToSvgRotation(azimuthDeg);
    setPanels(prev=>prev.map(p=>p.groupId===groupId?{...p,rotation,slope:pitchDeg}:p));
  },[]);

  // Applies the Row/Column Spacing sliders to an existing array by scaling
  // each panel's offset from the group centroid along the panel's own local
  // row/column axes (derived from its rotation) - a live reflow rather than
  // a full grid recompute, so it works for both auto-placed and manually
  // placed groups.
  const handleArraySpacingChange=useCallback((groupId,colScale,rowScale)=>{
    if(!groupId||(colScale===1&&rowScale===1))return;
    setPanels(prev=>{
      const group=prev.filter(p=>p.groupId===groupId);
      if(group.length<2)return prev;
      const refLat=group.reduce((s,p)=>s+p.lat,0)/group.length;
      const refLng=group.reduce((s,p)=>s+p.lng,0)/group.length;
      const rotRad=((group[0].rotation||0)*Math.PI)/180;
      const cosRef=Math.cos((refLat*Math.PI)/180);
      return prev.map(p=>{
        if(p.groupId!==groupId)return p;
        const dxM=(p.lng-refLng)*111320*cosRef,dyM=-(p.lat-refLat)*111320;
        const cx=dxM*Math.cos(rotRad)+dyM*Math.sin(rotRad);
        const cy=-dxM*Math.sin(rotRad)+dyM*Math.cos(rotRad);
        const ncx=cx*colScale,ncy=cy*rowScale;
        const ndxM=ncx*Math.cos(rotRad)-ncy*Math.sin(rotRad);
        const ndyM=ncx*Math.sin(rotRad)+ncy*Math.cos(rotRad);
        return{...p,lat:refLat-mToDegLat(ndyM),lng:refLng+mToDegLng(ndxM,refLat)};
      });
    });
  },[]);

  const[placingPanel,setPlacingPanel]=useState(false);
  // Tracks only the single panel just placed in the current Add session, so
  // clicking it again can quick-undo it without risking deletion of any
  // other (older/unrelated) panel that happens to still be selected.
  const[lastPlacedPanelId,setLastPlacedPanelId]=useState(null);
  const[pendingProduct,setPendingProduct]=useState(null);
  const[alignToast,setAlignToast]=useState(null);
  const alignToastTimer=useRef(null);

  const[showProposal,setShowProposal]=useState(false);
  const[showProposalCover,setShowProposalCover]=useState(false);
  const[showProposalDoc,setShowProposalDoc]=useState(false);
  const[mapScreenshot,setMapScreenshot]=useState(null);
  const[isEfficiencyOn,setIsEfficiencyOn]=useState(true);
  const[isSpacingOn,setIsSpacingOn]=useState(true);
  const[copySourcePanel,setCopySourcePanel]=useState(null);
  const[placingCopy,setPlacingCopy]=useState(false);
  const sharedArmGuard=useRef(false);

  const pitchNum=parseFloat(pitch)||0;
  const shadingTokenRef=useRef(null);

  const runShadingFetch=useCallback(async(lat,lng,areaSqm)=>{
    const token=Symbol();shadingTokenRef.current=token;
    setLoadingShading(true);
    try{
      const[nmResult,googleData]=await Promise.all([checkNearmapCoverage(lat,lng),fetchGoogleSolar(lat,lng)]);
      if(shadingTokenRef.current!==token)return;
      const{hasCoverage,surveyDate,captureTimeUTC}=nmResult;
      setHasNearmapCoverage(hasCoverage);setCheckingNearmapCoverage(false);
      if(surveyDate)setNearmapSurveyDate(surveyDate);
      if(captureTimeUTC)setNearmapCaptureTimeUTC(captureTimeUTC);
      let nmSolarData=null,nmAIData=null;
      if(hasCoverage){
        [nmSolarData,nmAIData]=await Promise.all([fetchNearmapSolar(lat,lng),fetchNearmapAI(lat,lng)]);
        if(shadingTokenRef.current!==token)return;
      }
      let parsed=null;
      if(nmSolarData)parsed=parseNearmapSolarData(nmSolarData,lat);
      if(!parsed&&googleData)parsed=parseSolarData(googleData,lat);
      if(parsed){
        setShadingLossPct(parsed.shadingLossPct);setEnergyLossKwh(parsed.energyLossKwh);
        setShadingSource(parsed.source);setSolarInsights(parsed);
        if(parsed.pitchDeg!=null)setPitch(String(parsed.pitchDeg));
        if(parsed.azimuthDeg!=null)setAzimuth(String(parsed.azimuthDeg));
        if(parsed.roofAreaSqm!=null){setRoofArea(String(parsed.roofAreaSqm));setRoofAreaFt((parsed.roofAreaSqm*SQ_M_TO_FT).toFixed(2));}
      }else{
        const loss=latFallback(lat),area=areaSqm>0?areaSqm:80;
        setShadingLossPct(loss);setEnergyLossKwh(Math.round((loss/100)*area*150*0.15));
        setShadingSource('latitude_estimate');setSolarInsights({shadingLossPct:loss,source:'latitude_estimate'});
      }
      if(nmAIData){const{trees:aiTrees}=parseNearmapAIFeatures(nmAIData);if(aiTrees.length>0){setTrees(prev=>[...prev.filter(t=>!String(t.id).startsWith('ai_')),...aiTrees]);}}
    }finally{if(shadingTokenRef.current===token)setLoadingShading(false);}
  },[]);

  useEffect(()=>{
    if(!confirmedLocation)return;
    const ll=getLatLngArray(confirmedLocation.latlng);if(!ll)return;
    // Seed a hemisphere-correct, equator-facing azimuth the moment we know
    // the site's latitude — real measurements (Solar API azimuthDeg below,
    // or the roof edges detected once Step 4 is drawn) override this.
    const baselineAz=equatorFacingAzimuth(ll[0]);
    setAzimuth(String(baselineAz));setSolarAzimuth(baselineAz);
    if(confirmedLocation.shadingLossPct!=null){
      setShadingLossPct(confirmedLocation.shadingLossPct);
      setEnergyLossKwh(confirmedLocation.energyLossKwh??null);
      setShadingSource(confirmedLocation.shadingSource??'latitude_estimate');
      setSolarInsights(confirmedLocation.solarInsights??null);
      if(confirmedLocation.pitchDeg!=null)setPitch(String(confirmedLocation.pitchDeg));
      if(confirmedLocation.azimuthDeg!=null)setAzimuth(String(confirmedLocation.azimuthDeg));
      if(confirmedLocation.roofAreaSqm!=null){setRoofArea(String(confirmedLocation.roofAreaSqm));setRoofAreaFt((confirmedLocation.roofAreaSqm*SQ_M_TO_FT).toFixed(2));}
      if(confirmedLocation.nearmapCoverage===true){
        const tok=Symbol();shadingTokenRef.current=tok;setLoadingShading(true);
        checkNearmapCoverage(ll[0],ll[1]).then(r=>{if(r.surveyDate)setNearmapSurveyDate(r.surveyDate);if(r.captureTimeUTC)setNearmapCaptureTimeUTC(r.captureTimeUTC);});
        Promise.all([fetchNearmapSolar(ll[0],ll[1]),fetchNearmapAI(ll[0],ll[1])]).then(([nmSol,nmAI])=>{
          if(shadingTokenRef.current!==tok)return;
          if(nmSol){const p=parseNearmapSolarData(nmSol,ll[0]);if(p){setShadingLossPct(p.shadingLossPct);setEnergyLossKwh(p.energyLossKwh);setShadingSource(p.source);setSolarInsights(p);if(p.pitchDeg!=null)setPitch(String(p.pitchDeg));if(p.azimuthDeg!=null)setAzimuth(String(p.azimuthDeg));if(p.roofAreaSqm!=null){setRoofArea(String(p.roofAreaSqm));setRoofAreaFt((p.roofAreaSqm*SQ_M_TO_FT).toFixed(2));}}}
          if(nmAI){const{trees:aT}=parseNearmapAIFeatures(nmAI);if(aT.length>0)setTrees(prev=>[...prev.filter(t=>!String(t.id).startsWith('ai_')),...aT]);}
          if(shadingTokenRef.current===tok)setLoadingShading(false);
        });
      }
    }else{setCheckingNearmapCoverage(true);setHasNearmapCoverage(null);runShadingFetch(ll[0],ll[1],parseFloat(roofArea)||80);}
    if(confirmedLocation.nearmapCoverage!=null){setHasNearmapCoverage(confirmedLocation.nearmapCoverage);setCheckingNearmapCoverage(false);}
  },[confirmedLocation]); // eslint-disable-line react-hooks/exhaustive-deps

  const prevAreaRef=useRef('0.00');
  useEffect(()=>{
    if(roofArea==='0.00'||roofArea===prevAreaRef.current)return;
    prevAreaRef.current=roofArea;
    if(!confirmedLocation)return;
    const ll=getLatLngArray(confirmedLocation.latlng),area=parseFloat(roofArea);
    if(!ll||!area||area<=0)return;
    if(shadingSource==='latitude_estimate'||shadingSource===null)runShadingFetch(ll[0],ll[1],area);
  },[roofArea,confirmedLocation,runShadingFetch,shadingSource]);

  const handleRoofDataFetched=(data,loading)=>{
    setIsLoadingNearmapData(loading);if(!data)return;
    setNearmapData(data);
    if(data.areaSqm)setRoofArea(data.areaSqm);
    if(data.areaSqft)setRoofAreaFt(data.areaSqft);
    if(data.projectedSqm)setProjectedArea(data.projectedSqm);
    if(!loading){if(data.pitch!=null)setPitch(String(data.pitch));if(data.azimuth!=null)setAzimuth(String(data.azimuth));if(data.material)setMaterial(data.material);}
  };

  const handleSetTotalDisplay=v=>{setRoofArea(v);setRoofAreaFt((parseFloat(v)*SQ_M_TO_FT).toFixed(2));setShowSelectionBox(false);};
  const handleSetTotalDisplayFt=v=>setRoofAreaFt(v);
  const handleSetProjectedDisplay=v=>setProjectedArea(v);
  const handleMeasureTypeChange=t=>{setMeasureType(t);if(t!=='none')setShowSelectionBox(false);};
  const handleEditModeChange=v=>setIsEditMode(v);
  const cancelTrimmerRef=useRef(null);
  const handleRegisterCancelTrimmer=fn=>{cancelTrimmerRef.current=fn;};
  const actionHistoryRef=useRef([]);

  const[obstructions,setObstructions]=useState([]);
  const handleObstructionAdded=(id,label)=>setObstructions(p=>[...p,{id,label}]);
  const handleDeleteObstruction=id=>{setObstructions(p=>p.filter(o=>o.id!==id));activeMap?.eachLayer(l=>{if(L.stamp(l)===id)removeLayerFully(activeMap,l);});};
  const[trimZones,setTrimZones]=useState([]);
  const handleTrimAdded=(id,lbl)=>setTrimZones(p=>[...p,{id,label:lbl}]);
  const handleDeleteTrim=id=>setTrimZones(p=>p.filter(t=>t.id!==id));
  const[trees,setTrees]=useState([]);
  const handleTreeAdded=(id,label,latlng)=>setTrees(p=>[...p,{id,label,latlng}]);
  const handleDeleteTree=id=>setTrees(p=>p.filter(t=>t.id!==id));
  const handleTreeRemoved=id=>setTrees(p=>p.filter(t=>t.id!==id));

  const[visitedSteps,setVisitedSteps]=useState(new Set([1]));
  const[formData,setFormData]=useState({firstName:'',lastName:'',phone:'',email:'',leadSource:'Website Enquiry',notes:''});

  // LeftSide/RightSide/MapToolbar unmount while the product modal is open
  // (`{!isModalOpen&&(...)}`), so their onMouseLeave never fires if the modal
  // opens while the cursor is still over one of them — isHoveringUI would
  // otherwise stay stuck true and silently block panel clicks (handlePanelClick
  // bails out early on it) for the rest of the session. Reset it on every
  // transition in/out of the modal so it always reflects reality once those
  // components are back in the DOM.
  const handleAddPanel=()=>{setIsModalOpen(true);setActiveAction('Add');setIsHoveringUI(false);setLastPlacedPanelId(null);};
  const handleProductSelected=product=>{
    setSelectedProduct(product);setPendingProduct(product);setIsModalOpen(false);setIsHoveringUI(false);
    if(activeAction==='Auto'){runAutoPlacement(product);return;}
    setPlacingPanel(true);setActiveAction('Add');setLastPlacedPanelId(null);
  };

  const getBestAzimuth=useCallback(()=>{
    const detected=detectDominantRoofAzimuth(activeMap);
    if(detected!=null)return detected;
    if(solarAzimuth!=null&&!isNaN(Number(solarAzimuth))&&Number(solarAzimuth)!==0)return Number(solarAzimuth);
    if(azimuth!=null&&!isNaN(Number(azimuth))&&Number(azimuth)!==0)return Number(azimuth);
    return computeAzimuthFromGeoJSON(capturedGeoJSON);
  },[activeMap,azimuth,solarAzimuth,capturedGeoJSON]);

  const computeAdjacentLatLng=useCallback((src,direction)=>{
    const rotRad=((src.rotation||0)*Math.PI)/180,isPortrait=src.orientation==='portrait';
    const slopeRad=((solarSlope||0)*Math.PI/180),rStep=rowStepForMount(src.mounting||'flush',slopeRad);
    const colStep=isPortrait?PANEL_H_M+PANEL_GAP_M:PANEL_W_M+PANEL_GAP_M,rowStep=isPortrait?PANEL_W_M+PANEL_GAP_M:rStep;
    let lx=0,ly=0;
    if(direction==='right')lx=colStep;if(direction==='left')lx=-colStep;if(direction==='bottom')ly=rowStep;if(direction==='top')ly=-rowStep;
    const dxM=lx*Math.cos(rotRad)-ly*Math.sin(rotRad),dyM=lx*Math.sin(rotRad)+ly*Math.cos(rotRad);
    return{lat:src.lat-mToDegLat(dyM),lng:src.lng+mToDegLng(dxM,src.lat)};
  },[]);

  const findPanelAt=useCallback((lat,lng,currentPanels)=>{
    const MIN_DIST=Math.min(PANEL_W_M,PANEL_H_M)*0.6;
    return currentPanels.find(p=>{const dLat=(p.lat-lat)*111320,dLng=(p.lng-lng)*111320*Math.cos((p.lat*Math.PI)/180);return Math.sqrt(dLat*dLat+dLng*dLng)<MIN_DIST;});
  },[]);
  const wouldOverlap=useCallback((lat,lng,currentPanels)=>!!findPanelAt(lat,lng,currentPanels),[findPanelAt]);

  const firstFreeSide=useCallback((anchor,currentPanels)=>{
    const r=((anchor.rotation||0)*Math.PI)/180;
    const dirs=[{dir:'right',wx:Math.cos(r),wy:Math.sin(r)},{dir:'left',wx:-Math.cos(r),wy:-Math.sin(r)},{dir:'bottom',wx:-Math.sin(r),wy:Math.cos(r)},{dir:'top',wx:Math.sin(r),wy:-Math.cos(r)}];
    dirs.sort((a,b)=>b.wx-a.wx||b.wy-a.wy);
    for(const{dir}of dirs){if(!hasNeighborInDirection(anchor,currentPanels,dir))return dir;}
    return null;
  },[]);

  const findBestAnchor=useCallback((currentPanels)=>{
    for(let i=currentPanels.length-1;i>=0;i--){const candidate=currentPanels[i];const dir=firstFreeSide(candidate,currentPanels);if(dir)return{source:candidate,direction:dir};}
    return null;
  },[firstFreeSide]);

  const resolveSafePosition=useCallback((proposedLat,proposedLng,currentPanels)=>{
    if(!wouldOverlap(proposedLat,proposedLng,currentPanels))return{lat:proposedLat,lng:proposedLng};
    const anchor=findBestAnchor(currentPanels);
    if(anchor){const adj=computeAdjacentLatLng(anchor.source,anchor.direction);if(!wouldOverlap(adj.lat,adj.lng,currentPanels))return adj;}
    return null;
  },[wouldOverlap,findBestAnchor,computeAdjacentLatLng]);

  const handleMapClickForPanels=useCallback(e=>{
    if(placingCopy&&copySourcePanel){
      const rotation=copySourcePanel.rotation??roofAzimuthToSvgRotation(getBestAzimuth());
      const safe=resolveSafePosition(e.latlng.lat,e.latlng.lng,panels);if(!safe)return;
      const np={...copySourcePanel,id:`${Date.now()}_${Math.random()}`,lat:safe.lat,lng:safe.lng,rotation};
      setPanels(prev=>[...prev,np]);setPanelCount(prev=>prev+1);setSelectedPanelIds(new Set([np.id]));return;
    }
    if(!placingPanel||!selectedProduct)return;
    const product=selectedProduct||pendingProduct;if(!product)return;
    const rotation=roofAzimuthToSvgRotation(getBestAzimuth());
    if(wouldOverlap(e.latlng.lat,e.latlng.lng,panels))return;
    const p={id:`${Date.now()}_${Math.random()}`,lat:e.latlng.lat,lng:e.latlng.lng,rotation,orientation:solarOrientation,product,slope:solarSlope,mounting:solarMounting,groupId:`g_${Date.now()}`};
    setPanels(prev=>[...prev,p]);setPanelCount(prev=>prev+1);setSelectedPanelIds(new Set([p.id]));setActiveGroupId(p.groupId);setLastPlacedPanelId(p.id);
    const az=getBestAzimuth();
    if(az!=null){const dir=azimuthToDirectionShort(az);setAlignToast(`Auto-aligned to ${dir} roof face (${Math.round(az)}°)`);clearTimeout(alignToastTimer.current);alignToastTimer.current=setTimeout(()=>setAlignToast(null),2800);}
  },[placingPanel,placingCopy,copySourcePanel,selectedProduct,pendingProduct,getBestAzimuth,wouldOverlap,resolveSafePosition,panels,solarOrientation,solarMounting,solarSlope]);

  // ── Auto Place: fill the SUNNIEST part of the roof outline measured in ───
  // Step 4, not the whole thing. Reads the live roof/obstruction polygons
  // straight off the Leaflet map (not the serialized capturedGeoJSON, which
  // can't tell a roof outline apart from an obstruction rectangle), packs a
  // candidate grid aligned to the roof azimuth, hard-excludes obstructions/
  // tree trunks/existing panels and anywhere mostly tree-shaded across the
  // day, then scores everything left the same way the sun-quality heatmap
  // colors it (estimateRoofHeatScore) and keeps only the top-scoring portion
  // — so panels cluster where the heatmap actually shows more sun instead of
  // covering the roof edge-to-edge regardless of quality.
  const MIN_SUN_EXPOSURE=0.6;
  const KEEP_FRACTION=0.6;
  const runAutoPlacement=useCallback(product=>{
    if(!activeMap)return;
    const{roofRings,obstructionRings}=scanRoofRings(activeMap);
    const centerLL=confirmedLocation?getLatLngArray(confirmedLocation.latlng):null;
    const centerLat=centerLL?centerLL[0]:null,centerLng=centerLL?centerLL[1]:null;
    const showMsg=msg=>{setAlignToast(msg);clearTimeout(alignToastTimer.current);alignToastTimer.current=setTimeout(()=>setAlignToast(null),3200);};
    if(roofRings.length===0){showMsg('No measured roof found — measure the roof outline in Step 4 first.');return;}
    let shadeSkipped=0,heatSkipped=0;

    const isPortrait=solarOrientation==='portrait';
    const slopeRad=((solarSlope||0)*Math.PI)/180;
    const colStep=isPortrait?PANEL_H_M+PANEL_GAP_M:PANEL_W_M+PANEL_GAP_M;
    const rowStep=isPortrait?PANEL_W_M+PANEL_GAP_M:rowStepForMount(solarMounting,slopeRad);
    const halfW=(isPortrait?PANEL_H_M:PANEL_W_M)/2,halfH=(isPortrait?PANEL_W_M:PANEL_H_M)/2;
    const EDGE_MARGIN_M=0.15;

    const pointInPoly=(x,y,poly)=>{
      let inside=false;
      for(let i=0,j=poly.length-1;i<poly.length;j=i++){
        const[xi,yi]=poly[i],[xj,yj]=poly[j];
        if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))inside=!inside;
      }
      return inside;
    };

    const newPanels=[];
    const detectedAzimuths=[];
    roofRings.forEach((ring,sectionIdx)=>{
      // 1) Detect this roof section's own angle from its drawn edges first —
      // only fall back to the property-level azimuth estimate if the shape
      // is too degenerate to read an edge from.
      const ringAzimuth=computeAzimuthFromLatLngRing(ring);
      const sectionAzimuth=ringAzimuth??getBestAzimuth();
      detectedAzimuths.push(sectionAzimuth);
      // 2) Align this section's panel grid to that detected angle.
      const rotation=roofAzimuthToSvgRotation(sectionAzimuth);
      const rotRad=(rotation*Math.PI)/180;
      const refLat=ring[0][0],refLng=ring[0][1];
      const toLocal=(lat,lng)=>{
        const dxM=(lng-refLng)*111320*Math.cos((refLat*Math.PI)/180),dyM=-(lat-refLat)*111320;
        return[dxM*Math.cos(rotRad)+dyM*Math.sin(rotRad),-dxM*Math.sin(rotRad)+dyM*Math.cos(rotRad)];
      };
      const localRing=ring.map(([lat,lng])=>toLocal(lat,lng));
      const localObstacles=obstructionRings.map(o=>o.map(([lat,lng])=>toLocal(lat,lng)));
      const localTrees=trees.map(t=>{
        const ll=Array.isArray(t.latlng)?t.latlng:[t.latlng.lat,t.latlng.lng];
        const[lx,ly]=toLocal(ll[0],ll[1]);
        return{lx,ly,r:TREE_DIAMETER_M/2+0.3};
      });
      const xs=localRing.map(p=>p[0]),ys=localRing.map(p=>p[1]);
      const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);

      const overlapsObstacle=(cx,cy)=>localObstacles.some(o=>{
        const oxs=o.map(p=>p[0]),oys=o.map(p=>p[1]);
        const ominX=Math.min(...oxs)-EDGE_MARGIN_M,omaxX=Math.max(...oxs)+EDGE_MARGIN_M;
        const ominY=Math.min(...oys)-EDGE_MARGIN_M,omaxY=Math.max(...oys)+EDGE_MARGIN_M;
        return(cx+halfW)>ominX&&(cx-halfW)<omaxX&&(cy+halfH)>ominY&&(cy-halfH)<omaxY;
      });
      const overlapsTree=(cx,cy)=>localTrees.some(t=>{
        const nx=Math.max(cx-halfW,Math.min(t.lx,cx+halfW)),ny=Math.max(cy-halfH,Math.min(t.ly,cy+halfH));
        const dx=t.lx-nx,dy=t.ly-ny;
        return Math.sqrt(dx*dx+dy*dy)<t.r;
      });
      const overlapsExisting=(cx,cy)=>panels.some(p=>{
        const[plx,ply]=toLocal(p.lat,p.lng);
        return Math.abs(plx-cx)<(halfW+PANEL_W_M/2)&&Math.abs(ply-cy)<(halfH+PANEL_H_M/2);
      });

      const groupId=`auto_${Date.now()}_${sectionIdx}`;
      const candidates=[];
      for(let cy=minY+EDGE_MARGIN_M+halfH;cy<=maxY-EDGE_MARGIN_M-halfH;cy+=rowStep){
        for(let cx=minX+EDGE_MARGIN_M+halfW;cx<=maxX-EDGE_MARGIN_M-halfW;cx+=colStep){
          const corners=[[cx-halfW,cy-halfH],[cx+halfW,cy-halfH],[cx+halfW,cy+halfH],[cx-halfW,cy+halfH]];
          if(!corners.every(([x,y])=>pointInPoly(x,y,localRing)))continue;
          if(overlapsObstacle(cx,cy)||overlapsTree(cx,cy)||overlapsExisting(cx,cy))continue;
          const dxM=cx*Math.cos(rotRad)-cy*Math.sin(rotRad),dyM=cx*Math.sin(rotRad)+cy*Math.cos(rotRad);
          const lat=refLat-mToDegLat(dyM),lng=refLng+mToDegLng(dxM,refLat);
          // Hard exclude: mostly tree-shaded across the day.
          const exposure=estimateSunExposure(lat,lng,trees,treeHeightM);
          if(exposure<MIN_SUN_EXPOSURE){shadeSkipped++;continue;}
          // Score by the same sun-quality data the heatmap renders with —
          // ranking happens after every section's candidates are gathered.
          const heat=estimateRoofHeatScore(lat,lng,centerLat,centerLng,solarInsights,shadingLossPct);
          candidates.push({lat,lng,heat});
        }
      }
      candidates.sort((a,b)=>b.heat-a.heat);
      const keepCount=candidates.length?Math.max(1,Math.ceil(candidates.length*KEEP_FRACTION)):0;
      heatSkipped+=Math.max(0,candidates.length-keepCount);
      candidates.slice(0,keepCount).forEach(c=>{
        newPanels.push({
          id:`${Date.now()}_${Math.random()}`,
          lat:c.lat,lng:c.lng,
          rotation,orientation:solarOrientation,product,slope:solarSlope,mounting:solarMounting,groupId,
        });
      });
    });

    if(newPanels.length===0){
      const shadeNote=shadeSkipped>0?' — the rest is too tree-shaded; trim or remove trees to use it.':'';
      showMsg(`No sunny room found for a panel${shadeNote||' — check obstructions/trees or try a different orientation.'}`);
      return;
    }
    setPanels(prev=>[...prev,...newPanels]);
    setPanelCount(prev=>prev+newPanels.length);
    setSelectedPanelIds(new Set(newPanels.map(p=>p.id)));
    setActiveGroupId(newPanels[newPanels.length-1].groupId);
    setActiveAction(null);
    const az=detectedAzimuths[0];
    const azLabel=az!=null?` · aligned to ${azimuthToDirectionShort(az)} (${Math.round(az)}°)`:'';
    const skipBits=[];
    if(shadeSkipped>0)skipBits.push(`${shadeSkipped} tree-shaded`);
    if(heatSkipped>0)skipBits.push(`${heatSkipped} lower-sun`);
    const skipLabel=skipBits.length?` · skipped ${skipBits.join(', ')} spot${skipBits.length===1&&(shadeSkipped+heatSkipped)===1?'':'s'}`:'';
    showMsg(`Auto-placed ${newPanels.length} panel${newPanels.length===1?'':'s'} in the sunniest area${azLabel}${skipLabel}`);
  },[activeMap,getBestAzimuth,solarOrientation,solarSlope,solarMounting,trees,treeHeightM,panels,confirmedLocation,solarInsights,shadingLossPct]);

  const handleAutoPlace=()=>{
    setPlacingPanel(false);setPlacingCopy(false);setCopySourcePanel(null);setSelectedPanelIds(new Set());
    if(!selectedProduct){setIsModalOpen(true);setActiveAction('Auto');setIsHoveringUI(false);return;}
    runAutoPlacement(selectedProduct);
  };

  useEffect(()=>{
    const onKey=e=>{
      if(e.key==='Escape'){
        if(placingPanel){setPlacingPanel(false);setSelectedProduct(null);setPendingProduct(null);setActiveAction(null);setLastPlacedPanelId(null);}
        if(placingCopy){setPlacingCopy(false);setCopySourcePanel(null);setActiveAction(null);}
        if(activeStringId){setActiveStringId(null);setActiveAction(null);}
      }
    };
    window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);
  },[placingPanel,placingCopy,activeStringId]);

  const handleRotatePanel=()=>{setPanels(prev=>prev.map(p=>(selectedPanelIds.size===0||selectedPanelIds.has(p.id))?{...p,rotation:((p.rotation||0)+15)%360}:p));setActiveAction('Rotate');};
  // Deletes whichever array/panel is currently selected. Requires a
  // selection first (click a panel to select its array) rather than arming
  // a persistent "next click deletes" mode, so re-selecting a previously
  // created array always just selects it instead of deleting it.
  const handleDeletePanel=()=>{
    if(selectedPanelIds.size===0)return;
    const toDelete=new Set();
    selectedPanelIds.forEach(id=>{
      const p=panels.find(pp=>pp.id===id);
      if(p?.groupId)panels.filter(pp=>pp.groupId===p.groupId).forEach(pp=>toDelete.add(pp.id));
      else toDelete.add(id);
    });
    setPanels(prev=>prev.filter(p=>!toDelete.has(p.id)));
    setPanelCount(prev=>Math.max(0,prev-toDelete.size));
    setSelectedPanelIds(new Set());
    setActiveAction(null);
  };
  const handleCopyPanel=()=>{
    if(selectedPanelId){const src=panels.find(p=>p.id===selectedPanelId);if(src){setCopySourcePanel(src);setPlacingCopy(true);setPlacingPanel(false);setActiveAction('Copy');return;}}
    setActiveAction('Copy');
  };
  const handleAlignToRoof=()=>{const svgRot=roofAzimuthToSvgRotation(getBestAzimuth());setPanels(prev=>prev.map(p=>(selectedPanelIds.size===0||selectedPanelIds.has(p.id))?{...p,rotation:svgRot}:p));};

  // ── MPPT / String wiring ───────────────────────────────────────────────
  // MPPTs are containers (one per inverter input). Strings are ordered
  // chains of panels wired in series that belong to one MPPT — "Add String"
  // drops the map into a picking mode (activeAction='AddString') where each
  // click appends the next panel to the chain, drawing a connecting line
  // between panel centers as you go (see the overlay <g> in PanelsMapLayer).
  const handleAddString=mpptId=>{
    let targetId=mpptId??activeMpptId;
    if(!targetId){
      targetId=`mppt_${Date.now()}`;
      setMppts(prev=>[...prev,{id:targetId,label:`MPPT ${prev.length+1}`,color:MPPT_COLORS[mppts.length%MPPT_COLORS.length]}]);
    }
    const sid=`str_${Date.now()}`;
    setStrings(prev=>[...prev,{id:sid,mpptId:targetId,panelIds:[]}]);
    setPlacingPanel(false);setPlacingCopy(false);setCopySourcePanel(null);setSelectedPanelIds(new Set());
    setActiveMpptId(targetId);setActiveStringId(sid);setActiveAction('AddString');
  };
  // "Add MPPT" always creates a brand-new MPPT (unlike "Add String", which
  // targets whichever MPPT is currently selected) and immediately drops the
  // map into picking mode for its first string, so panels show the pickable
  // center dot right away instead of the button silently doing nothing visible.
  const handleAddMppt=()=>{
    const id=`mppt_${Date.now()}`;
    const color=MPPT_COLORS[mppts.length%MPPT_COLORS.length];
    setMppts(prev=>[...prev,{id,label:`MPPT ${prev.length+1}`,color}]);
    handleAddString(id);
  };
  const handleSelectMppt=id=>{if(!activeStringId)setActiveMpptId(id);};
  const handleDeleteMppt=id=>{
    setMppts(prev=>prev.filter(m=>m.id!==id));
    setStrings(prev=>prev.filter(s=>s.mpptId!==id));
    if(activeMpptId===id)setActiveMpptId(null);
    if(strings.find(s=>s.id===activeStringId)?.mpptId===id){setActiveStringId(null);setActiveAction(null);}
  };
  const handleDoneString=()=>{
    setStrings(prev=>prev.filter(s=>s.id!==activeStringId||s.panelIds.length>0));
    setActiveStringId(null);setActiveAction(null);
  };

  // ── Design duplication / switching (step 5 only — see `designs` above) ──
  const handleDuplicateProject=useCallback(()=>{
    const fields={panels,mppts,strings,activeGroupId,activeMpptId,selectedProduct,solarMounting,solarSlope,solarOrientation,solarAzimuth};
    const newId=`design_${Date.now()}`;
    const sourceName=designs.find(d=>d.id===activeDesignId)?.name||'Design';
    setDesigns(prev=>[
      ...prev.map(d=>d.id===activeDesignId?{...d,...fields}:d),
      {id:newId,name:`${sourceName} Copy`,...fields},
    ]);
    setActiveDesignId(newId);
  },[designs,activeDesignId,panels,mppts,strings,activeGroupId,activeMpptId,selectedProduct,solarMounting,solarSlope,solarOrientation,solarAzimuth]);

  const handleSwitchDesign=useCallback(id=>{
    if(id===activeDesignId)return;
    const fields={panels,mppts,strings,activeGroupId,activeMpptId,selectedProduct,solarMounting,solarSlope,solarOrientation,solarAzimuth};
    const saved=designs.map(d=>d.id===activeDesignId?{...d,...fields}:d);
    const target=saved.find(d=>d.id===id);
    if(!target)return;
    setDesigns(saved);
    setPanels(target.panels||[]);
    setMppts(target.mppts||[]);
    setStrings(target.strings||[]);
    setActiveGroupId(target.activeGroupId??null);
    setActiveMpptId(target.activeMpptId??null);
    setSelectedProduct(target.selectedProduct??null);
    setSolarMounting(target.solarMounting??'flush');
    setSolarSlope(target.solarSlope??22);
    setSolarOrientation(target.solarOrientation??'landscape');
    setSolarAzimuth(target.solarAzimuth??180);
    setActiveDesignId(id);
    // Clear transient placement/selection UI so nothing references stale ids.
    setSelectedPanelIds(new Set());setPlacingPanel(false);setPlacingCopy(false);
    setCopySourcePanel(null);setActiveStringId(null);setActiveAction(null);
  },[designs,activeDesignId,panels,mppts,strings,activeGroupId,activeMpptId,selectedProduct,solarMounting,solarSlope,solarOrientation,solarAzimuth]);

  // Full per-design list for the proposal viewer's tabs — every design's
  // layout fields, with the currently-active one patched to its live state
  // (the `designs` array itself only gets that design's latest fields written
  // back on the next switch/duplicate, so reading it directly here would show
  // stale panels for whichever design is presently open).
  const designsForProposal=useMemo(()=>designs.map(d=>d.id===activeDesignId?{
    ...d,panels,mppts,strings,activeGroupId,activeMpptId,selectedProduct,solarMounting,solarSlope,solarOrientation,solarAzimuth,
  }:d),[designs,activeDesignId,panels,mppts,strings,activeGroupId,activeMpptId,selectedProduct,solarMounting,solarSlope,solarOrientation,solarAzimuth]);

  const handleTogglePanelInString=panelId=>{
    if(!activeStringId)return;
    setStrings(prev=>{
      const current=prev.find(s=>s.id===activeStringId);
      const alreadyInActive=!!current?.panelIds.includes(panelId);
      return prev.map(s=>{
        if(s.id===activeStringId){
          if(alreadyInActive){const idx=s.panelIds.indexOf(panelId);return{...s,panelIds:s.panelIds.slice(0,idx)};}
          return{...s,panelIds:[...s.panelIds,panelId]};
        }
        // Stealing a panel into the string being drawn removes it from
        // whichever other string it belonged to — a panel wires to one
        // MPPT input at a time.
        if(!alreadyInActive&&s.panelIds.includes(panelId))return{...s,panelIds:s.panelIds.filter(id=>id!==panelId)};
        return s;
      });
    });
  };

  // ── Global orientation switch (System Design panel) ──────────────────────
  // Re-tiles EVERY already-placed panel to the new orientation, one group at
  // a time, anchored on each group's first panel. Keeping each panel's
  // (col,row) grid index stable while swapping the row/col step sizes for
  // the new footprint is what prevents panels from overlapping after the flip.
  const handleGlobalOrientationChange=(orient)=>{
    setPanels(prev=>{
      const groups=new Map();
      prev.forEach(p=>{const gid=p.groupId||p.id;if(!groups.has(gid))groups.set(gid,[]);groups.get(gid).push(p);});
      const next=new Map();
      groups.forEach(groupPanels=>{
        const anchor=groupPanels[0],currentOrient=anchor.orientation||'landscape';
        if(currentOrient===orient){groupPanels.forEach(p=>next.set(p.id,p));return;}
        const rotRad=((anchor.rotation||0)*Math.PI)/180;
        const oldColStep=currentOrient==='landscape'?PANEL_W_M+PANEL_GAP_M:PANEL_H_M+PANEL_GAP_M;
        const oldRowStep=currentOrient==='landscape'?PANEL_H_M+PANEL_GAP_M:PANEL_W_M+PANEL_GAP_M;
        const newColStep=orient==='landscape'?PANEL_W_M+PANEL_GAP_M:PANEL_H_M+PANEL_GAP_M;
        const newRowStep=orient==='landscape'?PANEL_H_M+PANEL_GAP_M:PANEL_W_M+PANEL_GAP_M;
        groupPanels.forEach(p=>{
          const dLng_m=(p.lng-anchor.lng)*111320*Math.cos(anchor.lat*Math.PI/180),dLat_m=(p.lat-anchor.lat)*111320;
          const lx=dLng_m*Math.cos(rotRad)-dLat_m*Math.sin(rotRad),ly=-dLng_m*Math.sin(rotRad)-dLat_m*Math.cos(rotRad);
          const col=Math.round(lx/oldColStep),row=Math.round(ly/oldRowStep);
          const nlx=col*newColStep,nly=row*newRowStep;
          const ndxM=nlx*Math.cos(rotRad)-nly*Math.sin(rotRad),ndyM=nlx*Math.sin(rotRad)+nly*Math.cos(rotRad);
          next.set(p.id,{...p,orientation:orient,lat:anchor.lat-mToDegLat(ndyM),lng:anchor.lng+mToDegLng(ndxM,anchor.lat)});
        });
      });
      return prev.map(p=>next.get(p.id)||p);
    });
  };

  useEffect(()=>{
    const saved=localStorage.getItem('roofing_project_draft');if(!saved)return;
    try{const p=JSON.parse(saved);
      if(p.formData)setFormData(p.formData);if(p.material)setMaterial(p.material);if(p.pitch)setPitch(p.pitch);if(p.azimuth!=null)setAzimuth(p.azimuth);
      if(p.roofArea)setRoofArea(p.roofArea);if(p.roofAreaFt)setRoofAreaFt(p.roofAreaFt);if(p.projectedArea)setProjectedArea(p.projectedArea);
      if(p.measureType)setMeasureType(p.measureType);if(p.confirmedLocation)setConfirmedLocation(p.confirmedLocation);if(p.capturedGeoJSON)setCapturedGeoJSON(p.capturedGeoJSON);
      if(p.hasNearmapCoverage!=null)setHasNearmapCoverage(p.hasNearmapCoverage);
      if(p.shadingToggles)setShadingToggles({trees:true,objects:true,heatmap:true,divideRoof:false,...p.shadingToggles});
      if(p.shadingTimeValue!=null)setShadingTimeValue(p.shadingTimeValue);
      if(p.shadingLossPct!=null)setShadingLossPct(p.shadingLossPct);if(p.energyLossKwh!=null)setEnergyLossKwh(p.energyLossKwh);
      if(p.shadingSource)setShadingSource(p.shadingSource);if(p.solarInsights)setSolarInsights(p.solarInsights);
    }catch(_){}
  },[]);

  useEffect(()=>{
    setVisitedSteps(p=>new Set([...p,step]));
    if(step===4){if(confirmedLocation)setShowSelectionBox(true);if(activeMap)setTimeout(()=>{try{activeMap.invalidateSize();}catch(_){}},50);}
    if(step===5){
      setShowSelectionBox(false);
      if(activeMap){const gj=captureGeoJSON(activeMap);if(gj){setCapturedGeoJSON(gj);localStorage.setItem('roofing_map_layers',JSON.stringify(gj));}}
      else{const s=localStorage.getItem('roofing_map_layers');if(s&&!capturedGeoJSON){try{setCapturedGeoJSON(JSON.parse(s));}catch(_){}}}
      if(activeMap)setTimeout(()=>{try{activeMap.invalidateSize();}catch(_){}},100);
    }
  },[step]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(()=>{if(activeMap&&confirmedLocation&&(step===4||step===5)){const latlng=getLatLngArray(confirmedLocation.latlng);if(!latlng)return;setTimeout(()=>{try{activeMap.invalidateSize();activeMap.flyTo(latlng,20,{duration:1.2});}catch(_){}},300);}
  },[activeMap]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(()=>{
    const lat=confirmedLocation?(getLatLngArray(confirmedLocation.latlng)||[])[0]:null;
    const lng=confirmedLocation?(getLatLngArray(confirmedLocation.latlng)||[])[1]:null;
    if(!activeMap||!showSelectionBox||step!==4||lat==null||lng==null){setSelBoxScreenPx(null);return;}
    const update=()=>{const pt=activeMap.latLngToContainerPoint([lat,lng]);setSelBoxScreenPx({x:pt.x,y:pt.y});};
    const tid=setTimeout(update,65);
    activeMap.on('move zoom resize',update);
    return()=>{clearTimeout(tid);activeMap.off('move zoom resize',update);};
  },[activeMap,showSelectionBox,step,confirmedLocation]);

  const saveDraft=()=>{
    const gj=activeMap?captureGeoJSON(activeMap):capturedGeoJSON;if(gj)localStorage.setItem('roofing_map_layers',JSON.stringify(gj));
    localStorage.setItem('roofing_project_draft',JSON.stringify({formData,material,pitch,azimuth,roofArea,roofAreaFt,projectedArea,measureType,confirmedLocation,capturedGeoJSON:gj||capturedGeoJSON,hasNearmapCoverage,shadingToggles,shadingTimeValue,shadingLossPct,energyLossKwh,shadingSource,solarInsights}));
  };

  const captureMapCrop=useCallback(async(currentStep)=>{
    if(!activeMap)return;
    try{
      const container=activeMap.getContainer();let cx,cy,cw,ch;
      if(currentStep===4){const SIZE=200,pad=18;const center=activeMap.getCenter();const centerPx=activeMap.latLngToContainerPoint([center.lat,center.lng]);cx=Math.max(0,centerPx.x-SIZE/2-pad);cy=Math.max(0,centerPx.y-SIZE/2-pad);cw=SIZE+pad*2;ch=SIZE+pad*2;}
      else{cx=0;cy=0;cw=container.offsetWidth;ch=container.offsetHeight;}
      const full=await html2canvas(container,{useCORS:true,allowTaint:true,scale:1,logging:false,backgroundColor:'#1e293b'});
      const makeCanvas=(w,h,sx,sy,sw2,sh2)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(full,sx,sy,sw2,sh2,0,0,w,h);return c;};
      const safeCW=Math.min(cw,full.width-cx),safeCH=Math.min(ch,full.height-cy);
      if(safeCW<10||safeCH<10)return;
      const hiRes=makeCanvas(720,Math.round(720*(safeCH/safeCW)),cx,cy,safeCW,safeCH);
      const thumb=makeCanvas(240,Math.round(240*(safeCH/safeCW)),cx,cy,safeCW,safeCH);
      setMapScreenshot({hires:hiRes.toDataURL('image/jpeg',0.72),thumb:thumb.toDataURL('image/jpeg',0.30)});
    }catch(_){}
  },[activeMap]);

  // Minimum time the step-transition spinner stays up, so it's actually
  // visible even on Back (which has no real async work) instead of only
  // flashing on Next when captureMapCrop happens to be slow.
  const MIN_STEP_TRANSITION_MS=350;
  const handleNext=useCallback(async()=>{
    setStepTransitioning(true);
    const started=Date.now();
    try{
      saveDraft();
      if(step===2&&!confirmedLocation)return;
      if((step===4||step===5)&&activeMap)await captureMapCrop(step);
      if(step<totalSteps)setStep(p=>p+1);
    }finally{
      const elapsed=Date.now()-started;
      if(elapsed<MIN_STEP_TRANSITION_MS)await new Promise(r=>setTimeout(r,MIN_STEP_TRANSITION_MS-elapsed));
      setStepTransitioning(false);
    }
  },[step,confirmedLocation,saveDraft,captureMapCrop,activeMap,totalSteps]);

  const handleBack=useCallback(async()=>{
    setStepTransitioning(true);
    const started=Date.now();
    try{
      saveDraft();
      if(step>1)setStep(p=>p-1);
    }finally{
      const elapsed=Date.now()-started;
      if(elapsed<MIN_STEP_TRANSITION_MS)await new Promise(r=>setTimeout(r,MIN_STEP_TRANSITION_MS-elapsed));
      setStepTransitioning(false);
    }
  },[step,saveDraft]);

  // ── Reset direction/date on new address ────────────────────────────────
  const handleLocationConfirmed=loc=>{
    const normalizedLoc={...loc,latlng:Array.isArray(loc.latlng)?loc.latlng:(loc.lat!=null&&loc.lng!=null?[loc.lat,loc.lng]:loc.latlng)};
    // Always start new addresses top-down / latest imagery
    setNearmapDirection('vertical');
    setNearmapCaptureDate(null);
    if(loc.shadingLossPct!=null){setShadingLossPct(loc.shadingLossPct);setShadingSource(loc.shadingSource??'latitude_estimate');setSolarInsights(loc.solarInsights??null);}
    if(loc.energyLossKwh!=null)setEnergyLossKwh(loc.energyLossKwh);
    if(loc.pitchDeg!=null)setPitch(String(loc.pitchDeg));
    if(loc.azimuthDeg!=null)setAzimuth(String(loc.azimuthDeg));
    if(loc.roofAreaSqm!=null){setRoofArea(String(loc.roofAreaSqm));setRoofAreaFt((loc.roofAreaSqm*SQ_M_TO_FT).toFixed(2));}
    if(loc.nearmapCoverage!=null){setHasNearmapCoverage(loc.nearmapCoverage);setCheckingNearmapCoverage(false);}
    // New address — real shading data (if any) belonged to the old one.
    setRealShadeGrid(null);setRealFluxMap(null);setDataLayersStatus('idle');setSunRayTarget(null);
    setConfirmedLocation(normalizedLoc);
    setStep(3);
  };

  useEffect(()=>{
    if(!activeMap)return;
    const cloneLL=(layer)=>{try{return layer.getLatLngs?JSON.parse(JSON.stringify(layer.getLatLngs())):{lat:layer.getLatLng().lat,lng:layer.getLatLng().lng};}catch(_){return null;}};
    const attachEdit=(layer)=>{
      layer.on('pm:enable',()=>{layer._hSnap=cloneLL(layer);});
      layer.on('pm:dragstart',()=>{layer._hDragSnap=cloneLL(layer);layer._hJustDragged=false;});
      layer.on('pm:dragend',()=>{if(layer._hDragSnap!=null){actionHistoryRef.current.push({type:'drag',layer,prev:layer._hDragSnap});layer._hDragSnap=null;layer._hJustDragged=true;}});
      layer.on('pm:edit',()=>{if(layer._hJustDragged){layer._hJustDragged=false;return;}if(layer._hSnap!=null){actionHistoryRef.current.push({type:'edit',layer,prev:layer._hSnap});layer._hSnap=cloneLL(layer);}});
    };
    const onPmCreate=({layer})=>{actionHistoryRef.current.push({type:'create',layer});attachEdit(layer);};
    activeMap.on('pm:create',onPmCreate);return()=>activeMap.off('pm:create',onPmCreate);
  },[activeMap]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleUndo=()=>{
    if(!activeMap)return;const history=actionHistoryRef.current;if(!history.length)return;
    const action=history.pop();
    if(action.type==='create'){removeLayerFully(activeMap,action.layer);setObstructions(p=>p.filter(o=>o.id!==L.stamp(action.layer)));if(action.layer._isTreeMarker)setTrees(p=>p.filter(t=>t.id!==L.stamp(action.layer)));setMeasureKey(p=>p+1);}
    else if(action.type==='fn'){action.undo();setMeasureKey(p=>p+1);}
    else{try{const l=action.layer;if(Array.isArray(action.prev))l.setLatLngs(action.prev);else if(action.prev)l.setLatLng(action.prev);l.redraw?.();}catch(_){}setMeasureKey(p=>p+1);}
  };
  const handlePushUndoHistory=useCallback(entry=>{actionHistoryRef.current.push(entry);},[]);
  const clearAll=()=>{
    if(!activeMap)return;
    const orphans=[];activeMap.eachLayer(l=>{if(l._isObstructionLabel||l._isRectangleEdgeLabel||l._isRotateHandle)orphans.push(l);});
    orphans.forEach(l=>{try{activeMap.removeLayer(l);}catch(_){}});
    activeMap.eachLayer(l=>{if(l._isTreeMarker){try{activeMap.removeLayer(l);}catch(_){}}});
    getDrawnLayers(activeMap).forEach(l=>removeLayerFully(activeMap,l));
    setObstructions([]);setTrees([]);setTrimZones([]);setRoofArea('0.00');setRoofAreaFt('0.00');setProjectedArea('0.00');
    setNearmapData(null);setIsLoadingNearmapData(false);setMeasureType('none');setIsEditMode(false);
    setShowSelectionBox(false);setCapturedGeoJSON(null);localStorage.removeItem('roofing_map_layers');actionHistoryRef.current=[];
  };
  const handleRestartDesign=()=>{clearAll();activeMap?.pm?.disableDraw();if(activeMap)activeMap.getContainer().style.cursor='';};
  const handleRecalculate=()=>setMeasureKey(p=>p+1);
  const handleZoomIn=()=>{if(!activeMap)return;const z=activeMap.getZoom();if(z<25)activeMap.setZoom(z+1);};
  const handleZoomOut=()=>activeMap?.zoomOut();
  const handleCancelTrimmer=()=>cancelTrimmerRef.current?.();

  const mapInitialCenter=confirmedLocation?getLatLngArray(confirmedLocation.latlng)??[-33.8688,151.2093]:[-33.8688,151.2093];
  const isPlacingPanel=step===5&&(placingPanel||placingCopy)&&!isHoveringUI&&!isModalOpen;
  const mapVisible=step===4||step===5;
  const useNearmap=hasNearmapCoverage===true;
  const confirmedLat=confirmedLocation?(getLatLngArray(confirmedLocation.latlng)||[])[0]:null;
  const confirmedLng=confirmedLocation?(getLatLngArray(confirmedLocation.latlng)||[])[1]:null;
  // Tree shadows should match the photo's own sun angle, not "today" — only
  // possible when Nearmap imagery (which exposes a real capture date) is in
  // view. Google/Esri fallback imagery has no disclosed capture date.
  const treeShadowCaptureDate=useNearmap?(nearmapCaptureDate||nearmapSurveyDate||null):null;

  // ── Real shading data (Google Solar API dataLayers GeoTIFFs) ───────────
  // Lazy: only fetched the first time the user actually enables Shading
  // Analysis for the currently confirmed address, not on every address
  // confirm — 13 GeoTIFF downloads is much heavier than buildingInsights.
  useEffect(()=>{
    if(!shadingEnabled||confirmedLat==null||confirmedLng==null||dataLayersStatus!=='idle')return;
    let cancelled=false;
    setDataLayersStatus('loading');
    fetchRealShadingData(confirmedLat,confirmedLng,GOOGLE_SOLAR_API_KEY).then(result=>{
      if(cancelled)return;
      if(result?.grid&&result?.fluxMap){
        setRealShadeGrid(result.grid);setRealFluxMap(result.fluxMap);setDataLayersStatus('ready');
      }else{
        setDataLayersStatus('unavailable');
      }
    }).catch(()=>{if(!cancelled)setDataLayersStatus('unavailable');});
    return()=>{cancelled=true;};
  },[shadingEnabled,confirmedLat,confirmedLng,dataLayersStatus]);

  // ── Fetch capture-date history once Nearmap coverage is confirmed ──────
  // useNearmap gates the fetch so it only fires when the point has coverage.
  const { dates: nearmapDates, loading: nearmapDatesLoading } = useNearmapCoverageHistory(
    useNearmap ? confirmedLat : null,
    useNearmap ? confirmedLng : null,
    NEARMAP_API_KEY,
  );

  // Real capture-window midpoint (UTC) for whichever survey is on screen —
  // the selected historical date if the user picked one, else the default
  // latest survey. This is what lets the shadow match the actual photo's
  // time of day, not just its date.
  const activeNearmapSurvey=nearmapCaptureDate?nearmapDates.find(d=>d.captureDate===nearmapCaptureDate):null;
  const treeShadowCaptureTimeUTC=useNearmap
    ? (activeNearmapSurvey?isoMidpoint(activeNearmapSurvey.firstPhotoTime,activeNearmapSurvey.lastPhotoTime):nearmapCaptureTimeUTC)
    : null;

  // Auto-sync the shading time slider to the real capture time the first
  // time it becomes known for the survey currently on screen, so the default
  // shadow matches reality. The user can still drag the slider afterward —
  // this only fires again when the underlying survey/time changes.
  const autoSyncedCaptureTimeRef=useRef(null);
  useEffect(()=>{
    if(!treeShadowCaptureTimeUTC||confirmedLng==null)return;
    if(autoSyncedCaptureTimeRef.current===treeShadowCaptureTimeUTC)return;
    autoSyncedCaptureTimeRef.current=treeShadowCaptureTimeUTC;
    const hm=utcToApproxLocalHM(treeShadowCaptureTimeUTC,confirmedLng);
    if(!hm)return;
    const pct=Math.max(0,Math.min(100,Math.round(((hm.hour-6)*60+hm.minute)/720*100)));
    setShadingTimeValue(pct);
  },[treeShadowCaptureTimeUTC,confirmedLng]);

  const showShadingOnMap=(step===4||step===5)&&shadingEnabled;
  const heatmapOpacity=(shadingToggles?.heatmap??true)?0.75:0;
  const showTrees=shadingToggles?.trees??true;
  const showObjects=shadingToggles?.objects??true;
  const showDivideRoof=showShadingOnMap&&(shadingToggles?.divideRoof??false);

  return (
    <div style={S.app}>
      <style>{globalStyle}</style>
      <ProposalViewer/>
      <div style={S.fixedHead}><UpperProgressBar currentStep={step} onClose={()=>{}} onSaveDraft={saveDraft}/></div>

      <main style={S.main}>
        <div style={{...S.scrollStep,display:step===1?'flex':'none'}}>
          <div style={S.inner}><CustomerForm formData={formData} setFormData={setFormData}/></div>
          <div style={{height:'120px',flexShrink:0}}/>
        </div>

        <div style={{flex:1,width:'100%',overflow:'auto',display:step===2?'flex':'none',flexDirection:'column',alignItems:'center',justifyContent:'flex-start',paddingTop:'32px',height:'100%'}}>
          <PropertyLocation
            nearmapApiKey={NEARMAP_API_KEY}
            googleSolarApiKey={GOOGLE_SOLAR_API_KEY}
            onConfirm={handleLocationConfirmed}
            initialAddress={confirmedLocation?.address||formData.address||''}
          />
        </div>

        <div style={{...S.scrollStep,display:step===3?'flex':'none',alignItems:'center'}}>
          <EnergyConsumptionProfile/>
          <div style={{height:'120px',flexShrink:0}}/>
        </div>

        <div style={{width:'100%',height:'100%',position:'relative',flex:1,display:mapVisible?'flex':'none',flexDirection:'column'}}>

          {step===4&&(<>
            <LeftPanel
              step={4}
              activeMap={activeMap} nearmapApiKey={NEARMAP_API_KEY} googleSolarApiKey={GOOGLE_SOLAR_API_KEY}
              onBack={()=>setStep(5)} onRestartDesign={handleRestartDesign} onRecalculate={handleRecalculate}
              onObstructionAdded={handleObstructionAdded} onTreeAdded={handleTreeAdded}
              onTreeRemoved={handleTreeRemoved} onTrimAdded={handleTrimAdded}
              onRegisterCancelTrimmer={handleRegisterCancelTrimmer}
              onPushUndoHistory={handlePushUndoHistory}
              shadingEnabled={shadingEnabled} setShadingEnabled={setShadingEnabled}
              shadingToggles={shadingToggles} setShadingToggles={setShadingToggles}
              shadingTimeValue={shadingTimeValue} setShadingTimeValue={setShadingTimeValue}
              shadingLossPct={shadingLossPct} energyLossKwh={energyLossKwh}
              shadingSource={shadingSource} solarInsights={solarInsights}
              realShadeGrid={realShadeGrid} realFluxMap={realFluxMap} dataLayersStatus={dataLayersStatus}
              onSunRaySelect={(month,hour)=>setSunRayTarget({month,hour})}
              confirmedLat={confirmedLat} confirmedLng={confirmedLng}
              pitchDeg={pitchNum} azimuthDeg={parseFloat(azimuth)||180} roofAreaSqm={parseFloat(roofArea)||80}
              treeCount={trees.length} obstCount={obstructions.length}
              treeHeightM={treeHeightM} setTreeHeightM={setTreeHeightM}
            />
            <RightPanel material={material} setMaterial={setMaterial} pitch={pitch} setPitch={setPitch} azimuth={azimuth} setAzimuth={setAzimuth} obstructions={obstructions} onDeleteObstruction={handleDeleteObstruction} trees={trees} onDeleteTree={handleDeleteTree} roofArea={roofArea} trimZones={trimZones} onDeleteTrim={handleDeleteTrim} nearmapData={nearmapData} isLoadingNearmapData={isLoadingNearmapData}/>
            <BottomToolbar mapSource={mapSource} setMapSource={setMapSource} activeMap={activeMap} onDrawLine={()=>activeMap?.pm.enableDraw('Line')} onDrawArea={()=>activeMap?.pm.enableDraw('Polygon')} onUndo={handleUndo} onClear={clearAll} onZoomIn={handleZoomIn} onZoomOut={handleZoomOut} onRecalculate={handleRecalculate} onCancelTrimmer={handleCancelTrimmer}
              showImageryControls={useNearmap} nearmapDirection={nearmapDirection} setNearmapDirection={setNearmapDirection}
              nearmapDates={nearmapDates} nearmapDatesLoading={nearmapDatesLoading} nearmapCaptureDate={nearmapCaptureDate} setNearmapCaptureDate={setNearmapCaptureDate}
            />
          </>)}

          {step===5&&(<>
            {!isModalOpen&&(<>
              <LeftPanel
                step={5}
                activeMap={activeMap} nearmapApiKey={NEARMAP_API_KEY} googleSolarApiKey={GOOGLE_SOLAR_API_KEY}
                onBack={()=>setStep(5)} onRestartDesign={handleRestartDesign} onRecalculate={handleRecalculate}
                onObstructionAdded={handleObstructionAdded} onTreeAdded={handleTreeAdded}
                onTreeRemoved={handleTreeRemoved} onTrimAdded={handleTrimAdded}
                onRegisterCancelTrimmer={handleRegisterCancelTrimmer}
                onPushUndoHistory={handlePushUndoHistory}
                shadingEnabled={shadingEnabled} setShadingEnabled={setShadingEnabled}
                shadingToggles={shadingToggles} setShadingToggles={setShadingToggles}
                shadingTimeValue={shadingTimeValue} setShadingTimeValue={setShadingTimeValue}
                shadingLossPct={shadingLossPct} energyLossKwh={energyLossKwh}
                shadingSource={shadingSource} solarInsights={solarInsights}
                realShadeGrid={realShadeGrid} realFluxMap={realFluxMap} dataLayersStatus={dataLayersStatus}
                onSunRaySelect={(month,hour)=>setSunRayTarget({month,hour})}
                confirmedLat={confirmedLat} confirmedLng={confirmedLng}
                pitchDeg={pitchNum} azimuthDeg={parseFloat(azimuth)||180} roofAreaSqm={parseFloat(roofArea)||80}
                treeCount={trees.length} obstCount={obstructions.length}
                treeHeightM={treeHeightM} setTreeHeightM={setTreeHeightM}
                onDuplicateProject={handleDuplicateProject}
                designs={designs} activeDesignId={activeDesignId} onSwitchDesign={handleSwitchDesign}
                panels={panels} mppts={mpptsWithCounts} onChangeSolarModel={handleAddPanel}
              />
              <LeftSide activeTab={activeTab} isDropdownOpen={isDropdownOpen} setIsDropdownOpen={setIsDropdownOpen} setIsHoveringUI={setIsHoveringUI} setIsModalOpen={setIsModalOpen}
                mppts={mpptsWithCounts} activeMpptId={activeMpptId} addStringMode={activeAction==='AddString'}
                visualStringing={visualStringing} setVisualStringing={setVisualStringing}
                onAddMppt={handleAddMppt} onSelectMppt={handleSelectMppt} onDeleteMppt={handleDeleteMppt}
                onAddString={handleAddString} onDoneString={handleDoneString}
                solarArrays={solarArrays} onSelectArray={setActiveGroupId}
                onArrayAzimuthPitchChange={handleArrayAzimuthPitchChange} onArraySpacingChange={handleArraySpacingChange}
              />
              <RightSide activeTab={activeTab} setActiveTab={setActiveTab} setIsDropdownOpen={setIsDropdownOpen} setIsHoveringUI={setIsHoveringUI} roofAzimuth={parseFloat(azimuth)||180} roofPitch={parseFloat(pitch)||20}
                recommendedTilt={optimalTiltForLatitude(confirmedLat)} recommendedDualTilt={optimalDualTiltForLatitude(confirmedLat)} recommendedAzimuth={equatorFacingAzimuth(confirmedLat)}
                defaultMounting={solarMounting} defaultTilt={solarSlope} defaultOrientation={solarOrientation} defaultAzimuth={solarAzimuth}
                editingArrayId={editingArrayId} editingMounting={editingPanel?.mounting} editingTilt={editingPanel?.slope} editingOrientation={editingPanel?.orientation} editingAzimuth={editingAzimuth}
                product={editingPanel?.product} defaultProduct={selectedProduct}
                lat={confirmedLat} shadingLossPct={shadingLossPct} solarInsights={solarInsights}
                onProductChange={newProduct=>{
                  if(editingArrayId){
                    setPanels(prev=>prev.map(p=>p.groupId===editingArrayId?{...p,product:newProduct}:p));
                    return;
                  }
                  setSelectedProduct(newProduct);setPendingProduct(newProduct);
                }}
                onSolarSettingsChange={(m,s,o,az)=>{
                  if(editingArrayId){
                    const rotation=roofAzimuthToSvgRotation(az);
                    setPanels(prev=>prev.map(p=>p.groupId===editingArrayId?{...p,mounting:m,slope:s,orientation:o||'landscape',rotation}:p));
                    return;
                  }
                  setSolarMounting(m);setSolarSlope(s);setSolarOrientation(o||'landscape');if(az!=null)setSolarAzimuth(az);handleGlobalOrientationChange(o||'landscape');
                }}/>
              <MapToolbar
                panelCount={panelCount} activeAction={activeAction}
                setActiveAction={id=>{if(id!=='Add'){setPlacingPanel(false);setSelectedProduct(null);setPendingProduct(null);setLastPlacedPanelId(null);}if(id!=='Copy'){setPlacingCopy(false);setCopySourcePanel(null);}setActiveStringId(null);setSelectedPanelIds(new Set());setActiveAction(id);}}
                handleAddPanel={handleAddPanel} handleAutoPlace={handleAutoPlace} handleDeletePanel={handleDeletePanel}
                handleRotatePanel={handleRotatePanel} handleCopyPanel={handleCopyPanel}
                handleAlignToRoof={handleAlignToRoof} roofAzimuth={getBestAzimuth()}
                isEfficiencyOn={isEfficiencyOn} setIsEfficiencyOn={setIsEfficiencyOn}
                isSpacingOn={isSpacingOn} setIsSpacingOn={setIsSpacingOn}
                setIsHoveringUI={setIsHoveringUI} hasSidePanelOpen={activeTab!==null||isDropdownOpen}
              />
            </>)}
            <div style={{position:'fixed',inset:0,zIndex:6000,pointerEvents:isModalOpen?'auto':'none',display:isModalOpen?'block':'none'}}>
              <ProductSelectorModal isOpen={isModalOpen} onClose={()=>{setIsModalOpen(false);setActiveAction(null);setPlacingPanel(false);setIsHoveringUI(false);}} activeTab={activeTab} onProductSelected={handleProductSelected}/>
            </div>
          </>)}

          {step===5&&alignToast&&(
            <div style={{position:'absolute',top:'72px',left:'50%',transform:'translateX(-50%)',zIndex:7500,display:'flex',alignItems:'center',gap:'7px',background:'rgba(15,23,42,0.92)',backdropFilter:'blur(8px)',borderRadius:'10px',padding:'7px 14px',pointerEvents:'none',whiteSpace:'nowrap',boxShadow:'0 4px 18px rgba(0,0,0,0.25)',animation:'badgePulse 2.8s ease'}}>
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><circle cx="6.5" cy="6.5" r="5.5" stroke="#22C55E" strokeWidth="1.2"/><path d="M3.5 6.5L5.5 8.5L9.5 4.5" stroke="#22C55E" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>
              <span style={{fontSize:'12px',fontWeight:600,color:'#fff',fontFamily:'Urbanist,sans-serif'}}>{alignToast}</span>
            </div>
          )}

          {/* ── Map wrapper: contains MapContainer ── */}
          <div style={{width:'100%',height:'100%',cursor:isPlacingPanel?'crosshair':'auto',position:'relative'}}>
            {selBoxScreenPx&&step===4&&showSelectionBox&&measureType==='none'&&<SelectionBoxFixed x={selBoxScreenPx.x} y={selBoxScreenPx.y}/>}

            <MapContainer
              center={mapInitialCenter}
              zoom={20}
              minZoom={1}
              maxZoom={28}
              style={{width:'100%',height:'100%'}}
              zoomControl={false}
              attributionControl={false}
              whenReady={e=>{e.target.options.maxZoom=28;setActiveMap(e.target);}}
            >
              {/* DynamicTileLayer now accepts direction + captureDate */}
              <DynamicTileLayer
                hasNearmapCoverage={useNearmap}
                apiKey={NEARMAP_API_KEY}
                nearmapDirection={nearmapDirection}
                nearmapCaptureDate={nearmapCaptureDate}
              />

              {showShadingOnMap&&confirmedLat!=null&&(
                dataLayersStatus==='ready'&&realFluxMap
                  ? <RealFluxHeatmapLayer fluxMap={realFluxMap} opacity={heatmapOpacity}/>
                  : <CanvasHeatmapLayer lat={confirmedLat} lng={confirmedLng} opacity={heatmapOpacity} shadingLossPct={shadingLossPct} solarInsights={solarInsights}/>
              )}

              {showShadingOnMap&&confirmedLat!=null&&sunRayTarget&&(
                <SunRayLayer lat={confirmedLat} lng={confirmedLng} month={sunRayTarget.month} hour={sunRayTarget.hour} visible panels={panels} trees={trees} treeHeightM={treeHeightM}/>
              )}

              <RoofSegmentScoreLayer visible={showDivideRoof} lat={confirmedLat} roofSegments={solarInsights?.roofSegments}/>

              <TreeShadowCanvasLayer trees={trees} visible={step===4||step===5} showTrees={showTrees} shadingEnabled={shadingEnabled} shadingTimeValue={shadingTimeValue} treeHeightM={treeHeightM} lat={confirmedLat} lng={confirmedLng} captureDate={treeShadowCaptureDate}/>
              <TreesOverlayLayer trees={trees} showTrees={showTrees} visible={step===4||step===5}/>
              {(step===4||step===5)&&<ObstructionVisibilityController showObjects={showObjects} step={step}/>}

              <GeomanInit/>

              {(step===4||visitedSteps.has(4))&&(
                <MeasurementEngine key={measureKey} setTotalDisplay={handleSetTotalDisplay} setTotalDisplayFt={handleSetTotalDisplayFt} setProjectedDisplay={handleSetProjectedDisplay} onMeasureTypeChange={handleMeasureTypeChange} onTapeSegments={()=>{}} nearmapApiKey={NEARMAP_API_KEY} onRoofDataFetched={handleRoofDataFetched} pitchDeg={pitchNum} onEditModeChange={handleEditModeChange} drawingDisabled={step===5} hideMeasurementLabels={showDivideRoof}/>
              )}

              <GeoJSONOverlay geoData={capturedGeoJSON} visible={false}/>
              {confirmedLat!=null&&(step===4||step===5)&&(
                <LocationBoxLayer lat={confirmedLat} lng={confirmedLng} roofArea={roofArea}/>
              )}
              <PanelsMapLayer
                panels={panels} setPanels={setPanels} activeAction={activeAction} placingPanel={placingPanel}
                lastPlacedPanelId={lastPlacedPanelId}
                selectedPanelIds={selectedPanelIds} setSelectedPanelIds={setSelectedPanelIds}
                isHoveringUI={isHoveringUI}
                onPanelCountChange={d=>setPanelCount(prev=>Math.max(0,prev+d))}
                visible={step===5} sharedArmGuard={sharedArmGuard}
                solarMounting={solarMounting} solarSlope={solarSlope}
                activeGroupId={activeGroupId} setActiveGroupId={setActiveGroupId}
                mppts={mppts} strings={strings} activeStringId={activeStringId} visualStringing={visualStringing}
                onTogglePanelInString={handleTogglePanelInString} inverterSpec={activeInverterSpec}
                onPanelCopySource={id=>{const src=panels.find(p=>p.id===id);if(src){setCopySourcePanel(src);setPlacingCopy(true);setPlacingPanel(false);setSelectedPanelIds(new Set([id]));}}}
              />
              <MapClickHandlerForPanels
                onMapClick={handleMapClickForPanels}
                enabled={step===5&&(placingPanel||placingCopy)}
                sharedArmGuard={sharedArmGuard}
                onEmptyClick={step===5?()=>setSelectedPanelIds(new Set()):undefined}
              />
              {confirmedLocation&&(step===4||step===5)&&<FlyToLocation target={confirmedLocation.latlng} trigger={step} zoom={hasNearmapCoverage?20:19}/>}
            </MapContainer>

            {shadingEnabled&&step===4&&(
              <ShadingInfoPanel
                confirmedLat={confirmedLat??-33.87} confirmedLng={confirmedLng??151.21}
                pitchDeg={pitchNum} azimuthDeg={parseFloat(azimuth)||180}
                roofArea={parseFloat(roofArea)||70} material={material}
                obstCount={obstructions.length} shadingLossPct={shadingLossPct??20} solarInsights={solarInsights}
                realFluxMap={realFluxMap} dataLayersStatus={dataLayersStatus}
                shadingTimeValue={shadingTimeValue} setShadingTimeValue={setShadingTimeValue}
              />
            )}

          </div>
        </div>

        {[6,7,8,9].map(s=>(
          <div key={s} style={{flex:1,width:'100%',overflow:'hidden',display:step===s?'flex':'none',justifyContent:'center',background:'#F8FAFC'}}>
            <div style={{width:'100%',maxWidth:'1140px',display:'flex',height:'100%',overflow:'hidden'}}>
              {s===6&&<SystemComponents/>}
              {s===7&&<GovernmentIncentives/>}
              {s===8&&<EquipmentMaterials/>}
              {s===9&&<PaymentOptions/>}
            </div>
          </div>
        ))}
      </main>

      <div style={S.fixedFoot}>
        <StepNavigation step={step} totalSteps={totalSteps} handleBack={handleBack} handleNext={handleNext} saveDraft={saveDraft} nextDisabled={step===2&&!confirmedLocation}
          onGenerateProposal={async()=>{if(!mapScreenshot&&activeMap)await captureMapCrop(5);setShowProposalCover(true);}}/>
      </div>

      {showProposalCover&&(
        <ProposalCoverModal isOpen={showProposalCover} onBack={()=>setShowProposalCover(false)} onContinue={()=>{setShowProposalCover(false);setShowProposalDoc(true);}} formData={formData} confirmedLocation={confirmedLocation} panels={panels} panelCount={panelCount} solarMounting={solarMounting} solarSlope={solarSlope} solarOrientation={solarOrientation} selectedProduct={selectedProduct} roofArea={roofArea} pitch={pitch} azimuth={azimuth} material={material} shadingLossPct={shadingLossPct} solarInsights={solarInsights}/>
      )}

      {showProposalDoc&&(
        <ProposalDocument isOpen={showProposalDoc} onClose={()=>setShowProposalDoc(false)} formData={formData} confirmedLocation={confirmedLocation} designs={designsForProposal} roofArea={roofArea} roofAreaFt={roofAreaFt} projectedArea={projectedArea} pitch={pitch} azimuth={azimuth} material={material} shadingLossPct={shadingLossPct} energyLossKwh={energyLossKwh} solarInsights={solarInsights} mapHires={mapScreenshot?.hires??null} mapThumb={mapScreenshot?.thumb??null}/>
      )}

      {showProposal&&(
        <ProposalModal isOpen={showProposal} onClose={()=>setShowProposal(false)} formData={formData} confirmedLocation={confirmedLocation} panels={panels} panelCount={panelCount} solarMounting={solarMounting} solarSlope={solarSlope} solarOrientation={solarOrientation} selectedProduct={selectedProduct} roofArea={roofArea} roofAreaFt={roofAreaFt} projectedArea={projectedArea} pitch={pitch} azimuth={azimuth} material={material} shadingLossPct={shadingLossPct} energyLossKwh={energyLossKwh} solarInsights={solarInsights} mapHires={mapScreenshot?.hires??null} mapThumb={mapScreenshot?.thumb??null}/>
      )}

      {stepTransitioning&&(
        <div style={S.stepLoadingOverlay}>
          <div style={S.stepBarTrack}>
            <div style={S.stepBarFill}/>
          </div>
        </div>
      )}
    </div>
  );
}

const S={
  app:       {width:'100vw',height:'100vh',display:'flex',flexDirection:'column',backgroundColor:'#FFFFFF',position:'relative'},
  fixedHead: {width:'100%',flexShrink:0,zIndex:5000},
  fixedFoot: {width:'100%',flexShrink:0,zIndex:5000},
  main:      {flex:1,width:'100%',position:'relative',overflow:'hidden',display:'flex',flexDirection:'column'},
  scrollStep:{flex:1,width:'100%',overflowY:'auto',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'flex-start',paddingTop:'16px'},
  inner:     {width:'100%',maxWidth:'1400px',padding:'0 12px'},
  stepLoadingOverlay:{
    position:'absolute',inset:0,zIndex:9000,
    display:'flex',alignItems:'center',justifyContent:'center',
    background:'rgba(248,250,252,0.6)',backdropFilter:'blur(1px)',
  },
  stepBarTrack:{
    width:'260px',height:'6px',borderRadius:'6px',
    background:'#E2E8F0',overflow:'hidden',position:'relative',
    boxShadow:'0 2px 10px rgba(0,0,0,0.06)',
  },
  stepBarFill:{
    position:'absolute',top:0,bottom:0,left:'-35%',width:'35%',
    borderRadius:'6px',background:'#4E61F6',
    animation:'stepBarSlide 1s ease-in-out infinite',
  },
};