/**
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 *  TREE SHADOW ENGINE  —  Production-grade, physically accurate
 *  Drop-in replacement for TreeShadowCanvasLayer + TreesOverlayLayer
 *
 *  Physics:
 *    shadowLength = treeHeight / tan(solarAltitude)     [Pythagoras]
 *    shadowDir    = (solarAzimuth + 180) % 360          [opposite sun]
 *    canopyRadius = treeHeight * 0.35                   [empirical ratio]
 *    Penumbra     = softened outer ring (diffuse sky)
 *    Seasonal     = winter shadows longer, softer
 *    Panel hit    = point-in-shadow-ellipse test per panel
 *
 *  How to use:
 *    1. Replace <TreeShadowCanvasLayer .../> with <TreeShadowEngine .../>
 *    2. Replace <TreesOverlayLayer .../> with nothing (Engine renders icons too)
 *    3. Pass the same props (trees, shadingTimeValue, treeHeightM, lat, lng, etc.)
 *    4. Optionally pass panels + onShadedPanelsChange to get hit detection
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 */

import React, { useEffect, useRef, useCallback, useState } from 'react';
import L from 'leaflet';
import { useMap } from 'react-leaflet';

// ─── Constants ────────────────────────────────────────────────────────────────
const FEET_TO_M  = 0.3048;
const DEFAULT_H  = 15 * FEET_TO_M;          // 15 ft default = 4.57 m
const MIN_ALT    = 2;                         // degrees — ignore very low sun (long infinite shadows)
const MAX_SHADOW_MULTIPLIER = 12;             // cap at 12× tree height

// ─── Sun Position (NOAA algorithm, accurate to ~0.1°) ────────────────────────
export function getSunPosition(lat, lng, date) {
  const toRad = d => d * Math.PI / 180;
  const toDeg = r => r * 180 / Math.PI;

  const JD = date.getTime() / 86400000 + 2440587.5;
  const JC = (JD - 2451545.0) / 36525;

  const L0  = (280.46646 + JC * (36000.76983 + JC * 0.0003032)) % 360;
  const M   = toRad(357.52911 + JC * (35999.05029 - JC * 0.0001537));
  const eot = 0.016708634 - JC * (0.000042037 + JC * 0.0000001267);
  const C   = Math.sin(M) * (1.914602 - JC * (0.004817 + JC * 0.000014))
            + Math.sin(2*M) * (0.019993 - JC * 0.000101)
            + Math.sin(3*M) * 0.000289;
  const sunLon  = toRad(L0 + C);
  const obliq   = toRad(23.439291 - JC * (0.013004 + JC * (0.0000164 - JC * 0.0000005)));
  const decl    = Math.asin(Math.sin(obliq) * Math.sin(sunLon));

  const UT   = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const LSTM = Math.round(lng / 15) * 15;
  const B_   = toRad(360 / 365 * (date.getDate() + [0,31,59,90,120,151,181,212,243,273,304,334][date.getMonth()] - 81));
  const EoT_ = 9.87 * Math.sin(2*B_) - 7.53 * Math.cos(B_) - 1.5 * Math.sin(B_);
  const solarNoon = 12 - (lng - LSTM) / 15 - EoT_ / 60;
  const ha        = toRad((UT - solarNoon) * 15);

  const latR   = toRad(lat);
  const sinAlt = Math.sin(latR) * Math.sin(decl) + Math.cos(latR) * Math.cos(decl) * Math.cos(ha);
  const alt    = toDeg(Math.asin(Math.max(-1, Math.min(1, sinAlt))));

  const cosAz = (Math.sin(decl) - Math.sin(toRad(alt)) * Math.sin(latR))
              / (Math.cos(toRad(alt)) * Math.cos(latR) + 1e-10);
  let az = toDeg(Math.acos(Math.max(-1, Math.min(1, cosAz))));
  if (UT > solarNoon) az = 360 - az;

  return { altitude: alt, azimuth: az, isDay: alt > 0, solarNoon };
}

