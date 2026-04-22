import React, { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';

// ─────────────────────────────────────────────────────────────────────────────
// GEODESIC HELPERS
// ─────────────────────────────────────────────────────────────────────────────

const getBearing = (p1, p2) => {
  const r  = (d) => (d * Math.PI) / 180;
  const dL = r(p2.lng - p1.lng);
  const y  = Math.sin(dL) * Math.cos(r(p2.lat));
  const x  = Math.cos(r(p1.lat)) * Math.sin(r(p2.lat)) - Math.sin(r(p1.lat)) * Math.cos(r(p2.lat)) * Math.cos(dL);
  return (((Math.atan2(y, x) * 180) / Math.PI + 360) % 360).toFixed(1);
};

const haversineDist = (p1, p2) => {
  const R  = 6371008.8;
  const r  = (d) => (d * Math.PI) / 180;
  const dA = r(p2.lat - p1.lat);
  const dO = r(p2.lng - p1.lng);
  const a  = Math.sin(dA / 2) ** 2 + Math.cos(r(p1.lat)) * Math.cos(r(p2.lat)) * Math.sin(dO / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const dist = (p1, p2) => haversineDist(p1, p2);

// Geodesic polygon area (m²) — horizontal projected footprint.
// Pitch correction is applied separately.
// Input: flat [{lat,lng}] array — call flattenRing() first.
const geodesicArea = (pts) => {
  const n = pts.length;
  if (n < 3) return 0;
  if (L.GeometryUtil?.geodesicArea) return Math.abs(L.GeometryUtil.geodesicArea(pts));
  // Shoelace on local equirectangular projection — <0.1% error at building scale
  const cx = pts.reduce((s, p) => s + p.lng, 0) / n;
  const cy = pts.reduce((s, p) => s + p.lat, 0) / n;
  const R  = 6371008.8;
  const cL = Math.cos((cy * Math.PI) / 180);
  const pr = pts.map((p) => ({
    x: R * ((p.lng - cx) * Math.PI / 180) * cL,
    y: R * ((p.lat - cy) * Math.PI / 180),
  }));
  let a = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    a += pr[i].x * pr[j].y - pr[j].x * pr[i].y;
  }
  return Math.abs(a / 2);
};

// Pitch correction: actual sloped surface = projected / cos(pitch_rad)
// Nearmap LiDAR areaSqm is already the true 3-D surface — skip correction.
const pitchFactor = (deg) => (!deg || deg <= 0 || deg >= 90) ? 1 : 1 / Math.cos((deg * Math.PI) / 180);
const applyPitch  = (sqm, deg) => sqm * pitchFactor(deg);

// Flatten nested Leaflet / Geoman latlng arrays to a plain [{lat,lng}] list
const flattenRing = (raw) => {
  let a = raw;
  while (Array.isArray(a) && Array.isArray(a[0])) a = a[0];
  return a;
};

// ─────────────────────────────────────────────────────────────────────────────
// FORMAT HELPERS
// ─────────────────────────────────────────────────────────────────────────────
export const SQ_M_TO_SQ_FT = 10.76391;
export const M_TO_FT        = 3.28084;

const fmtM = (m)   => m >= 1000 ? `${(m / 1000).toFixed(3)} km` : m >= 100 ? `${m.toFixed(1)} m` : `${m.toFixed(2)} m`;
const fmtA = (sqm) => sqm >= 10000 ? `${(sqm / 10000).toFixed(4)} ha` : `${sqm.toFixed(2)} m²`;

// ─────────────────────────────────────────────────────────────────────────────
// NEARMAP AI FEATURES v4
// ─────────────────────────────────────────────────────────────────────────────
const fetchNearmapRoofData = async (pts, apiKey) => {
  if (!apiKey || pts.length < 3) return null;
  try {
    const coords = [...pts, pts[0]].map((p) => `${p.lng},${p.lat}`).join(',');
    const url    =
      `https://api.nearmap.com/ai/features/v4/features.json` +
      `?polygon=${encodeURIComponent(coords)}&classes=Roof+Face,Roof&apikey=${apiKey}`;
    const res    = await fetch(url);
    if (!res.ok) { console.warn(`[ME] Nearmap ${res.status}`); return null; }
    const feats  = (await res.json())?.features || [];
    if (!feats.length) return null;
    const feat   = feats
      .filter((f) => ['Polygon', 'MultiPolygon'].includes(f?.geometry?.type))
      .sort((a, b) => {
        const gA = a?.properties?.areaSqm ?? a?.properties?.area ?? 0;
        const gB = b?.properties?.areaSqm ?? b?.properties?.area ?? 0;
        return gB - gA;
      })[0] || feats[0];
    if (!feat) return null;
    const p   = feat?.properties || {};
    const m   = { ...(p?.attributes || {}), ...p };
    const raw = m.areaSqm ?? m.area_sqm ?? m.area ?? null;
    const area = raw !== null ? Number(raw) : NaN;
    const matMap = {
      tile:'Tile', tiles:'Tile', terracotta:'Tile', concrete:'Tile', slate:'Tile', clay:'Tile',
      metal:'Metal', steel:'Metal', aluminium:'Metal', aluminum:'Metal', tin:'Metal',
      shingle:'Shingle', asphalt:'Shingle', fiberglass:'Shingle', composition:'Shingle', bitumen:'Shingle',
    };
    const pitchV   = m.pitch   ?? m.pitchDegrees   ?? null;
    const azimuthV = m.azimuth ?? m.azimuthDegrees ?? null;
    const confV    = m.confidence ?? m.systemConfidence ?? null;
    return {
      pitch:      pitchV   !== null ? Math.round(Number(pitchV))   : null,
      azimuth:    azimuthV !== null ? Math.round(Number(azimuthV)) : null,
      material:   matMap[String(m.material ?? m.roofMaterial ?? '').toLowerCase()] || null,
      areaSqm:    isNaN(area) ? null : area.toFixed(2),
      areaSqft:   isNaN(area) ? null : (area * SQ_M_TO_SQ_FT).toFixed(2),
      confidence: confV !== null ? Math.round(Number(confV) * 100) : null,
      areaSource: isNaN(area) ? 'geodesic' : 'nearmap',
      rawProps: p,
    };
  } catch (e) { console.error('[ME] Nearmap error:', e); return null; }
};

// ─────────────────────────────────────────────────────────────────────────────
// CSS
// ─────────────────────────────────────────────────────────────────────────────
const LABEL_CSS = `
  .me-seg-label {
    background:rgba(15,23,42,0.97)!important;
    border:1px solid #22C55E!important;
    color:#fff!important;
    padding:3px 8px; border-radius:4px; font-size:11px; font-weight:700;
    white-space:nowrap; pointer-events:none; text-align:center;
    box-shadow:0 2px 8px rgba(0,0,0,0.5); line-height:1.45;
  }
  .me-tape-seg-label {
    background:rgba(15,23,42,0.97)!important;
    border:1px solid #F59E0B!important;
    color:#fff!important;
    padding:3px 8px; border-radius:4px; font-size:11px; font-weight:700;
    white-space:nowrap; pointer-events:none; text-align:center;
    box-shadow:0 2px 8px rgba(245,158,11,0.4); line-height:1.45;
  }
  .me-tape-close-label {
    background:rgba(15,23,42,0.97)!important;
    border:1px solid #f97316!important;
    color:#fff!important;
    padding:3px 8px; border-radius:4px; font-size:11px; font-weight:700;
    white-space:nowrap; pointer-events:none; text-align:center;
    box-shadow:0 2px 8px rgba(249,115,22,0.4); line-height:1.45;
  }
  .me-tape-total-label {
    background:rgba(15,23,42,0.97)!important;
    border:2px solid #F59E0B!important;
    color:#fff!important;
    padding:5px 14px; border-radius:8px; font-size:12px; font-weight:900;
    white-space:nowrap; pointer-events:none; text-align:center;
    box-shadow:0 4px 14px rgba(245,158,11,0.45); line-height:1.5; z-index:4100!important;
  }
  .me-area-label {
    background:#1e293b!important;
    border:2px solid #22C55E!important;
    color:#fff!important;
    padding:7px 14px; border-radius:8px; font-size:14px; font-weight:900;
    white-space:nowrap; pointer-events:none; text-align:center;
    box-shadow:0 4px 14px rgba(0,0,0,0.5); line-height:1.5; z-index:4000!important;
  }
  .me-obstruction-label {
    background:rgba(239,68,68,0.92)!important;
    border:1.5px solid #EF4444!important;
    color:#fff!important;
    padding:4px 10px; border-radius:6px; font-size:12px; font-weight:800;
    letter-spacing:0.5px; white-space:nowrap; pointer-events:none;
    text-align:center; box-shadow:0 2px 8px rgba(239,68,68,0.35);
  }
`;

// ═════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// No MeasurementValidator — all validation removed.
// ═════════════════════════════════════════════════════════════════════════════
export default function MeasurementEngine({
  setTotalDisplay,        // (value: string) => void — area m² OR perimeter m for tape
  setTotalDisplayFt,      // (value: string) => void
  setProjectedDisplay,    // (sqm: string) => void — horizontal footprint (polygon only)
  onMeasureTypeChange,    // ('polygon'|'circle'|'tape'|'none') => void
  onTapeSegments,         // (segments: [{dist,distFt,bearing,running,isClosing}]) => void
  nearmapApiKey,
  onRoofDataFetched,
  pitchDeg = 0,
}) {
  const mapFromHook     = useMap();
  const tempGroup       = useRef(L.layerGroup());
  const persistentGroup = useRef(L.layerGroup());
  const isDrawingObs    = useRef(false);
  const pendingObsType  = useRef(null);
  const pitchRef        = useRef(pitchDeg);
  useEffect(() => { pitchRef.current = pitchDeg; }, [pitchDeg]);

  useEffect(() => {
    const m = mapFromHook;
    if (!m?.pm) return;
    tempGroup.current.addTo(m);
    persistentGroup.current.addTo(m);

    m.pm.addControls({
      position:'topleft',
      drawPolyline:true, drawPolygon:true, drawCircle:true,
      drawRectangle:true, editMode:true, removalMode:true,
    });
    m.pm.setGlobalOptions({
      snappable:true, snapDistance:25,
      templineStyle: { color:'#22C55E', weight:4 },
      pathOptions:   { color:'#22C55E', weight:2, fillColor:'#22C55E', fillOpacity:0.15 },
    });

    m._setObstructionDrawPending = (val, type = null) => {
      isDrawingObs.current = !!val;
      pendingObsType.current = type;
    };

    // ── Segment label helper ──────────────────────────────────────────────
    // Returns distance in metres.
    const addSegLabel = (p1, p2, grp, opts = {}) => {
      const d      = dist(p1, p2);
      const dFt    = (d * M_TO_FT).toFixed(2);
      const bear   = getBearing(p1, p2);
      const mid    = L.latLng((p1.lat + p2.lat) / 2, (p1.lng + p2.lng) / 2);
      const isTape = opts.tape || false;
      const isClose= opts.closing || false;
      const cls    = isClose ? 'me-tape-close-label' : isTape ? 'me-tape-seg-label' : 'me-seg-label';

      let html = `<div style="font-size:${isClose?'11':'11'}px;font-weight:900">${fmtM(d)}</div>`;
      html    += `<div style="font-size:10px;color:${isClose?'#fdba74':isTape?'#fde68a':'#4ade80'}">${dFt} ft</div>`;
      html    += `<div style="font-size:9px;color:#94a3b8">${bear}°`;
      if (isClose) html += ' · close';
      if (opts.running != null) html += ` · ∑${fmtM(opts.running)}`;
      html    += `</div>`;

      L.marker(mid, {
        icon: L.divIcon({ className: cls, html, iconSize:[110, 46], iconAnchor:[55, 23] }),
        interactive: false,
      }).addTo(grp);
      return d;
    };

    // ── Live preview while drawing ────────────────────────────────────────
    const onDrawStart = ({ workingLayer }) => {
      const shape    = workingLayer.pm?.getShape?.();
      const isTape   = shape === 'Line';

      // Colour: amber for tape, green for polygon
      m.pm.setGlobalOptions(isTape ? {
        templineStyle: { color:'#F59E0B', weight:3, dashArray:'10 5' },
        pathOptions:   { color:'#F59E0B', weight:2.5, dashArray:'10 5' },
      } : {
        templineStyle: { color:'#22C55E', weight:4 },
        pathOptions:   { color:'#22C55E', weight:2, fillColor:'#22C55E', fillOpacity:0.15 },
      });

      const onMouseMove = () => {
        tempGroup.current.clearLayers();
        if (isDrawingObs.current) return;
        if (shape === 'Circle') {
          const r = workingLayer.getRadius?.() ?? 0;
          if (r > 0) setTotalDisplay(r.toFixed(2));
          return;
        }
        const lls = flattenRing(workingLayer.getLatLngs?.() ?? []);
        if (lls.length >= 2) {
          let run = 0;
          for (let i = 0; i < lls.length - 1; i++) {
            run += addSegLabel(lls[i], lls[i + 1], tempGroup.current, { tape: isTape, running: isTape ? run : null });
          }
        }
      };
      m.on('mousemove', onMouseMove);
      m.once('pm:drawend', () => {
        m.off('mousemove', onMouseMove);
        tempGroup.current.clearLayers();
        // Reset path style to green after tape draw ends
        m.pm.setGlobalOptions({
          templineStyle: { color:'#22C55E', weight:4 },
          pathOptions:   { color:'#22C55E', weight:2, fillColor:'#22C55E', fillOpacity:0.15 },
        });
      });
    };

    // ── Shape completed ───────────────────────────────────────────────────
    const onCreate = async ({ layer, shape }) => {
      tempGroup.current.clearLayers();

      // Reset draw styles
      m.pm.setGlobalOptions({
        templineStyle: { color:'#22C55E', weight:4 },
        pathOptions:   { color:'#22C55E', weight:2, fillColor:'#22C55E', fillOpacity:0.15 },
      });

      // ── Obstruction ────────────────────────────────────────────────────
      if (layer._isObstruction || isDrawingObs.current) {
        const obType = layer._obstructionType || pendingObsType.current || 'Obstruction';
        isDrawingObs.current = false;
        pendingObsType.current = null;
        layer.setStyle?.({ color:'#EF4444', fillColor:'#EF4444', fillOpacity:0.3, weight:2, dashArray:'4 2' });
        try {
          const c  = layer.getBounds().getCenter();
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

      // ── Circle ────────────────────────────────────────────────────────
      if (shape === 'Circle') {
        const radius = layer.getRadius();
        const cp     = pitchRef.current;
        const projSqm = Math.PI * radius ** 2;
        const actSqm  = applyPitch(projSqm, cp);
        const actSqft = actSqm * SQ_M_TO_SQ_FT;
        const f       = pitchFactor(cp);

        layer.bindTooltip(
          `<div style="font-size:13px;font-weight:900">Radius: ${fmtM(radius)}</div>` +
          `<div style="border-top:1px solid #22C55E;margin-top:4px;padding-top:4px">` +
          `<div style="color:#4ade80;font-size:13px;font-weight:900">Actual: ${fmtA(actSqm)}</div>` +
          (cp > 0 ? `<div style="font-size:10px;color:#94a3b8">Pitch ${cp}° × ${f.toFixed(4)}</div>` : '') +
          `<div style="font-size:11px;color:#94a3b8">${actSqft.toFixed(2)} ft²</div></div>`,
          { permanent:true, direction:'center', className:'me-area-label' }
        ).openTooltip();

        onMeasureTypeChange?.('circle');
        setTotalDisplay(actSqm.toFixed(2));
        setTotalDisplayFt?.(actSqft.toFixed(2));
        setProjectedDisplay?.(projSqm.toFixed(2));

        if (nearmapApiKey && onRoofDataFetched) {
          onRoofDataFetched(null, true);
          const c  = layer.getLatLng();
          const dR = radius / 111320;
          const box = [
            { lat:c.lat-dR, lng:c.lng-dR }, { lat:c.lat-dR, lng:c.lng+dR },
            { lat:c.lat+dR, lng:c.lng+dR }, { lat:c.lat+dR, lng:c.lng-dR },
          ];
          const data = await fetchNearmapRoofData(box, nearmapApiKey);
          onRoofDataFetched(data
            ? { ...data, areaSource: data.areaSqm ? 'nearmap' : 'geodesic' }
            : { pitch:cp||null, azimuth:null, material:null, areaSqm:actSqm.toFixed(2), areaSqft:actSqft.toFixed(2), projectedSqm:projSqm.toFixed(2), confidence:null, areaSource:'geodesic', pitchCorrected:cp>0, pitchFactor:f.toFixed(4) },
            false);
        }
        return;
      }

      // ── Polygon / Rectangle ──────────────────────────────────────────
      if (shape === 'Polygon' || shape === 'Rectangle') {
        const pts = flattenRing(layer.getLatLngs());
        const cp  = pitchRef.current;

        // Segment labels on all edges including the closing edge
        let perim = 0;
        for (let i = 0; i < pts.length - 1; i++) {
          perim += addSegLabel(pts[i], pts[i + 1], persistentGroup.current);
        }
        // Closing edge (last → first)
        perim += addSegLabel(pts[pts.length - 1], pts[0], persistentGroup.current);
        L.polyline([pts[pts.length - 1], pts[0]], {
          color:'#22C55E', weight:3, interactive:false,
        }).addTo(persistentGroup.current);

        const projSqm  = geodesicArea(pts);
        const projSqft = projSqm * SQ_M_TO_SQ_FT;
        const f        = pitchFactor(cp);
        const actSqm   = applyPitch(projSqm, cp);
        const actSqft  = actSqm * SQ_M_TO_SQ_FT;

        console.log(
          `[ME] Polygon | Projected: ${projSqm.toFixed(2)} m² | Pitch ${cp}° ×${f.toFixed(4)} | Actual: ${actSqm.toFixed(2)} m² | Perim: ${perim.toFixed(2)} m | Verts: ${pts.length}`
        );

        layer.bindTooltip(
          `<div style="font-size:15px;font-weight:900;color:#4ade80">Actual: ${fmtA(actSqm)}</div>` +
          `<div style="font-size:12px;color:#93c5fd">${actSqft.toFixed(2)} ft²</div>` +
          (cp > 0
            ? `<div style="font-size:10px;color:#fbbf24;margin-top:2px">Pitch ${cp}° × ${f.toFixed(3)} (+${((f-1)*100).toFixed(1)}%)</div>` +
              `<div style="font-size:10px;color:#94a3b8">Projected: ${projSqm.toFixed(2)} m²</div>`
            : '') +
          `<div style="font-size:10px;color:#94a3b8;margin-top:2px">Perimeter: ${fmtM(perim)}</div>`,
          { permanent:true, direction:'center', className:'me-area-label' }
        ).openTooltip();

        onMeasureTypeChange?.('polygon');
        setTotalDisplay(actSqm.toFixed(2));
        setTotalDisplayFt?.(actSqft.toFixed(2));
        setProjectedDisplay?.(projSqm.toFixed(2));

        if (onRoofDataFetched) {
          if (nearmapApiKey) {
            onRoofDataFetched(null, true);
            const ai = await fetchNearmapRoofData(pts, nearmapApiKey);
            if (ai?.areaSqm) {
              const nmSqm  = parseFloat(ai.areaSqm);
              const nmSqft = nmSqm * SQ_M_TO_SQ_FT;
              console.log(`[ME] Nearmap AI: ${nmSqm.toFixed(2)} m² (was ${actSqm.toFixed(2)} m²)`);
              setTotalDisplay(nmSqm.toFixed(2));
              setTotalDisplayFt?.(nmSqft.toFixed(2));
              layer.setTooltipContent(
                `<div style="font-size:15px;font-weight:900;color:#4ade80">Nearmap AI: ${fmtA(nmSqm)}</div>` +
                `<div style="font-size:12px;color:#93c5fd">${nmSqft.toFixed(2)} ft²</div>` +
                `<div style="font-size:10px;color:#22C55E;margin-top:2px">✓ LiDAR 3D surface area</div>` +
                `<div style="font-size:10px;color:#94a3b8">Perimeter: ${fmtM(perim)}</div>`
              );
              onRoofDataFetched({
                ...ai,
                areaSqm:      nmSqm.toFixed(2),
                areaSqft:     nmSqft.toFixed(2),
                projectedSqm: projSqm.toFixed(2),
                projectedSqft:projSqft.toFixed(2),
                areaSource:   'nearmap',
                pitchCorrected: false,
              }, false);
            } else {
              onRoofDataFetched({
                pitch:     ai?.pitch    || cp  || null,
                azimuth:   ai?.azimuth  || null,
                material:  ai?.material || null,
                areaSqm:      actSqm.toFixed(2),
                areaSqft:     actSqft.toFixed(2),
                projectedSqm: projSqm.toFixed(2),
                projectedSqft:projSqft.toFixed(2),
                confidence: ai?.confidence || null,
                areaSource: 'geodesic',
                pitchCorrected: cp > 0,
                pitchFactor:    f.toFixed(4),
              }, false);
            }
          } else {
            onRoofDataFetched({
              pitch:cp||null, azimuth:null, material:null,
              areaSqm:      actSqm.toFixed(2),
              areaSqft:     actSqft.toFixed(2),
              projectedSqm: projSqm.toFixed(2),
              projectedSqft:projSqft.toFixed(2),
              confidence:null, areaSource:'geodesic',
              pitchCorrected:cp>0, pitchFactor:f.toFixed(4),
            }, false);
          }
        }
        return;
      }

      // ── TAPE MEASURE (Line / Polyline) ────────────────────────────────
      // Draws every segment the user clicked PLUS a closing segment from
      // the last point back to the first, completing the perimeter loop.
      if (shape === 'Line' || shape === 'Polyline') {
        const pts = flattenRing(layer.getLatLngs());

        // Style the drawn line amber
        layer.setStyle?.({ color:'#F59E0B', weight:3, dashArray:'10 5' });

        const segments = [];
        let running    = 0;

        // ── Drawn segments ──────────────────────────────────────────────
        for (let i = 0; i < pts.length - 1; i++) {
          const d    = dist(pts[i], pts[i + 1]);
          const dFt  = d * M_TO_FT;
          const bear = getBearing(pts[i], pts[i + 1]);
          running   += d;
          segments.push({ dist:d, distFt:dFt, bearing:bear, running, isClosing:false });

          // Amber segment label with running total
          const mid = L.latLng((pts[i].lat + pts[i+1].lat) / 2, (pts[i].lng + pts[i+1].lng) / 2);
          L.marker(mid, {
            icon: L.divIcon({
              className: 'me-tape-seg-label',
              html:
                `<div style="font-size:12px;font-weight:900">${fmtM(d)}</div>` +
                `<div style="font-size:10px;color:#fde68a">${dFt.toFixed(2)} ft</div>` +
                `<div style="font-size:9px;color:#94a3b8">${bear}° · ∑ ${fmtM(running)}</div>`,
              iconSize:[110, 46], iconAnchor:[55, 23],
            }),
            interactive: false,
          }).addTo(persistentGroup.current);
        }

        // ── CLOSING SEGMENT (last → first) ─────────────────────────────
        // Always add this to complete the perimeter loop, regardless of
        // how many points were drawn (as long as there are ≥ 2 points).
        if (pts.length >= 2) {
          const last   = pts[pts.length - 1];
          const first  = pts[0];
          const dClose = dist(last, first);
          const dCloseFt = dClose * M_TO_FT;
          const bClose   = getBearing(last, first);
          running       += dClose;
          segments.push({ dist:dClose, distFt:dCloseFt, bearing:bClose, running, isClosing:true });

          // Orange-tinted closing segment line on the map
          L.polyline([last, first], {
            color:'#f97316', weight:2.5, dashArray:'8 4', interactive:false,
          }).addTo(persistentGroup.current);

          // Closing segment label (orange tint to distinguish)
          const midClose = L.latLng((last.lat + first.lat) / 2, (last.lng + first.lng) / 2);
          L.marker(midClose, {
            icon: L.divIcon({
              className: 'me-tape-close-label',
              html:
                `<div style="font-size:11px;font-weight:900">${fmtM(dClose)}</div>` +
                `<div style="font-size:10px;color:#fdba74">${dCloseFt.toFixed(2)} ft</div>` +
                `<div style="font-size:9px;color:#f97316;font-weight:700">↩ close · ∑ ${fmtM(running)}</div>`,
              iconSize:[110, 46], iconAnchor:[55, 23],
            }),
            interactive: false,
          }).addTo(persistentGroup.current);
        }

        const totalFt = running * M_TO_FT;
        console.log(
          `[ME] Tape | ${(pts.length - 1)} drawn segs + 1 closing | Total: ${running.toFixed(3)} m | ${totalFt.toFixed(2)} ft`
        );

        // ── Total label floated above path ───────────────────────────────
        const midIdx = Math.floor(pts.length / 2);
        L.marker(pts[Math.max(0, midIdx - 1)], {
          icon: L.divIcon({
            className: 'me-tape-total-label',
            html:
              `<div style="font-size:10px;color:#FCD34D;letter-spacing:1px;font-weight:700">📏 PERIMETER TOTAL</div>` +
              `<div style="font-size:20px;font-weight:900;color:#fff;line-height:1.1">${fmtM(running)}</div>` +
              `<div style="font-size:13px;color:#fde68a;font-weight:700">${totalFt.toFixed(2)} ft</div>` +
              `<div style="font-size:9px;color:#94a3b8;margin-top:2px">${segments.length} segments (incl. close)</div>`,
            iconSize:[200, 80], iconAnchor:[100, 80 + 14],
          }),
          interactive: false, zIndexOffset: 5000,
        }).addTo(persistentGroup.current);

        // Tooltip on layer
        layer.bindTooltip(
          `<div style="font-size:14px;font-weight:900">📏 ${fmtM(running)}</div>` +
          `<div style="font-size:11px;color:#FCD34D">${totalFt.toFixed(2)} ft</div>` +
          `<div style="font-size:10px;color:#94a3b8">${segments.length} segments</div>`,
          { permanent:true, direction:'top', className:'me-area-label' }
        ).openTooltip();

        onTapeSegments?.(segments);
        onMeasureTypeChange?.('tape');
        setTotalDisplay(running.toFixed(2));
        setTotalDisplayFt?.(totalFt.toFixed(2));
        setProjectedDisplay?.('0.00');
      }
    };

    m.on('pm:drawstart', onDrawStart);
    m.on('pm:create',    onCreate);
    return () => {
      m.off('pm:drawstart', onDrawStart);
      m.off('pm:create',    onCreate);
      m.off('pm:drawend');
      m.off('mousemove');
      delete m._setObstructionDrawPending;
    };
  }, [
    mapFromHook, setTotalDisplay, setTotalDisplayFt, setProjectedDisplay,
    onMeasureTypeChange, onTapeSegments, nearmapApiKey, onRoofDataFetched,
  ]);

  return <style>{LABEL_CSS}</style>;
}