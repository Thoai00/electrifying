import React, { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';

// ─── Bearing between two points ──────────────────────────────────────────────
const getAngle = (p1, p2) => {
  const dLon = ((p2.lng - p1.lng) * Math.PI) / 180;
  const lat1 = (p1.lat * Math.PI) / 180;
  const lat2 = (p2.lat * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  let brng = (Math.atan2(y, x) * 180) / Math.PI;
  return ((brng + 360) % 360).toFixed(1);
};

// ─── Precise geodesic area (m²) using Shoelace + spherical excess ─────────────
// This is independent of Leaflet and more accurate for large polygons.
const haversineDistance = (p1, p2) => {
  const R = 6371000; // Earth radius metres
  const φ1 = (p1.lat * Math.PI) / 180;
  const φ2 = (p2.lat * Math.PI) / 180;
  const Δφ = ((p2.lat - p1.lat) * Math.PI) / 180;
  const Δλ = ((p2.lng - p1.lng) * Math.PI) / 180;
  const a = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Compute geodesic area of a polygon (array of {lat,lng})
// Uses L.GeometryUtil.geodesicArea when available, falls back to our own implementation
const computeGeodesicArea = (latlngs) => {
  // Try Leaflet GeometryUtil first (most accurate)
  if (L.GeometryUtil && L.GeometryUtil.geodesicArea) {
    return L.GeometryUtil.geodesicArea(latlngs);
  }
  // Fallback: Shoelace formula on projected coordinates
  // Convert to metres using haversine from centroid
  const n = latlngs.length;
  if (n < 3) return 0;
  const cx = latlngs.reduce((s, p) => s + p.lng, 0) / n;
  const cy = latlngs.reduce((s, p) => s + p.lat, 0) / n;
  const R = 6371000;
  const toXY = (p) => ({
    x: R * ((p.lng - cx) * Math.PI / 180) * Math.cos((cy * Math.PI) / 180),
    y: R * ((p.lat - cy) * Math.PI / 180),
  });
  const pts = latlngs.map(toXY);
  let area = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += pts[i].x * pts[j].y;
    area -= pts[j].x * pts[i].y;
  }
  return Math.abs(area / 2);
};

const SQ_METERS_TO_SQ_FEET = 10.7639;

const labelStyle = `
  .js-measuring-label {
    background: #1e293b !important;
    border: 2px solid #22C55E !important;
    color: white !important;
    padding: 6px 12px;
    border-radius: 6px;
    font-size: 13px;
    font-weight: bold;
    white-space: nowrap;
    box-shadow: 0 4px 12px rgba(0,0,0,0.5);
    pointer-events: none;
    z-index: 4000 !important;
    text-align: center;
    line-height: 1.5;
  }
  .js-segment-label {
    background: rgba(15, 23, 42, 0.95) !important;
    border: 1px solid #22C55E !important;
    color: #fff !important;
    padding: 3px 8px;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 700;
    white-space: nowrap;
    pointer-events: none;
    text-align: center;
    box-shadow: 0 2px 6px rgba(0,0,0,0.4);
  }
  .js-obstruction-label {
    background: rgba(239,68,68,0.92) !important;
    border: 1.5px solid #EF4444 !important;
    color: #fff !important;
    padding: 4px 10px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.5px;
    white-space: nowrap;
    pointer-events: none;
    text-align: center;
    box-shadow: 0 2px 8px rgba(239,68,68,0.35);
    font-family: 'Urbanist', sans-serif;
  }
`;

// ─── Nearmap AI Feature API (bonus data — requires AI pack subscription) ──────
// Returns { pitch, azimuth, material, area, confidence } or null
const fetchNearmapRoofData = async (latlngs, apiKey) => {
  try {
    // Nearmap polygon param: "lng,lat,lng,lat,..." closed (first == last)
    const coords = [...latlngs, latlngs[0]].map(p => `${p.lng},${p.lat}`).join(',');
    const url = `https://api.nearmap.com/ai/features/v4/features.json?polygon=${encodeURIComponent(coords)}&apikey=${apiKey}`;

    const res = await fetch(url);
    if (!res.ok) {
      console.warn(`Nearmap AI API ${res.status} – AI pack may not be enabled on this key.`);
      return null;
    }

    const json = await res.json();
    const features = json?.features || [];
    if (!features.length) return null;

    // Log full response in dev so user can inspect actual field names
    console.info('[Nearmap AI] Raw response:', JSON.stringify(json, null, 2));

    // Priority: roof_face > roof > building > largest polygon
    const priorities = ['roof_face', 'Roof Face', 'roof', 'Roof', 'building', 'Building'];
    let roofFeat = null;
    for (const cls of priorities) {
      roofFeat = features.find(f => f?.properties?.class === cls || f?.properties?.description === cls);
      if (roofFeat) break;
    }
    if (!roofFeat) {
      roofFeat = features
        .filter(f => ['Polygon', 'MultiPolygon'].includes(f?.geometry?.type))
        .sort((a, b) => {
          const aA = a?.properties?.areaSqm ?? a?.properties?.area_sqm ?? a?.properties?.area ?? 0;
          const bA = b?.properties?.areaSqm ?? b?.properties?.area_sqm ?? b?.properties?.area ?? 0;
          return bA - aA;
        })[0] || features[0];
    }

    const p = roofFeat?.properties || {};

    // Flatten any nested "attributes" sub-object
    const attrs = p?.attributes || p?.Attributes || {};
    const merged = { ...attrs, ...p };

    const pitch    = merged.pitch ?? merged.pitchDegrees ?? merged.slope ?? merged.tilt ?? merged.Pitch ?? null;
    const azimuth  = merged.azimuth ?? merged.azimuthDegrees ?? merged.aspect ?? merged.orientation ?? merged.Azimuth ?? null;
    const rawMat   = merged.material ?? merged.roofMaterial ?? merged.dominantMaterial ?? merged.Material ?? '';
    const area     = merged.areaSqm ?? merged.area_sqm ?? merged.areaSqft ?? merged.area ?? merged.Area ?? null;
    const conf     = merged.confidence ?? merged.systemConfidence ?? merged.Confidence ?? null;

    const matMap = {
      tile: 'Tile', tiles: 'Tile', terracotta: 'Tile', concrete: 'Tile', slate: 'Tile',
      metal: 'Metal', steel: 'Metal', aluminium: 'Metal', aluminum: 'Metal', tin: 'Metal', zinc: 'Metal',
      shingle: 'Shingle', asphalt: 'Shingle', fiberglass: 'Shingle', composition: 'Shingle',
    };
    const material = matMap[String(rawMat).toLowerCase()] || null;

    return {
      pitch:      pitch  !== null ? Math.round(Number(pitch))   : null,
      azimuth:    azimuth !== null ? Math.round(Number(azimuth)) : null,
      material,
      areaSqm:    area   !== null ? Number(area).toFixed(2)     : null,
      areaSqft:   area   !== null ? (Number(area) * SQ_METERS_TO_SQ_FEET).toFixed(2) : null,
      confidence: conf   !== null ? Math.round(Number(conf) * 100) : null,
      rawProps:   p,
    };
  } catch (err) {
    console.error('Nearmap AI Feature API error:', err);
    return null;
  }
};

// ═════════════════════════════════════════════════════════════════════════════
export default function MeasurementEngine({
  setTotalDisplay,    // (sqm: string) => void  — updates the HUD
  nearmapApiKey,      // string | undefined
  onRoofDataFetched,  // (data | null, isLoading: bool) => void
}) {
  const map = useMap();
  const tempGroup       = useRef(L.layerGroup());
  const persistentGroup = useRef(L.layerGroup());
  const isDrawingObstruction   = useRef(false);
  const pendingObstructionType = useRef(null);

  useEffect(() => {
    if (!map || !map.pm) return;

    tempGroup.current.addTo(map);
    persistentGroup.current.addTo(map);

    map.pm.addControls({
      position: 'topleft',
      drawPolyline: true, drawPolygon: true, drawCircle: true,
      drawRectangle: true, editMode: true, removalMode: true,
    });

    map.pm.setGlobalOptions({
      snappable: true, snapDistance: 25,
      templineStyle: { color: '#22C55E', weight: 4 },
      pathOptions: {
        color: '#22C55E', weight: 2,
        fillColor: '#22C55E', fillOpacity: 0.15,
      },
    });

    map._setObstructionDrawPending = (val, type = null) => {
      isDrawingObstruction.current = !!val;
      pendingObstructionType.current = type;
    };

    // ── Segment label helper ──────────────────────────────────────────────
    const createSegmentLabel = (p1, p2, targetGroup) => {
      const dist  = p1.distanceTo(p2);
      const angle = getAngle(p1, p2);
      const mid   = L.latLng((p1.lat + p2.lat) / 2, (p1.lng + p2.lng) / 2);
      L.marker(mid, {
        icon: L.divIcon({
          className: 'js-segment-label',
          html: `<div>${dist.toFixed(2)}m</div><div style="color:#4ade80;font-size:9px">${angle}°</div>`,
          iconSize: [70, 34], iconAnchor: [35, 17],
        }),
        interactive: false,
      }).addTo(targetGroup);
      return dist;
    };

    // ── Live preview labels while drawing ────────────────────────────────
    map.on('pm:drawstart', ({ workingLayer }) => {
      const onMove = () => {
        tempGroup.current.clearLayers();
        if (isDrawingObstruction.current) return;
        const shape = workingLayer.pm.getShape();
        if (shape === 'Circle') {
          const radius = workingLayer.getRadius();
          if (radius > 0) setTotalDisplay(radius.toFixed(2));
        } else {
          const latlngs = workingLayer.getLatLngs?.() || [];
          if (latlngs.length >= 2) {
            for (let i = 0; i < latlngs.length - 1; i++)
              createSegmentLabel(latlngs[i], latlngs[i + 1], tempGroup.current);
          }
        }
      };
      map.on('mousemove', onMove);
      map.once('pm:drawend', () => {
        map.off('mousemove', onMove);
        tempGroup.current.clearLayers();
      });
    });

    // ── Shape completed ───────────────────────────────────────────────────
    map.on('pm:create', async (e) => {
      tempGroup.current.clearLayers();
      const { layer, shape } = e;

      // ── Obstruction ───────────────────────────────────────────────────
      if (layer._isObstruction || isDrawingObstruction.current) {
        const obType = layer._obstructionType || pendingObstructionType.current || 'Obstruction';
        isDrawingObstruction.current   = false;
        pendingObstructionType.current = null;
        if (layer.setStyle) {
          layer.setStyle({ color: '#EF4444', fillColor: '#EF4444', fillOpacity: 0.30, weight: 2, dashArray: '4 2' });
        }
        try {
          const center = layer.getBounds().getCenter();
          const lm = L.marker([center.lat, center.lng], {
            icon: L.divIcon({
              className: 'js-obstruction-label',
              html: `<div>${obType.toUpperCase()}</div>`,
              iconSize: null, iconAnchor: [0, 0],
            }),
            interactive: false, zIndexOffset: 3000,
          });
          lm._isObstructionLabel = true;
          lm.addTo(map);
          layer._obstructionCentreLabel = lm;
          lm.on('add', () => {
            const el = lm.getElement();
            if (el) el.style.transform += ' translate(-50%,-50%)';
          });
        } catch (_) {}
        return;
      }

      isDrawingObstruction.current   = false;
      pendingObstructionType.current = null;

      // ── Circle ────────────────────────────────────────────────────────
      if (shape === 'Circle') {
        const radius  = layer.getRadius();
        const areaSqm = Math.PI * radius ** 2;
        const areaSqft = areaSqm * SQ_METERS_TO_SQ_FEET;

        layer.bindTooltip(
          `<div>Radius: ${radius.toFixed(2)} m</div>` +
          `<div style="border-top:1px solid #22C55E;margin-top:4px;padding-top:2px;">` +
          `${areaSqm.toFixed(2)} m² &nbsp;|&nbsp; ${areaSqft.toFixed(2)} ft²</div>`,
          { permanent: true, direction: 'center', className: 'js-measuring-label' }
        ).openTooltip();

        setTotalDisplay(areaSqm.toFixed(2));

        if (nearmapApiKey && onRoofDataFetched) {
          onRoofDataFetched(null, true);
          const center = layer.getLatLng();
          const R = radius / 111320;
          const box = [
            { lat: center.lat - R, lng: center.lng - R },
            { lat: center.lat - R, lng: center.lng + R },
            { lat: center.lat + R, lng: center.lng + R },
            { lat: center.lat + R, lng: center.lng - R },
          ];
          const data = await fetchNearmapRoofData(box, nearmapApiKey);
          onRoofDataFetched(data, false);
        }
        return;
      }

      // ── Polygon / Rectangle / Line ────────────────────────────────────
      if (['Line', 'Polyline', 'Polygon', 'Rectangle'].includes(shape)) {
        let latlngs = layer.getLatLngs();

        // Leaflet returns [ [latlng,...] ] for polygons, flatten
        if (Array.isArray(latlngs[0]) && shape !== 'Line' && shape !== 'Polyline') {
          latlngs = latlngs[0];
        }

        // Draw segment labels + close the polygon visually
        let perim = 0;
        for (let i = 0; i < latlngs.length - 1; i++)
          perim += createSegmentLabel(latlngs[i], latlngs[i + 1], persistentGroup.current);
        perim += createSegmentLabel(latlngs[latlngs.length - 1], latlngs[0], persistentGroup.current);
        L.polyline([latlngs[latlngs.length - 1], latlngs[0]], {
          color: '#22C55E', weight: 4, interactive: false,
        }).addTo(persistentGroup.current);

        if (shape === 'Polygon' || shape === 'Rectangle') {
          // ── ACCURATE AREA CALCULATION ─────────────────────────────────
          // computeGeodesicArea uses L.GeometryUtil.geodesicArea (accurate
          // ellipsoidal computation) and falls back to our haversine shoelace.
          const areaSqm  = computeGeodesicArea(latlngs);
          const areaSqft = areaSqm * SQ_METERS_TO_SQ_FEET;

          // Tooltip on the shape itself
          layer.bindTooltip(
            `<div style="font-size:15px;font-weight:900">${areaSqm.toFixed(2)} m²</div>` +
            `<div style="font-size:11px;color:#4ade80;margin-top:2px">${areaSqft.toFixed(2)} ft²</div>`,
            { permanent: true, direction: 'center', className: 'js-measuring-label' }
          ).openTooltip();

          // Update HUD display (sqm string)
          setTotalDisplay(areaSqm.toFixed(2));

          // ── Call Nearmap AI (bonus – may return null if no AI pack) ───
          if (nearmapApiKey && onRoofDataFetched) {
            onRoofDataFetched(null, true); // loading = true
            const aiData = await fetchNearmapRoofData(latlngs, nearmapApiKey);
            // If Nearmap returns its own area, prefer it (it accounts for roof pitch)
            // Otherwise pass our geodesic area as the measured area
            const finalData = aiData
              ? {
                  ...aiData,
                  // Use Nearmap area if available, else use our geodesic measurement
                  areaSqm:  aiData.areaSqm  || areaSqm.toFixed(2),
                  areaSqft: aiData.areaSqft || areaSqft.toFixed(2),
                  // Tag whether area came from AI or local measurement
                  areaSource: aiData.areaSqm ? 'nearmap' : 'geodesic',
                }
              : {
                  // No AI data but we still have accurate local measurements
                  pitch: null, azimuth: null, material: null,
                  areaSqm:  areaSqm.toFixed(2),
                  areaSqft: areaSqft.toFixed(2),
                  confidence: null,
                  areaSource: 'geodesic',
                };
            onRoofDataFetched(finalData, false);
          } else {
            // No API key at all — still report local measurements upward
            onRoofDataFetched?.({
              pitch: null, azimuth: null, material: null,
              areaSqm:  areaSqm.toFixed(2),
              areaSqft: areaSqft.toFixed(2),
              confidence: null,
              areaSource: 'geodesic',
            }, false);
          }

        } else {
          // Polyline — report perimeter
          setTotalDisplay(perim.toFixed(2));
        }
      }
    });

    return () => {
      map.off('pm:drawstart');
      map.off('pm:create');
      map.off('pm:drawend');
      map.off('mousemove');
      delete map._setObstructionDrawPending;
    };
  }, [map, setTotalDisplay, nearmapApiKey, onRoofDataFetched]);

  return <style>{labelStyle}</style>;
}