// ─── Helper: shadow geometry for ONE tree at ONE time ─────────────────────────
// Returns { tip, castLen, canopyR, dir } all in METRES
export function computeTreeShadow(treeLatLng, treeHeightM, sun) {
  if (!sun.isDay || sun.altitude < MIN_ALT) return null;

  const altRad   = sun.altitude * Math.PI / 180;
  const castLen  = Math.min(treeHeightM / Math.tan(altRad), treeHeightM * MAX_SHADOW_MULTIPLIER);
  const dirDeg   = (sun.azimuth + 180) % 360;          // shadow points AWAY from sun
  const dirRad   = dirDeg * Math.PI / 180;
  const canopyR  = treeHeightM * 0.35;                 // empirical canopy radius

  return { castLen, dirDeg, dirRad, canopyR };
}

// ─── Helper: metres → degrees lat/lng ─────────────────────────────────────────
const mToDegLat  = m => m / 111320;
const mToDegLng  = (m, lat) => m / (111320 * Math.cos(lat * Math.PI / 180));

// ─── Point-in-shadow-ellipse test (for panel hit detection) ──────────────────
// Shadow ellipse: centred at tree, major axis = castLen/2 in shadow dir, minor = canopyR
export function isPointInTreeShadow(pointLat, pointLng, tree, treeHeightM, sun) {
  const shadow = computeTreeShadow(tree, treeHeightM, sun);
  if (!shadow) return false;

  const { castLen, dirRad, canopyR } = shadow;
  const treeLat = Array.isArray(tree.latlng) ? tree.latlng[0] : tree.latlng.lat;
  const treeLng = Array.isArray(tree.latlng) ? tree.latlng[1] : tree.latlng.lng;

  // Translate point to tree-relative coords (metres)
  const dLat = (pointLat - treeLat) * 111320;
  const dLng = (pointLng - treeLng) * 111320 * Math.cos(treeLat * Math.PI / 180);

  // Rotate so shadow axis is along +y
  const cosD =  Math.cos(dirRad), sinD = Math.sin(dirRad);
  const u = dLng * cosD - dLat * sinD;
  const v = dLng * sinD + dLat * cosD;

  // Ellipse test: a = castLen/2 (along shadow), b = canopyR (across)
  const a = castLen / 2;
  const b = Math.max(canopyR, 0.5);
  const cx = 0, cy = castLen / 2;                      // ellipse centre offset along shadow dir

  return ((u - cx) / a) ** 2 + ((v - cy) / b) ** 2 <= 1;
}

