import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css';
import '@geoman-io/leaflet-geoman-free';

// ─── Haversine distance (metres) ─────────────────────────────────────────────
const haversineDistance = (p1, p2) => {
  const R = 6371008.8;
  const lat1 = (p1.lat * Math.PI) / 180;
  const lat2 = (p2.lat * Math.PI) / 180;
  const dLat = ((p2.lat - p1.lat) * Math.PI) / 180;
  const dLon = ((p2.lng - p1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// ─── Geodesic polygon area (m²) ──────────────────────────────────────────────
const geodesicArea = (latlngs) => {
  // Prefer leaflet-geometryutil if available
  if (L.GeometryUtil?.geodesicArea) {
    return Math.abs(L.GeometryUtil.geodesicArea(latlngs));
  }
  const n = latlngs.length;
  if (n < 3) return 0;
  const cx = latlngs.reduce((s, p) => s + p.lng, 0) / n;
  const cy = latlngs.reduce((s, p) => s + p.lat, 0) / n;
  const R = 6371008.8;
  const cosLat = Math.cos((cy * Math.PI) / 180);
  const pts = latlngs.map((p) => ({
    x: R * ((p.lng - cx) * Math.PI / 180) * cosLat,
    y: R * ((p.lat - cy) * Math.PI / 180),
  }));
  let area = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
  }
  return Math.abs(area / 2);
};

const SQ_FT = 10.76391;

const fmtDist = (m) => {
  if (m >= 1000) return `${(m / 1000).toFixed(3)} km`;
  if (m >= 100) return `${m.toFixed(1)} m`;
  return `${m.toFixed(2)} m`;
};
const fmtArea = (m2) => {
  if (m2 >= 10000) return `${(m2 / 10000).toFixed(4)} ha`;
  return `${m2.toFixed(2)} m²`;
};

// ─── Known landmarks ──────────────────────────────────────────────────────────
const LANDMARKS = [
  {
    id: 'australia_square',
    name: 'Australia Square',
    city: 'Sydney, NSW',
    desc: '95 Pitt St — Circular tower block',
    lat: -33.8671, lng: 151.2074, zoom: 19,
    color: '#FF6B35',
    truth: {
      blockArea: 5500,
      blockAreaFt: 59200,
      note: 'City block site ≈ 5,500 m² | Tower roof ≈ 900 m² (circular)',
    },
  },
  {
    id: 'opera_house',
    name: 'Sydney Opera House',
    city: 'Sydney, NSW',
    desc: 'Bennelong Point — UNESCO World Heritage',
    lat: -33.8568, lng: 151.2153, zoom: 18,
    color: '#22C55E',
    truth: {
      blockArea: 18000,
      blockAreaFt: 193750,
      note: 'Total site ≈ 18,000 m² | Main hall roof ≈ 2,100 m²',
    },
  },
  {
    id: 'parliament_house',
    name: 'Parliament House',
    city: 'Canberra, ACT',
    desc: 'Capital Hill — Australian Parliament',
    lat: -35.3081, lng: 149.1244, zoom: 17,
    color: '#3B82F6',
    truth: {
      blockArea: 250000,
      blockAreaFt: 2691000,
      note: 'Total floor area ≈ 250,000 m² | Site ≈ 320,000 m²',
    },
  },
  {
    id: 'mcg',
    name: 'MCG',
    city: 'Melbourne, VIC',
    desc: 'Yarra Park — largest stadium in Southern Hemisphere',
    lat: -37.82, lng: 144.9834, zoom: 17,
    color: '#A855F7',
    truth: {
      blockArea: 42000,
      blockAreaFt: 452000,
      note: 'Oval field ≈ 18,000 m² | Total complex ≈ 42,000 m²',
    },
  },
];

const NEARMAP_KEY = 'ZDk1YjU0NjMtMzM0ZC00YzViLTkyOGQtY2U0NzQ2YWJhOGMz';

// ─── CSS ──────────────────────────────────────────────────────────────────────
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Urbanist:wght@400;600;700;900&family=JetBrains+Mono:wght@400;700&display=swap');

  .mv-root {
    width: 100vw; height: 100vh;
    display: flex; flex-direction: column;
    background: #0a0f1e; color: #e2e8f0;
    font-family: 'Urbanist', sans-serif;
    overflow: hidden;
  }
  .mv-header {
    background: #0d1422;
    border-bottom: 1px solid #1e293b;
    padding: 12px 20px;
    display: flex; align-items: center; gap: 14px;
    flex-shrink: 0;
  }
  .mv-header h1 { font-size: 15px; font-weight: 900; color: #fff; margin: 0; }
  .mv-header p  { font-size: 11px; color: #64748b; margin: 2px 0 0; }
  .mv-badge {
    background: #22C55E22; border: 1px solid #22C55E55;
    color: #22C55E; font-size: 10px; font-weight: 700;
    padding: 2px 8px; border-radius: 20px; letter-spacing: 0.5px;
  }
  .mv-body { display: flex; flex: 1; overflow: hidden; }
  .mv-map  { flex: 1; height: 100%; }

  /* ── Side panel ── */
  .mv-panel {
    width: 320px; flex-shrink: 0;
    background: #0d1422; border-left: 1px solid #1e293b;
    display: flex; flex-direction: column; overflow: hidden;
  }
  .mv-panel-sec {
    padding: 12px 14px; border-bottom: 1px solid #1e293b;
  }
  .mv-panel-sec h2 {
    font-size: 10px; font-weight: 700; color: #64748b;
    letter-spacing: 1.2px; text-transform: uppercase; margin: 0 0 8px;
  }
  .mv-scroll { flex: 1; overflow-y: auto; padding: 12px 14px; }

  /* ── Landmark btn ── */
  .mv-lm-btn {
    display: flex; align-items: flex-start; gap: 10px;
    padding: 9px 11px; border-radius: 10px;
    border: 1px solid #1e293b; background: #111827;
    cursor: pointer; width: 100%; text-align: left;
    margin-bottom: 6px; transition: all 0.15s;
    font-family: 'Urbanist', sans-serif;
  }
  .mv-lm-btn:hover { border-color: #22C55E44; background: #0f1f15; }
  .mv-lm-btn.active { border-color: #22C55E88; background: #0f2419; }
  .mv-lm-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; margin-top: 4px; }
  .mv-lm-name { font-size: 12px; font-weight: 700; color: #e2e8f0; }
  .mv-lm-city { font-size: 10px; color: #64748b; }
  .mv-lm-truth {
    font-size: 10px; color: #94a3b8; margin-top: 4px;
    padding: 3px 6px; background: #0a0f1e; border-radius: 4px;
    font-family: 'JetBrains Mono', monospace;
  }

  /* ── Result cards ── */
  .mv-card {
    border-radius: 10px; border: 1.5px solid #1e293b;
    background: #111827; padding: 12px; margin-bottom: 8px;
  }
  .mv-card-label {
    font-size: 10px; color: #64748b; font-weight: 700;
    letter-spacing: 0.8px; text-transform: uppercase; margin-bottom: 4px;
  }
  .mv-card-val {
    font-size: 24px; font-weight: 900; color: #fff; line-height: 1;
  }
  .mv-card-val span { font-size: 15px; color: #22C55E; margin-left: 3px; }
  .mv-card-sub {
    font-size: 12px; color: #94a3b8; margin-top: 3px;
    font-family: 'JetBrains Mono', monospace;
  }
  .mv-acc-row { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
  .mv-acc-bg  { flex: 1; height: 5px; background: #1e293b; border-radius: 3px; overflow: hidden; }
  .mv-acc-bar { height: 100%; border-radius: 3px; transition: width 0.5s ease; }
  .mv-instructions {
    background: #0f172a; border: 1px solid #22C55E33;
    border-radius: 8px; padding: 10px 12px;
    font-size: 11px; line-height: 1.8; color: #94a3b8;
  }
  .mv-instructions strong { color: #22C55E; }

  /* ── Toolbar ── */
  .mv-toolbar {
    padding: 8px 12px; border-top: 1px solid #1e293b;
    display: flex; gap: 6px; flex-shrink: 0;
  }
  .mv-btn {
    flex: 1; padding: 9px 0; border-radius: 8px; border: none;
    font-family: 'Urbanist', sans-serif; font-weight: 800;
    font-size: 12px; cursor: pointer; transition: opacity 0.15s;
  }
  .mv-btn:hover { opacity: 0.85; }
  .mv-btn-green  { background: #22C55E; color: #000; }
  .mv-btn-blue   { background: #3B82F6; color: #fff; }
  .mv-btn-dark   { background: #1e293b; color: #94a3b8; }

  /* ── Debug log ── */
  .mv-debug {
    background: #05080f; border-top: 1px solid #1e293b;
    font-family: 'JetBrains Mono', monospace; font-size: 10px;
    color: #4ade80; padding: 6px 12px;
    height: 72px; overflow-y: auto; flex-shrink: 0;
  }
  .mv-debug-line { margin-bottom: 1px; }
  .mv-debug-line.warn { color: #fbbf24; }

  /* ── Leaflet overrides ── */
  .leaflet-pm-toolbar { display: none !important; }
  .mval-seg-label {
    background: rgba(15,23,42,0.95) !important;
    border: 1px solid #22C55E !important;
    color: #fff !important;
    padding: 3px 8px; border-radius: 4px;
    font-size: 11px; font-weight: 700;
    white-space: nowrap; pointer-events: none;
    text-align: center;
  }
  .mval-poly-label {
    background: #1e293b !important;
    border: 2px solid #22C55E !important;
    color: #fff !important;
    padding: 6px 12px; border-radius: 6px;
    font-size: 13px; font-weight: bold;
    white-space: nowrap; pointer-events: none;
    text-align: center; box-shadow: 0 4px 12px rgba(0,0,0,0.5);
  }
  .mval-line-label {
    background: rgba(30,41,59,0.97) !important;
    border: 2px solid #3B82F6 !important;
    color: #fff !important;
    padding: 6px 14px; border-radius: 8px;
    font-size: 13px; font-weight: 800;
    white-space: nowrap; pointer-events: none;
    text-align: center; box-shadow: 0 4px 16px rgba(59,130,246,0.4);
  }
`;

// ─── Map engine (inner component, has access to useMap) ───────────────────────
function ValidatorEngine({ onMeasure, onLog, commandRef }) {
  const map = useMap();
  const tempGrp = useRef(L.layerGroup());
  const measGrp = useRef(L.layerGroup());

  useEffect(() => {
    if (!map?.pm) return;
    tempGrp.current.addTo(map);
    measGrp.current.addTo(map);

    map.pm.setGlobalOptions({
      snappable: true, snapDistance: 20,
      templineStyle: { color: '#22C55E', weight: 3 },
      pathOptions: {
        color: '#22C55E', weight: 2,
        fillColor: '#22C55E', fillOpacity: 0.15,
      },
    });

    // expose draw/clear commands to parent via ref
    commandRef.current = {
      drawPolygon: () => map.pm.enableDraw('Polygon'),
      drawLine:    () => map.pm.enableDraw('Line'),
      clear: () => {
        measGrp.current.clearLayers();
        tempGrp.current.clearLayers();
        // remove layer tooltips
        map.eachLayer((l) => {
          if (l.getTooltip?.()) {
            try { l.unbindTooltip(); } catch (_) {}
          }
        });
      },
      flyTo: (lat, lng, zoom) => map.flyTo([lat, lng], zoom, { duration: 1.2 }),
    };

    // ── segment label helper ──────────────────────────────────────────────
    const segLabel = (p1, p2, grp) => {
      const dist = p1.distanceTo ? p1.distanceTo(p2) : haversineDistance(p1, p2);
      const dLon = ((p2.lng - p1.lng) * Math.PI) / 180;
      const φ1 = (p1.lat * Math.PI) / 180;
      const φ2 = (p2.lat * Math.PI) / 180;
      const y = Math.sin(dLon) * Math.cos(φ2);
      const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(dLon);
      const bearing = (((Math.atan2(y, x) * 180) / Math.PI + 360) % 360).toFixed(1);
      const mid = L.latLng((p1.lat + p2.lat) / 2, (p1.lng + p2.lng) / 2);
      L.marker(mid, {
        icon: L.divIcon({
          className: 'mval-seg-label',
          html: `<div>${fmtDist(dist)}</div><div style="color:#4ade80;font-size:9px">${bearing}°</div>`,
          iconSize: [80, 34], iconAnchor: [40, 17],
        }),
        interactive: false,
      }).addTo(grp);
      return dist;
    };

    // ── live preview ──────────────────────────────────────────────────────
    const onDrawStart = ({ workingLayer }) => {
      const onMove = () => {
        tempGrp.current.clearLayers();
        let lls = workingLayer.getLatLngs?.() ?? [];
        while (Array.isArray(lls[0])) lls = lls[0];
        if (lls.length >= 2)
          for (let i = 0; i < lls.length - 1; i++)
            segLabel(lls[i], lls[i + 1], tempGrp.current);
      };
      map.on('mousemove', onMove);
      map.once('pm:drawend', () => {
        map.off('mousemove', onMove);
        tempGrp.current.clearLayers();
      });
    };

    // ── shape complete ────────────────────────────────────────────────────
    const onCreate = ({ layer, shape }) => {
      tempGrp.current.clearLayers();

      if (['Polygon', 'Rectangle'].includes(shape)) {
        let lls = layer.getLatLngs();
        while (Array.isArray(lls[0])) lls = lls[0];

        let perim = 0;
        for (let i = 0; i < lls.length - 1; i++)
          perim += segLabel(lls[i], lls[i + 1], measGrp.current);
        perim += segLabel(lls[lls.length - 1], lls[0], measGrp.current);

        L.polyline([lls[lls.length - 1], lls[0]], {
          color: '#22C55E', weight: 3, interactive: false,
        }).addTo(measGrp.current);

        const areaSqm = geodesicArea(lls);
        const areaSqft = areaSqm * SQ_FT;

        layer.bindTooltip(
          `<div style="font-size:14px;font-weight:900">${fmtArea(areaSqm)}</div>` +
          `<div style="font-size:11px;color:#4ade80">${areaSqft.toFixed(0)} ft²</div>` +
          `<div style="font-size:10px;color:#94a3b8">Perim: ${fmtDist(perim)}</div>`,
          { permanent: true, direction: 'center', className: 'mval-poly-label' }
        ).openTooltip();

        onLog(`POLYGON ${areaSqm.toFixed(2)} m² | ${areaSqft.toFixed(0)} ft² | perim ${fmtDist(perim)}`);
        onMeasure({ type: 'polygon', areaSqm, areaSqft, perim });

      } else if (['Line', 'Polyline'].includes(shape)) {
        let lls = layer.getLatLngs();
        while (Array.isArray(lls[0])) lls = lls[0];

        let totalDist = 0;
        for (let i = 0; i < lls.length - 1; i++)
          totalDist += segLabel(lls[i], lls[i + 1], measGrp.current);

        const midPt = lls[Math.floor((lls.length - 1) / 2)];
        L.marker(midPt, {
          icon: L.divIcon({
            className: 'mval-line-label',
            html:
              `<div>📏 Total: ${fmtDist(totalDist)}</div>` +
              `<div style="font-size:10px;color:#93c5fd">${(totalDist * 3.28084).toFixed(1)} ft</div>`,
            iconSize: [190, 42], iconAnchor: [95, -8],
          }),
          interactive: false, zIndexOffset: 5000,
        }).addTo(measGrp.current);

        layer.bindTooltip(
          `<div style="font-size:13px;font-weight:900">📏 ${fmtDist(totalDist)}</div>` +
          `<div style="font-size:11px;color:#93c5fd">${(totalDist * 3.28084).toFixed(2)} ft</div>`,
          { permanent: true, direction: 'top', className: 'mval-poly-label' }
        ).openTooltip();

        onLog(`LINE ${totalDist.toFixed(3)} m | ${(totalDist * 3.28084).toFixed(2)} ft | ${lls.length - 1} segments`);
        onMeasure({ type: 'line', distM: totalDist, distFt: totalDist * 3.28084 });
      }
    };

    map.on('pm:drawstart', onDrawStart);
    map.on('pm:create', onCreate);

    return () => {
      map.off('pm:drawstart', onDrawStart);
      map.off('pm:create', onCreate);
      map.off('pm:drawend');
      map.off('mousemove');
    };
  }, [map, onMeasure, onLog, commandRef]);

  return null;
}

// ─── Main exported component ──────────────────────────────────────────────────
export default function MeasurementValidator() {
  const [activeLandmark, setActiveLandmark] = useState(LANDMARKS[0]);
  const [result, setResult]                 = useState(null);
  const [logs, setLogs]                     = useState(['▶ Validator ready — select a landmark and draw']);
  const commandRef = useRef(null);
  const logEndRef  = useRef(null);

  const addLog = (msg) => {
    const time = new Date().toLocaleTimeString('en-AU', { hour12: false });
    setLogs((prev) => [...prev.slice(-40), `${time}  ${msg}`]);
  };

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const flyTo = (lm) => {
    setActiveLandmark(lm);
    setResult(null);
    commandRef.current?.clear();
    commandRef.current?.flyTo(lm.lat, lm.lng, lm.zoom);
    addLog(`→ ${lm.name}`);
  };

  const handleMeasure = (data) => setResult(data);

  // ── accuracy calc ─────────────────────────────────────────────────────────
  const accuracy =
    result?.type === 'polygon' && activeLandmark?.truth?.blockArea
      ? Math.max(
          0,
          100 -
            (Math.abs(result.areaSqm - activeLandmark.truth.blockArea) /
              activeLandmark.truth.blockArea) *
              100
        )
      : null;

  const accColor =
    accuracy === null ? '#64748b'
    : accuracy > 90 ? '#22C55E'
    : accuracy > 70 ? '#f59e0b'
    : '#ef4444';

  return (
    <>
      <style>{styles}</style>
      <div className="mv-root">

        {/* ── Header ─────────────────────────────────────────────────────── */}
        <div className="mv-header">
          <div style={{ flex: 1 }}>
            <h1>📐 Measurement Accuracy Validator</h1>
            <p>Haversine geodesic • Nearmap imagery • Known building ground truth</p>
          </div>
          <div className="mv-badge">GEODESIC</div>
        </div>

        {/* ── Body ───────────────────────────────────────────────────────── */}
        <div className="mv-body">

          {/* Map */}
          <div className="mv-map">
            <MapContainer
              center={[activeLandmark.lat, activeLandmark.lng]}
              zoom={activeLandmark.zoom}
              minZoom={1} maxZoom={25}
              style={{ width: '100%', height: '100%' }}
              zoomControl={false}
            >
              <TileLayer
                url={`https://api.nearmap.com/tiles/v3/Vert/{z}/{x}/{y}.jpg?apikey=${NEARMAP_KEY}`}
                minZoom={1} maxZoom={25} maxNativeZoom={21} tileSize={256}
              />
              <ValidatorEngine
                onMeasure={handleMeasure}
                onLog={addLog}
                commandRef={commandRef}
              />
            </MapContainer>
          </div>

          {/* Side panel */}
          <div className="mv-panel">

            {/* Landmark list */}
            <div className="mv-panel-sec">
              <h2>Landmarks</h2>
              {LANDMARKS.map((lm) => (
                <button
                  key={lm.id}
                  className={`mv-lm-btn${activeLandmark.id === lm.id ? ' active' : ''}`}
                  onClick={() => flyTo(lm)}
                >
                  <div className="mv-lm-dot" style={{ background: lm.color }} />
                  <div>
                    <div className="mv-lm-name">{lm.name}</div>
                    <div className="mv-lm-city">{lm.city} — {lm.desc}</div>
                    <div className="mv-lm-truth">{lm.truth.note}</div>
                  </div>
                </button>
              ))}
            </div>

            {/* Results */}
            <div className="mv-scroll">
              {!result ? (
                <div className="mv-instructions">
                  <strong>How to test:</strong><br />
                  1. Click a landmark above to fly there<br />
                  2. Click <strong>Draw Area</strong> or <strong>Draw Line</strong><br />
                  3. Trace the building outline on the map<br />
                  4. Double-click to finish — compare here<br /><br />
                  Accuracy uses the <strong>Haversine formula</strong> (same as GPS). Expected error: <strong>&lt; 0.5%</strong>
                </div>
              ) : (
                <>
                  {/* Measured value */}
                  <div className="mv-card" style={{ borderColor: '#22C55E44' }}>
                    <div className="mv-card-label">
                      {result.type === 'line' ? 'Line Distance' : 'Measured Area'}
                    </div>
                    <div className="mv-card-val">
                      {result.type === 'line'
                        ? fmtDist(result.distM)
                        : fmtArea(result.areaSqm)}
                    </div>
                    <div className="mv-card-sub">
                      {result.type === 'line'
                        ? `${result.distFt.toFixed(2)} ft`
                        : `${result.areaSqft.toFixed(0)} ft²`}
                    </div>
                    {result.type === 'polygon' && (
                      <div className="mv-card-sub" style={{ marginTop: 4 }}>
                        Perimeter: {fmtDist(result.perim)}
                      </div>
                    )}
                  </div>

                  {/* Ground truth */}
                  {result.type === 'polygon' && activeLandmark?.truth?.blockArea && (
                    <div className="mv-card">
                      <div className="mv-card-label">Ground Truth</div>
                      <div style={{ fontSize: 11, color: '#64748b', marginBottom: 6 }}>
                        {activeLandmark.truth.note}
                      </div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: '#e2e8f0' }}>
                        {activeLandmark.truth.blockArea.toLocaleString()} m²
                      </div>
                      <div className="mv-card-sub">
                        {activeLandmark.truth.blockAreaFt?.toLocaleString()} ft²
                      </div>
                    </div>
                  )}

                  {/* Accuracy meter */}
                  {accuracy !== null && (
                    <div className="mv-card" style={{ borderColor: accColor + '55' }}>
                      <div className="mv-card-label">Accuracy vs Truth</div>
                      <div className="mv-acc-row">
                        <div style={{ fontSize: 22, fontWeight: 900, color: accColor }}>
                          {accuracy.toFixed(1)}%
                        </div>
                        <div className="mv-acc-bg">
                          <div
                            className="mv-acc-bar"
                            style={{ width: `${accuracy}%`, background: accColor }}
                          />
                        </div>
                      </div>
                      <div style={{ fontSize: 10, color: '#64748b', marginTop: 6 }}>
                        Δ {Math.abs(result.areaSqm - activeLandmark.truth.blockArea).toFixed(0)} m²
                        &nbsp;({((Math.abs(result.areaSqm - activeLandmark.truth.blockArea) / activeLandmark.truth.blockArea) * 100).toFixed(1)}% error)
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Draw controls */}
            <div className="mv-toolbar">
              <button
                className="mv-btn mv-btn-green"
                onClick={() => commandRef.current?.drawPolygon()}
              >
                ⬡ Draw Area
              </button>
              <button
                className="mv-btn mv-btn-blue"
                onClick={() => commandRef.current?.drawLine()}
              >
                ╱ Draw Line
              </button>
              <button
                className="mv-btn mv-btn-dark"
                onClick={() => { commandRef.current?.clear(); setResult(null); addLog('Cleared'); }}
              >
                🗑 Clear
              </button>
            </div>

            {/* Debug log */}
            <div className="mv-debug">
              {logs.map((line, i) => (
                <div key={i} className={`mv-debug-line${line.includes('LINE') || line.includes('POLYGON') ? ' warn' : ''}`}>
                  {line}
                </div>
              ))}
              <div ref={logEndRef} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}