import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';

// ── Sun position math (raw alt/az; alt can be negative at night) ─────────────
function getSunPos(lat, lng, hourDecimal) {
  const toR = d => d * Math.PI / 180;
  // Use the searched location's local date (not the device's date)
  const stdOffsetMs = Math.round(lng / 15) * 3600000;
  const locMs  = Date.now() + stdOffsetMs;
  const locDate = new Date(locMs);
  const doy  = Math.floor((locMs - Date.UTC(locDate.getUTCFullYear(), 0, 0)) / 86400000);
  const B    = toR((360 / 365) * (doy - 81));
  const EoT  = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const noon = 12 - (lng - Math.round(lng / 15) * 15) / 15 - EoT / 60;
  const ha   = toR((hourDecimal - noon) * 15);
  const decl = toR(23.45 * Math.sin(toR((360 / 365) * (doy - 81))));
  const latR = toR(lat);
  const sinAlt = Math.sin(latR) * Math.sin(decl) + Math.cos(latR) * Math.cos(decl) * Math.cos(ha);
  const alt  = Math.asin(Math.max(-1, Math.min(1, sinAlt))) * 180 / Math.PI;
  const cosAz = (Math.sin(decl) - Math.sin(toR(alt)) * Math.sin(latR)) / (Math.cos(toR(alt)) * Math.cos(latR) + 1e-9);
  let az = Math.acos(Math.max(-1, Math.min(1, cosAz))) * 180 / Math.PI;
  if (hourDecimal > noon) az = 360 - az;
  return { alt, az };
}

// Current clock time at the searched location (approximated from longitude)
function locationHourDecimal(lng) {
  const stdOffsetHrs = Math.round(lng / 15);
  const now = new Date();
  const utcHrs = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
  return ((utcHrs + stdOffsetHrs) + 48) % 24;
}