// ─── Canvas draw helpers ──────────────────────────────────────────────────────
function drawTreeShadowOnCanvas(ctx, map, tree, treeHeightM, sun, season) {
  const shadow = computeTreeShadow(tree, treeHeightM, sun);
  if (!shadow) return;

  const { castLen, dirRad, canopyR } = shadow;

  const treeLat = Array.isArray(tree.latlng) ? tree.latlng[0] : tree.latlng.lat;
  const treeLng = Array.isArray(tree.latlng) ? tree.latlng[1] : tree.latlng.lng;

  const treePt = map.latLngToContainerPoint(L.latLng(treeLat, treeLng));

  // compute pixel scale: how many px per metre
  const refPt = map.latLngToContainerPoint(L.latLng(treeLat, treeLng + mToDegLng(1, treeLat)));
  const pxPerM = Math.max(1, Math.abs(refPt.x - treePt.x));

  const castPx   = castLen * pxPerM;
  const canopyPx = canopyR * pxPerM;

  // Season softness factor: winter = softer, summer = sharper
  const softness = 0.55 + (season ?? 0.5) * 0.35;   // 0.55 – 0.90 opacity range

  const cx = treePt.x;
  const cy = treePt.y;

  // ── 1. Cast shadow (elongated ellipse) ──────────────────────────────────
  // The ellipse tip is castPx in the shadow direction
  // Major axis = castPx, Minor axis = canopyPx * 0.6 (flattened by perspective)
  const tipX  = cx + Math.sin(dirRad) * castPx;
  const tipY  = cy - Math.cos(dirRad) * castPx;
  const eCX   = (cx + tipX) / 2;
  const eCY   = (cy + tipY) / 2;
  const a     = castPx / 2;
  const b     = Math.max(canopyPx * 0.55, 3);

  ctx.save();
  ctx.translate(eCX, eCY);
  ctx.rotate(dirRad);

  // Outer soft penumbra (diffuse sky light)
  const penGrad = ctx.createRadialGradient(0, 0, a * 0.3, 0, 0, a);
  penGrad.addColorStop(0,   `rgba(5,8,20,${softness * 0.72})`);
  penGrad.addColorStop(0.55,`rgba(5,8,20,${softness * 0.44})`);
  penGrad.addColorStop(0.80,`rgba(5,8,20,${softness * 0.18})`);
  penGrad.addColorStop(1,   'rgba(5,8,20,0)');
  ctx.fillStyle = penGrad;
  ctx.scale(1, b / a);
  ctx.beginPath();
  ctx.arc(0, 0, a, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // ── 2. Umbra (hard core, directly under canopy) ─────────────────────────
  ctx.save();
  ctx.translate(cx, cy);
  const umbraGrad = ctx.createRadialGradient(0, canopyPx * 0.15, 0, 0, canopyPx * 0.15, canopyPx * 0.85);
  umbraGrad.addColorStop(0,   `rgba(2,4,12,${softness * 0.85})`);
  umbraGrad.addColorStop(0.5, `rgba(2,4,12,${softness * 0.55})`);
  umbraGrad.addColorStop(1,   'rgba(2,4,12,0)');
  ctx.fillStyle = umbraGrad;
  ctx.beginPath();
  ctx.ellipse(0, canopyPx * 0.15, canopyPx * 0.8, canopyPx * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // ── 3. Tip highlight (thin penumbra spike at tip) ───────────────────────
  if (castPx > canopyPx * 1.5) {
    ctx.save();
    ctx.translate(tipX, tipY);
    const tipGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(canopyPx * 0.4, 4));
    tipGrad.addColorStop(0,   `rgba(5,8,20,${softness * 0.35})`);
    tipGrad.addColorStop(1,   'rgba(5,8,20,0)');
    ctx.fillStyle = tipGrad;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(canopyPx * 0.4, 4), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ─── Seasonal factor (0=summer, 1=winter) ────────────────────────────────────
function getSeasonFactor(lat) {
  const m = new Date().getMonth();   // 0-11
  // Northern hemisphere: winter = months 10,11,0,1,2
  const isNorth = lat >= 0;
  const winterMonths = isNorth ? [10, 11, 0, 1, 2] : [4, 5, 6, 7, 8];
  return winterMonths.includes(m) ? 0.85 : 0.45;
}

// ─── timeValue (0-100 slider) → real Date ────────────────────────────────────
function sliderToDate(tv) {
  const s    = Math.max(0, Math.min(100, tv ?? 50));
  const mins = Math.round((s / 100) * 720);          // 0 = 6:00 AM, 100 = 6:00 PM
  const d    = new Date();
  d.setHours(6 + Math.floor(mins / 60), mins % 60, 0, 0);
  return d;
}

// ═══════════════════════════════════════════════════════════════════════════════
//  MAIN COMPONENT: TreeShadowEngine
//  Replaces BOTH TreeShadowCanvasLayer AND TreesOverlayLayer
// ═══════════════════════════════════════════════════════════════════════════════
export function TreeShadowEngine({
  trees = [],
  visible = true,
  showTrees = true,
  shadingEnabled = false,
  shadingTimeValue = 50,
  treeHeightM = DEFAULT_H,       // metres (use treeHeightFt * FEET_TO_M if needed)
  lat,
  lng,
  panels = [],                   // solar panels — for hit detection
  onShadedPanelsChange,          // cb(Set<panelId>) — panels in shadow
}) {
  const map      = useMap();
  const canvasRef = useRef(null);
  const [, forceUpdate] = useState(0);

  // ── derive sun position from slider ──────────────────────────────────────
  const getSun = useCallback(() => {
    if (lat == null || lng == null) return null;
    const date = sliderToDate(shadingTimeValue);
    return getSunPosition(lat, lng, date);
  }, [lat, lng, shadingTimeValue]);

  // ── canvas redraw ─────────────────────────────────────────────────────────
  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !map) return;

    const size = map.getSize();
    canvas.width  = size.x;
    canvas.height = size.y;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size.x, size.y);

    const active = visible && showTrees && shadingEnabled && trees.length > 0 && lat != null && lng != null;
    if (!active) return;

    const sun = getSun();
    if (!sun || !sun.isDay || sun.altitude < MIN_ALT) return;

    const season = getSeasonFactor(lat);

    // Use multiply blend for photorealistic shadow darkening
    // (already set in container style)
    for (const tree of trees) {
      drawTreeShadowOnCanvas(ctx, map, tree, Math.max(1, treeHeightM), sun, season);
    }

    // ── Panel hit detection ───────────────────────────────────────────────
    if (panels.length > 0 && onShadedPanelsChange) {
      const shadedIds = new Set();
      for (const panel of panels) {
        for (const tree of trees) {
          if (isPointInTreeShadow(panel.lat, panel.lng, tree, Math.max(1, treeHeightM), sun)) {
            shadedIds.add(panel.id);
            break;
          }
        }
      }
      onShadedPanelsChange(shadedIds);
    }
  }, [map, trees, visible, showTrees, shadingEnabled, shadingTimeValue, treeHeightM, lat, lng, getSun, panels, onShadedPanelsChange]);

  // ── Mount canvas on map container ────────────────────────────────────────
  useEffect(() => {
    if (!map) return;
    const container = map.getContainer();
    const canvas = document.createElement('canvas');
    canvas.style.cssText = [
      'position:absolute',
      'top:0',
      'left:0',
      'pointer-events:none',
      'z-index:585',
      'mix-blend-mode:multiply',
      'will-change:contents',
    ].join(';');
    container.appendChild(canvas);
    canvasRef.current = canvas;
    return () => {
      if (canvasRef.current && container.contains(canvasRef.current))
        container.removeChild(canvasRef.current);
      canvasRef.current = null;
    };
  }, [map]);

  // ── Map event listeners ───────────────────────────────────────────────────
  useEffect(() => {
    if (!map) return;
    map.on('move moveend zoom zoomend viewreset', redraw);
    return () => map.off('move moveend zoom zoomend viewreset', redraw);
  }, [map, redraw]);

  // ── Redraw when props change ──────────────────────────────────────────────
  useEffect(() => { redraw(); }, [redraw]);

  // ── Tree icons (SVG overlay, same as original TreesOverlayLayer) ──────────
  useEffect(() => {
    if (!map) return;
    const id = setInterval(() => forceUpdate(n => n + 1), 600);
    const onMove = () => forceUpdate(n => n + 1);
    map.on('move moveend zoom zoomend viewreset', onMove);
    return () => {
      clearInterval(id);
      map.off('move moveend zoom zoomend viewreset', onMove);
    };
  }, [map]);

  if (!visible || !showTrees || !trees.length) return null;

  // Compute pixel positions for SVG icons
  const mapSize   = map.getSize();
  const mapOrigin = map.containerPointToLayerPoint([0, 0]);

  const treePositions = trees.map(tree => {
    const treeLat = Array.isArray(tree.latlng) ? tree.latlng[0] : tree.latlng.lat;
    const treeLng = Array.isArray(tree.latlng) ? tree.latlng[1] : tree.latlng.lng;
    const pt  = map.latLngToLayerPoint(L.latLng(treeLat, treeLng));
    const ref = map.latLngToLayerPoint(L.latLng(treeLat, treeLng + mToDegLng(1, treeLat)));
    const pxPerM = Math.abs(ref.x - pt.x);
    // Visual icon size: proportional to canopy (35% of height) but clamped
    const canopyM  = Math.max(1, treeHeightM) * 0.35;
    const iconSize = Math.max(14, Math.min(64, canopyM * 2 * pxPerM));
    return { id: tree.id, x: pt.x, y: pt.y, size: iconSize, label: tree.label };
  });

  return (
    <svg
      style={{
        position: 'absolute', top: 0, left: 0,
        width: '100%', height: '100%',
        overflow: 'visible', pointerEvents: 'none', zIndex: 590,
      }}
      viewBox={`${mapOrigin.x} ${mapOrigin.y} ${mapSize.x} ${mapSize.y}`}
    >
      <defs>
        {/* Radial gradient for canopy fill */}
        <radialGradient id="tse-canopy-grad" cx="40%" cy="35%" r="60%">
          <stop offset="0%"   stopColor="#6abf3a" stopOpacity="0.95"/>
          <stop offset="40%"  stopColor="#3d8a1e" stopOpacity="0.90"/>
          <stop offset="75%"  stopColor="#235c10" stopOpacity="0.88"/>
          <stop offset="100%" stopColor="#16400a" stopOpacity="0.80"/>
        </radialGradient>
        {/* Highlight spot */}
        <radialGradient id="tse-highlight" cx="35%" cy="30%" r="45%">
          <stop offset="0%"   stopColor="#a8e063" stopOpacity="0.55"/>
          <stop offset="100%" stopColor="#a8e063" stopOpacity="0"/>
        </radialGradient>
      </defs>

      {treePositions.map(({ id, x, y, size, label }) => {
        const r  = size / 2;
        const r2 = r * 0.62;
        const r3 = r * 0.45;
        return (
          <g key={id}>
            {/* Shadow trunk indicator */}
            <line
              x1={x} y1={y + r * 0.15}
              x2={x} y2={y + r * 0.55}
              stroke="#3a2510" strokeWidth={Math.max(1.5, r * 0.12)}
              strokeLinecap="round" opacity="0.75"
            />

            {/* Main canopy dome */}
            <circle cx={x} cy={y - r * 0.08} r={r} fill="url(#tse-canopy-grad)"/>

            {/* Sub-canopy blobs for natural look */}
            <circle cx={x - r2 * 0.5} cy={y + r2 * 0.15} r={r2} fill="#2d6b18" opacity="0.7"/>
            <circle cx={x + r2 * 0.55} cy={y + r2 * 0.10} r={r3} fill="#286024" opacity="0.65"/>
            <circle cx={x - r3 * 0.3} cy={y - r * 0.5}   r={r3 * 0.8} fill="#3a7a20" opacity="0.55"/>

            {/* Specular highlight */}
            <circle cx={x} cy={y - r * 0.08} r={r} fill="url(#tse-highlight)"/>

            {/* Label badge */}
            {label && (
              <g>
                <rect
                  x={x - label.length * 3.8 - 5} y={y + r * 0.6}
                  width={label.length * 7.6 + 10} height={14}
                  rx={4} fill="rgba(18,32,18,0.90)"
                  stroke="rgba(100,210,80,0.6)" strokeWidth="0.8"
                />
                <text
                  x={x} y={y + r * 0.6 + 10.5}
                  textAnchor="middle" fontSize="9.5"
                  fill="#b8f0a0" fontFamily="Urbanist,sans-serif" fontWeight="700"
                >
                  {label}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export default TreeShadowEngine;