// Format decimal hour as HH:MM (24-hour)
function fmtHM(h) {
  if (h == null) return '--:--';
  let hh = Math.floor(h), mm = Math.round((h - hh) * 60);
  if (mm === 60) { hh += 1; mm = 0; }
  return `${String(hh % 24).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

const F = 'Urbanist, sans-serif';

const StatRow = ({ label, value, color }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
    <span style={{ fontFamily: F, fontSize: 13, color: '#90A1B9' }}>{label}</span>
    <span style={{ fontFamily: F, fontSize: 13, fontWeight: 600, color: color || '#E2E8F0' }}>{value}</span>
  </div>
);

const MetricBox = ({ label, value, unit }) => (
  <div style={{ flex: 1 }}>
    <div style={{ fontFamily: F, fontSize: 12, color: '#90A1B9', marginBottom: 4 }}>{label}</div>
    <div>
      <span style={{ fontFamily: F, fontSize: 22, fontWeight: 700, color: '#222F43' }}>{value}</span>
      {unit && <span style={{ fontFamily: F, fontSize: 13, color: '#718096', marginLeft: 3 }}>{unit}</span>}
    </div>
  </div>
);

const DragDots = () => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gridTemplateRows: 'repeat(2, 1fr)', gap: 2.4, width: 14, height: 9 }}>
    {Array.from({ length: 6 }).map((_, i) => (
      <span key={i} style={{ width: 2.4, height: 2.4, borderRadius: '50%', background: '#0F1923', display: 'block' }} />
    ))}
  </div>
);

const ShadingInfoPanel = ({
  confirmedLat   = -33.87,
  confirmedLng   = 151.21,
  pitchDeg       = 22,
  azimuthDeg     = 180,
  roofArea       = 70,
  material       = 'Tile',
  obstCount      = 2,
  shadingLossPct = 20,
  solarInsights,
  realFluxMap = null,
  dataLayersStatus = 'idle',
  shadingTimeValue,
  setShadingTimeValue,
}) => {
  const svgRef = useRef(null);
  const dragging = useRef(false);
  const liveRef = useRef(true);            // tracking real time until user drags
  const lngRef  = useRef(confirmedLng);    // latest lng for the interval closure
  const [live, setLive] = useState(true);  // mirror for re-render of the badge

  // ── Sync with the shared "Time of Day" value that drives the real tree
  // shadow on the map (TreeShadowCanvasLayer only understands a 6am-6pm
  // window on a 0-100 scale) — so dragging the sun here actually moves the
  // shadow, and moving the other Time of Day slider moves this marker too.
  const svToHour = useCallback((tv) => 6 + (Math.max(0, Math.min(100, tv ?? 50)) / 100) * 12, []);
  const hourToSv = useCallback((h) => Math.round(((Math.max(6, Math.min(18, h)) - 6) / 12) * 100), []);

  // ── Geometry: rings on clean altitude values ──
  const VBW = 278, VBH = 300;
  const cx = 139, cy = 150;
  const Rout  = 91;                 // horizon, altitude 0°
  const Rblue = Rout * (1 - 30/90); // ≈ 60.7  → altitude 30° — marker rides this ring
  const Rinn  = Rout * (1 - 60/90); // ≈ 30.3  → altitude 60°

  // Marker rides the BLUE ring: fixed radius, angle = real azimuth.
  // (alt is passed through only so day/night detection still works per-sample.)
  const project = useCallback((alt, az) => {
    const th = (az * Math.PI) / 180;
    return { x: cx + Rblue * Math.sin(th), y: cy - Rblue * Math.cos(th) };
  }, [Rblue]);

  // Full 24h loop sampled every ~3 min. Each point sits on the blue ring at its
  // real azimuth; `day` flags whether the sun is above the horizon at that time.
  const samples = useMemo(() => {
    const out = [];
    for (let t = 0; t <= 24; t += 0.05) {
      const s = getSunPos(confirmedLat, confirmedLng, t);
      const pt = project(s.alt, s.az);
      out.push({ t, alt: s.alt, az: s.az, day: s.alt > 0, ...pt });
    }
    return out;
  }, [confirmedLat, confirmedLng, project]);

  // Current marker time. Starts at location's local time; ticks every minute.
  const [time, setTime] = useState(() => locationHourDecimal(confirmedLng));

  // Sync to new location when the searched address changes
  useEffect(() => {
    lngRef.current = confirmedLng;
    if (liveRef.current) {
      const h = locationHourDecimal(confirmedLng);
      setTime(h);
      setShadingTimeValue?.(hourToSv(h));
    }
  }, [confirmedLng, hourToSv, setShadingTimeValue]);

  useEffect(() => {
    const id = setInterval(() => {
      if (liveRef.current) {
        const h = locationHourDecimal(lngRef.current);
        setTime(h);
        setShadingTimeValue?.(hourToSv(h));
      }
    }, 60000);
    return () => clearInterval(id);
  }, [hourToSv, setShadingTimeValue]);

  // Mirror the OTHER Time of Day control (ShadingAnalysis panel) when it's
  // the one that moved — but never fight an in-progress drag on this panel.
  useEffect(() => {
    if (shadingTimeValue == null || dragging.current) return;
    const h = svToHour(shadingTimeValue);
    setTime(prev => {
      if (Math.abs(prev - h) <= 0.1) return prev;
      liveRef.current = false; setLive(false);
      return h;
    });
  }, [shadingTimeValue, svToHour]);

  // Snap `time` to the nearest sample so the marker always sits on the ring.
  const current = useMemo(() => {
    if (!samples.length) return { t: time, alt: 0, az: 180, x: cx, y: cy, day: true };
    let best = samples[0], bd = Infinity;
    for (const p of samples) { const d = Math.abs(p.t - time); if (d < bd) { bd = d; best = p; } }
    return best;
  }, [samples, time]);

  // Exact sunrise & sunset via linear interpolation at the alt=0 crossings
  const { sunrise, sunset } = useMemo(() => {
    let rise = null, set = null;
    for (let i = 1; i < samples.length; i++) {
      const p = samples[i - 1], q = samples[i];
      if (!p.day && q.day && rise === null) {
        const frac = (-p.alt) / (q.alt - p.alt + 1e-9);
        rise = p.t + frac * (q.t - p.t);
      }
      if (p.day && !q.day && set === null) {
        const frac = p.alt / (p.alt - q.alt + 1e-9);
        set = p.t + frac * (q.t - p.t);
      }
    }
    return { sunrise: rise, sunset: set };
  }, [samples]);

  const markerPt = { x: current.x, y: current.y };
  const isNight = !current.day;

  // Drag: snap pointer to nearest point on the ring; pause live mode.
  const updateFromPointer = useCallback((clientX, clientY) => {
    const svg = svgRef.current;
    if (!svg || !samples.length) return;
    const rect = svg.getBoundingClientRect();
    const vx = ((clientX - rect.left) / rect.width)  * VBW;
    const vy = ((clientY - rect.top)  / rect.height) * VBH;
    let best = samples[0], bd = Infinity;
    for (const p of samples) {
      const d = (p.x - vx) ** 2 + (p.y - vy) ** 2;
      if (d < bd) { bd = d; best = p; }
    }
    setTime(best.t);
    setShadingTimeValue?.(hourToSv(best.t));
  }, [samples, hourToSv, setShadingTimeValue]);

  const onPointerDown = useCallback((e) => {
    dragging.current = true;
    liveRef.current = false; setLive(false);   // dragging pauses live tracking
    e.target.setPointerCapture?.(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
  }, [updateFromPointer]);
  const onPointerMove = useCallback((e) => {
    if (!dragging.current) return;
    updateFromPointer(e.clientX, e.clientY);
  }, [updateFromPointer]);
  const onPointerUp = useCallback((e) => {
    dragging.current = false;
    e.target.releasePointerCapture?.(e.pointerId);
  }, []);

  const resumeLive = useCallback(() => {
    liveRef.current = true; setLive(true);
    const h = locationHourDecimal(lngRef.current);
    setTime(h);
    setShadingTimeValue?.(hourToSv(h));
  }, [hourToSv, setShadingTimeValue]);

  // Derived stats — all sourced from Google Solar API via solarInsights when available
  const sun = { alt: Math.max(0, current.alt), az: current.az };
  const si  = solarInsights;

  // Annual solar irradiance (kWh/m²) — prefers the real per-pixel annual flux
  // average from the Solar API's dataLayers GeoTIFF (same data now driving the
  // Shading Analysis flux map/heatmap) over the maxSunshineHoursPerYear proxy
  // (1 peak sun hour ≈ 1 kWh/m², used only as a fallback before real data loads).
  const realYearlyEnergy = useMemo(() => {
    if (dataLayersStatus !== 'ready' || !realFluxMap?.data) return null;
    let sum = 0, count = 0;
    for (const row of realFluxMap.data) for (const v of row) { if (v > 0) { sum += v; count++; } }
    return count > 0 ? Math.round(sum / count) : null;
  }, [dataLayersStatus, realFluxMap]);
  const yearlyEnergy = realYearlyEnergy ?? (si?.maxSunHrs != null ? Math.round(si.maxSunHrs) : null);

  // Sun exposure: % of radiation NOT lost to shading
  const sunExposure = si?.shadingLossPct != null
    ? Math.round(100 - si.shadingLossPct)
    : Math.round(100 - (shadingLossPct || 0));

  // Solar access: accounts for partial-shading access (shading loss weighted at 75%)
  const solarAccess = si?.shadingLossPct != null
    ? Math.min(100, Math.round(100 - si.shadingLossPct * 0.75))
    : Math.min(100, Math.round(100 - (shadingLossPct || 0)) + 7);

  // Peak sun hours per day = maxSunshineHoursPerYear / 365
  const peakSunHours = si?.maxSunHrs != null ? (si.maxSunHrs / 365).toFixed(1) : null;

  // Daytime sun exposure: current day's daylight window (sunrise → sunset)
  const daytimeSunExp = sunrise != null && sunset != null
    ? (sunset - sunrise).toFixed(2)
    : null;

  // Roof area: always use the measured area from the roof editor (roofArea prop).
  // The API's roofAreaSqm is only a fallback if no measurement has been taken yet.
  const measuredArea = parseFloat(roofArea);
  const displayArea = (measuredArea > 0 ? measuredArea : si?.roofAreaSqm ?? 0).toFixed(1);

  // Shading loss for tip: prefer API value
  const shadingLossDisplay = si?.shadingLossPct ?? shadingLossPct;

  const timeStr = fmtHM(current.t);

  const orientLabel = azimuthDeg <= 22.5 || azimuthDeg > 337.5 ? 'N' :
    azimuthDeg <= 67.5  ? 'NE' : azimuthDeg <= 112.5 ? 'E'  :
    azimuthDeg <= 157.5 ? 'SE' : azimuthDeg <= 202.5 ? 'S'  :
    azimuthDeg <= 247.5 ? 'SW' : azimuthDeg <= 292.5 ? 'W'  : 'NW';

  const DASH = '2.62 2.62';
  const GREY = '#CBD5E1';
  const BLUE = '#4E61F6';
  const CARD = '#222F43';
  const SUB  = '#94A3B8';

  return (
    <div style={{ position: 'absolute', right: 10, top: 10, display: 'flex', gap: 8, zIndex: 4500, pointerEvents: 'auto' }}>

      {/* ── Sun Path Panel ── */}
      <div style={{ position: 'relative', width: 278, height: 376, boxSizing: 'border-box', background: '#FFF', borderRadius: 12, padding: 5, boxShadow: '0 8px 32px rgba(0,0,0,0.18)', display: 'flex', flexDirection: 'column', gap: 8 }}>

        <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 6 }}>
          <DragDots />
        </div>

        {/* "Current" pill + live indicator */}
        <div style={{
          position: 'absolute', top: 10, right: 8,
          minWidth: 88, height: 62, boxSizing: 'border-box',
          borderRadius: 16, background: 'rgba(255,255,255,0.8)',
          border: '1px solid rgba(45,55,72,0.06)', backdropFilter: 'blur(2px)',
          padding: '5.5px 12px', display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', gap: 1,
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        }}>
          <div
            onClick={resumeLive}
            title={live ? 'Tracking current time' : 'Tap to resume live'}
            style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}
          >
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: live ? '#22C55E' : '#CBD5E1', flexShrink: 0 }} />
            <span style={{ fontFamily: F, fontSize: 9, fontWeight: 600, color: live ? '#16A34A' : '#90A1B9' }}>
              {live ? 'Live' : 'now'}
            </span>
            <span style={{ fontFamily: F, fontSize: 8, color: '#B0BAC9' }}>
              {`UTC${Math.round(confirmedLng / 15) >= 0 ? '+' : ''}${Math.round(confirmedLng / 15)}`}
            </span>
          </div>
          <div style={{ fontFamily: F, fontSize: 14, fontWeight: 700, lineHeight: '18px', color: CARD, whiteSpace: 'nowrap' }}>{timeStr}</div>
          <div style={{ fontFamily: F, fontSize: 10, lineHeight: '14px', color: '#90A1B9', whiteSpace: 'nowrap' }}>
            Az: {Math.round(sun.az)}°&nbsp;&nbsp;El: {Math.round(Math.max(0, current.alt))}°
          </div>
        </div>

        {/* Title block */}
        <div style={{ padding: '0 8px' }}>
          <div style={{ fontFamily: F, fontSize: 14, fontWeight: 700, lineHeight: '20px', color: CARD }}>Sun Path</div>
          <div style={{ fontFamily: F, fontSize: 10, lineHeight: '15px', color: '#90A1B9' }}>
            {isNight ? 'Night — drag the moon around the ring' : 'Drag the sun around the ring'}
          </div>
        </div>

        {/* SVG diagram */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg
            ref={svgRef}
            width="268" height="290" viewBox={`0 0 ${VBW} ${VBH}`}
            style={{ display: 'block', overflow: 'visible', touchAction: 'none' }}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
          >
            {/* Daylight arc — warm highlight on the outer ring */}
            {sunrise != null && sunset != null && (() => {
              const sa = (sunrise / 24) * 2 * Math.PI, ea = (sunset / 24) * 2 * Math.PI;
              const sx = (cx + Rout * Math.sin(sa)).toFixed(2), sy = (cy - Rout * Math.cos(sa)).toFixed(2);
              const ex = (cx + Rout * Math.sin(ea)).toFixed(2), ey = (cy - Rout * Math.cos(ea)).toFixed(2);
              const large = (sunset - sunrise) > 12 ? 1 : 0;
              return (
                <path d={`M${sx} ${sy} A${Rout} ${Rout} 0 ${large} 1 ${ex} ${ey}`}
                  fill="none" stroke="#FED7AA" strokeWidth="4" strokeLinecap="round"/>
              );
            })()}

            {/* Altitude rings: 0° / 30° / 60° */}
            <circle cx={cx} cy={cy} r={Rout}  fill="none" stroke={GREY} strokeWidth="1.31" strokeDasharray={DASH}/>
            <circle cx={cx} cy={cy} r={Rblue} fill="none" stroke={BLUE} strokeWidth="1.31" strokeDasharray={DASH}/>
            <circle cx={cx} cy={cy} r={Rinn}  fill="none" stroke={GREY} strokeWidth="1.31" strokeDasharray={DASH}/>

            {/* 24-hour clock ticks just outside the outer ring */}
            {Array.from({ length: 24 }, (_, h) => {
              const a = (h / 24) * 2 * Math.PI;
              const r1 = Rout + 2;
              const r2 = h % 6 === 0 ? Rout + 9 : h % 2 === 0 ? Rout + 6 : Rout + 4;
              return (
                <line key={h}
                  x1={(cx + r1 * Math.sin(a)).toFixed(2)} y1={(cy - r1 * Math.cos(a)).toFixed(2)}
                  x2={(cx + r2 * Math.sin(a)).toFixed(2)} y2={(cy - r2 * Math.cos(a)).toFixed(2)}
                  stroke={h % 6 === 0 ? '#64748B' : '#CBD5E1'}
                  strokeWidth={h % 6 === 0 ? 1.3 : 0.8}
                />
              );
            })}

            {/* Hour labels at 03 / 09 / 15 / 21 (corners, clear of N/E/S/W) */}
            {[3, 9, 15, 21].map(h => {
              const a = (h / 24) * 2 * Math.PI, r = Rout + 16;
              return (
                <text key={h}
                  x={(cx + r * Math.sin(a)).toFixed(1)}
                  y={(cy - r * Math.cos(a) + 3.5).toFixed(1)}
                  textAnchor="middle" fontFamily={F} fontSize="8" fill="#64748B" fontWeight="600">
                  {String(h).padStart(2, '0')}
                </text>
              );
            })}

            {/* Cardinal markers (N up, E right, S down, W left) */}
            <path d={`M ${cx} ${cy - Rout - 32} L ${cx - 5.5} ${cy - Rout - 22} L ${cx + 5.5} ${cy - Rout - 22} Z`} fill="none" stroke="#475569" strokeWidth="1.5" strokeLinejoin="round"/>
            <text x={cx} y={cy - Rout - 9} textAnchor="middle" fontFamily={F} fontSize="13" fontWeight="700" fill="#475569">N</text>
            <text x={cx} y={cy + Rout + 16} textAnchor="middle" fontFamily={F} fontSize="13" fontWeight="700" fill="#475569">S</text>
            <path d={`M ${cx - 5.5} ${cy + Rout + 24} L ${cx + 5.5} ${cy + Rout + 24} L ${cx} ${cy + Rout + 34} Z`} fill="none" stroke="#475569" strokeWidth="1.5" strokeLinejoin="round"/>
            <path d={`M ${cx - Rout - 30} ${cy} L ${cx - Rout - 20} ${cy - 5.5} L ${cx - Rout - 20} ${cy + 5.5} Z`} fill="none" stroke="#475569" strokeWidth="1.5" strokeLinejoin="round"/>
            <text x={cx - Rout - 12} y={cy + 4.5} textAnchor="start" fontFamily={F} fontSize="13" fontWeight="700" fill="#475569">W</text>
            <text x={cx + Rout + 12} y={cy + 4.5} textAnchor="end" fontFamily={F} fontSize="13" fontWeight="700" fill="#475569">E</text>
            <path d={`M ${cx + Rout + 30} ${cy} L ${cx + Rout + 20} ${cy - 5.5} L ${cx + Rout + 20} ${cy + 5.5} Z`} fill="none" stroke="#475569" strokeWidth="1.5" strokeLinejoin="round"/>

            {/* Altitude tick labels */}
            <text x={cx + 4} y={cy - Rout + 11} fontFamily={F} fontSize="8" fill={SUB}>0°</text>
            <text x={cx + 4} y={cy - Rblue + 10} fontFamily={F} fontSize="8" fill="#9AA8C7">30°</text>
            <text x={cx + 4} y={cy - Rinn + 10} fontFamily={F} fontSize="8" fill={SUB}>60°</text>

            {/* Center crosshair */}
            <g stroke="#0F1923" strokeWidth="1.5" strokeLinecap="round">
              <circle cx={cx} cy={cy} r="6.5" fill="#FFF"/>
              <line x1={cx - 12} y1={cy} x2={cx - 6.5} y2={cy}/>
              <line x1={cx + 6.5} y1={cy} x2={cx + 12} y2={cy}/>
              <line x1={cx} y1={cy - 12} x2={cx} y2={cy - 6.5}/>
              <line x1={cx} y1={cy + 6.5} x2={cx} y2={cy + 12}/>
            </g>

            {/* Sunrise dot — orange, at clock position of sunrise time */}
            {sunrise != null && (() => {
              const a = (sunrise / 24) * 2 * Math.PI;
              return (
                <circle
                  cx={(cx + Rout * Math.sin(a)).toFixed(2)}
                  cy={(cy - Rout * Math.cos(a)).toFixed(2)}
                  r="4.5" fill="#F97316" stroke="white" strokeWidth="1.5"
                />
              );
            })()}

            {/* Sunset dot — purple, at clock position of sunset time */}
            {sunset != null && (() => {
              const a = (sunset / 24) * 2 * Math.PI;
              return (
                <circle
                  cx={(cx + Rout * Math.sin(a)).toFixed(2)}
                  cy={(cy - Rout * Math.cos(a)).toFixed(2)}
                  r="4.5" fill="#8B5CF6" stroke="white" strokeWidth="1.5"
                />
              );
            })()}

            {/* Draggable marker — sun by day, moon by night, locked to blue ring */}
            <g onPointerDown={onPointerDown} style={{ cursor: dragging.current ? 'grabbing' : 'grab' }}>
              <circle cx={markerPt.x} cy={markerPt.y} r="22" fill="transparent"/>
              {isNight ? (
                <>
                  <circle cx={markerPt.x} cy={markerPt.y} r="11" fill="#334155"/>
                  <path
                    d={`M ${markerPt.x - 1} ${markerPt.y - 8}
                        A 8 8 0 1 0 ${markerPt.x - 1} ${markerPt.y + 8}
                        A 6 6 0 1 1 ${markerPt.x - 1} ${markerPt.y - 8} Z`}
                    fill="#E2E8F0"
                  />
                </>
              ) : (
                <>
                  <circle cx={markerPt.x} cy={markerPt.y} r="15" fill="#1E2A3A"/>
                  <circle cx={markerPt.x} cy={markerPt.y} r="3.6" fill="none" stroke="#FFF" strokeWidth="1.5"/>
                  {[0, 45, 90, 135, 180, 225, 270, 315].map(a => {
                    const r = a * Math.PI / 180;
                    return (
                      <line key={a}
                        x1={markerPt.x + 6   * Math.cos(r)} y1={markerPt.y + 6   * Math.sin(r)}
                        x2={markerPt.x + 8.5 * Math.cos(r)} y2={markerPt.y + 8.5 * Math.sin(r)}
                        stroke="#FFF" strokeWidth="1.5" strokeLinecap="round"
                      />
                    );
                  })}
                </>
              )}
            </g>

            {/* Sunrise / sunset times + daylight duration at the bottom of the viewbox */}
            {sunrise != null && (
              <>
                <circle cx="10" cy="292" r="3.5" fill="#F97316"/>
                <text x="17" y="295.5" fontFamily={F} fontSize="9.5" fontWeight="700" fill="#F97316">
                  {fmtHM(sunrise)}
                </text>
              </>
            )}
            {sunrise != null && sunset != null && (() => {
              const dl = sunset - sunrise;
              const dh = Math.floor(dl), dm = Math.round((dl - dh) * 60);
              return (
                <text x={cx} y="295.5" fontFamily={F} fontSize="8" fill="#94A3B8" textAnchor="middle">
                  {dh}h {String(dm).padStart(2, '0')}m daylight
                </text>
              );
            })()}
            {sunset != null && (
              <>
                <text x="261" y="295.5" fontFamily={F} fontSize="9.5" fontWeight="700" fill="#8B5CF6" textAnchor="end">
                  {fmtHM(sunset)}
                </text>
                <circle cx="268" cy="292" r="3.5" fill="#8B5CF6"/>
              </>
            )}
          </svg>
        </div>
      </div>

      {/* ── Right column: Shader Information ── */}
      <div style={{ width: 324, height: 520, display: 'flex', flexDirection: 'column' }}>
        <div style={{ background: '#FFF', borderRadius: 16, boxShadow: '0 8px 32px rgba(0,0,0,0.18)', display: 'flex', flexDirection: 'column', height: '100%', boxSizing: 'border-box', overflow: 'hidden' }}>
          <div style={{ fontFamily: F, fontSize: 16, fontWeight: 700, color: CARD, padding: '16px 16px 12px', flexShrink: 0 }}>Shader information</div>
          <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '0 16px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>

            {shadingLossDisplay > 0 && (
              <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 10, padding: '10px 12px', display: 'flex', gap: 8 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, marginTop: 1 }}>
                  <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" stroke="#F59E0B" strokeWidth="1.5"/>
                  <path d="M12 9v4M12 17v.5" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                <div>
                  <div style={{ fontFamily: F, fontSize: 12, fontWeight: 700, color: '#92400E' }}>Optimization Tip:</div>
                  <div style={{ fontFamily: F, fontSize: 12, color: '#92400E', lineHeight: 1.5, marginTop: 2 }}>
                    Consider power optimizers or micro-inverters to reduce {Number(shadingLossDisplay).toFixed(1)}% shading impact.
                  </div>
                </div>
              </div>
            )}

            <div style={{ border: '1px solid #EEF1F6', borderRadius: 12, padding: '16px 16px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style={{ fontFamily: F, fontSize: 13, color: '#5A6B82' }}>Yearly Average Energy</span>
                <div>
                  <span style={{ fontFamily: F, fontSize: 26, fontWeight: 700, color: '#4E61F6' }}>
                    {yearlyEnergy != null ? yearlyEnergy.toLocaleString() : '—'}
                  </span>
                  <span style={{ fontFamily: F, fontSize: 12, color: '#90A1B9' }}> kWh/m²</span>
                </div>
              </div>
              <div style={{ borderTop: '1px solid #F1F5F9' }} />
              <div style={{ display: 'flex', gap: 16 }}>
                <MetricBox label="Sun Exposure" value={`${sunExposure}%`}/>
                <MetricBox label="Peak Sun Hours" value={peakSunHours ?? '—'} unit="h/day"/>
              </div>
              <MetricBox label="Daytime Sun Exposure" value={daytimeSunExp ?? '—'} unit="h/day"/>
            </div>

            <div style={{ background: '#131927', borderRadius: 12, padding: '18px 16px', display: 'flex', flexDirection: 'column', gap: 0 }}>
              <div style={{ fontFamily: F, fontSize: 14, fontWeight: 700, color: '#FFF', marginBottom: 12 }}>Roof Summary</div>
              <StatRow label="Total Area:"   value={`${displayArea} m²`}/>
              <StatRow label="Orientation:"  value={`${orientLabel} (${Math.round(azimuthDeg)}°)`}/>
              <StatRow label="Tilt Angle:"   value={<>{pitchDeg}<span style={{ fontSize: 9 }}>°</span></>}/>
              <StatRow label="Material:"     value={material}/>
              <StatRow label="Obstructions:" value={obstCount}/>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 6 }}>
                <span style={{ fontFamily: F, fontSize: 13, color: '#90A1B9' }}>Solar Access:</span>
                <span style={{ fontFamily: F, fontSize: 13, fontWeight: 700, color: '#22C55E' }}>{solarAccess}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShadingInfoPanel;