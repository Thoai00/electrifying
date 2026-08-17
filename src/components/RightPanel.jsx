import React, { useState, useMemo, useEffect } from 'react';

const font = 'Urbanist, sans-serif';
const SQ_M_TO_FT = 10.7639;

const PANEL_CSS = `
@keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}
@keyframes rpFadeIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:translateY(0)}}
.rp-scroll::-webkit-scrollbar{width:3px}
.rp-scroll::-webkit-scrollbar-track{background:transparent}
.rp-scroll::-webkit-scrollbar-thumb{background:rgba(148,163,184,.3);border-radius:99px}
`;

/* ─── ICONS ──────────────────────────────────────────────────────────────── */
const NMIcon = () => <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><rect width="10" height="10" rx="2" fill="#FF6B35"/><path opacity=".9" d="M2.5 7.5L5 2.5L7.5 7.5H2.5Z" fill="white"/></svg>;
const LockIcon = () => <svg width="11" height="11" viewBox="0 0 12 12" fill="none"><rect x="1.5" y="5.5" width="9" height="6" rx="1.5" stroke="#FF6B35" strokeWidth="1"/><path d="M3.5 5.5V4C3.5 2.619 4.619 1.5 6 1.5C7.381 1.5 8.5 2.619 8.5 4V5.5" stroke="#FF6B35" strokeWidth="1" strokeLinecap="round"/><circle cx="6" cy="8.5" r="1" fill="#FF6B35"/></svg>;
const SolarIcon = () => <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="3" stroke="#F59E0B" strokeWidth="1.2"/><path d="M7 1V2.5M7 11.5V13M1 7H2.5M11.5 7H13M2.93 2.93L3.99 3.99M10.01 10.01L11.07 11.07M11.07 2.93L10.01 3.99M3.99 10.01L2.93 11.07" stroke="#F59E0B" strokeWidth="1.2" strokeLinecap="round"/></svg>;
const DelIcon = () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M13 3.667L12.587 10.35C12.481 12.058 12.429 12.912 12 13.526C11.789 13.829 11.517 14.085 11.2 14.278C10.561 14.667 9.706 14.667 7.995 14.667C6.282 14.667 5.426 14.667 4.786 14.277C4.47 14.084 4.197 13.828 3.986 13.524C3.558 12.909 3.506 12.054 3.403 10.344L3 3.667" stroke="#FB2C36" strokeLinecap="round" strokeLinejoin="round"/><path d="M2 3.667H14M10.704 3.667L10.249 2.728C9.946 2.104 9.795 1.792 9.534 1.598C9.063 1.333 8.716 1.333 8.023 1.333C7.313 1.333 6.957 1.333 6.664 1.489C6.214 1.811 6.067 2.134 5.772 2.781L5.369 3.667" stroke="#FB2C36" strokeLinecap="round" strokeLinejoin="round"/><path d="M6.334 11V7M9.666 11V7" stroke="#FB2C36" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const ObsIcon = () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M8 14.667C11.682 14.667 14.667 11.682 14.667 8C14.667 4.318 11.682 1.333 8 1.333C4.318 1.333 1.333 4.318 1.333 8C1.333 11.682 4.318 14.667 8 14.667Z" stroke="#E7000B" strokeLinecap="round" strokeLinejoin="round"/><path d="M8 10H8.007" stroke="#E7000B" strokeLinecap="round" strokeLinejoin="round"/><path d="M8 8V5.333" stroke="#E7000B" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const RoofIcon = () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M.667 14L2.762 2H13.238L15.333 14H.667Z" stroke="#131927" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M1.333 11H14.667M2 8H14M2.667 5H13.333M8 2V14" stroke="#131927" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/></svg>;

// Obstruction type icons (text-based emoji for simplicity, easily replaceable)
const OB_ICONS = {
  'Chimney': '🏭',
  'Vent': '💨',
  'Skylight': '🔆',
  'HVAC': '❄️',
  'Solar Panel': '☀️',
  'Dormer': '🏠',
  'Antenna': '📡',
  'Water Tank': '💧',
};
const getObIcon = type => OB_ICONS[type] || '⚠️';

/* ─── ATOMS ──────────────────────────────────────────────────────────────── */
const Toggle = ({ active, onToggle }) => (
  <div onClick={onToggle} style={{ width: 44, height: 24, borderRadius: 12, cursor: 'pointer', flexShrink: 0, background: active ? '#4E61F6' : '#CBD5E0', position: 'relative', transition: 'background .25s', userSelect: 'none' }}>
    <div style={{ position: 'absolute', top: 2, left: active ? 22 : 2, width: 20, height: 20, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,.2)', transition: 'left .25s' }} />
  </div>
);

const Slider = ({ min, max, value, onChange, disabled }) => {
  const pct = ((Number(value) - min) / (max - min)) * 100;
  return (
    <div style={{ position: 'relative', width: '100%', height: 20, display: 'flex', alignItems: 'center', opacity: disabled ? .4 : 1 }}>
      <div style={{ position: 'absolute', left: 0, right: 0, height: 6, borderRadius: 99, background: '#EDF2F7', overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: disabled ? '#CBD5E0' : '#4E61F6', borderRadius: 99, transition: 'width .15s' }} />
      </div>
      <input type="range" min={min} max={max} value={Number(value)} disabled={disabled} onChange={onChange}
        style={{ position: 'absolute', left: 0, right: 0, width: '100%', height: 20, opacity: 0, cursor: disabled ? 'not-allowed' : 'pointer', margin: 0, zIndex: 2 }} />
      <div style={{ position: 'absolute', left: `calc(${pct}% - 10px)`, width: 20, height: 20, borderRadius: '50%', background: '#fff', border: `2px solid ${disabled ? '#CBD5E0' : '#4E61F6'}`, pointerEvents: 'none', zIndex: 1, top: '50%', transform: 'translateY(-50%)', boxSizing: 'border-box', boxShadow: '0 1px 4px rgba(0,0,0,.15)' }} />
    </div>
  );
};

const Skel = ({ w = '60%' }) => (
  <div style={{ height: 11, borderRadius: 5, width: w, background: 'linear-gradient(90deg,rgba(255,255,255,.05) 0%,rgba(255,255,255,.18) 50%,rgba(255,255,255,.05) 100%)', backgroundSize: '200% 100%', animation: 'shimmer 1.4s ease-in-out infinite' }} />
);

/* ─── HELPERS ────────────────────────────────────────────────────────────── */
const orient = az => {
  const a = ((Number(az) % 360) + 360) % 360;
  if (a <= 22.5 || a > 337.5) return 'N';
  if (a <= 67.5) return 'NE';
  if (a <= 112.5) return 'E';
  if (a <= 157.5) return 'SE';
  if (a <= 202.5) return 'S';
  if (a <= 247.5) return 'SW';
  if (a <= 292.5) return 'W';
  return 'NW';
};

const solarScore = (p, az, mat, obs) => {
  const af = 1 - (Math.abs(Number(az) - 180) / 180) * .25;
  const pp = Number(p);
  const pf = pp < 5 ? .80 : pp < 10 ? .85 : pp < 20 ? .93 : pp <= 30 ? 1 : pp <= 40 ? .95 : .87;
  const mf = mat === 'Metal' ? .98 : mat === 'Shingle' ? .99 : 1;
  return Math.round(Math.max(0, Math.min(100, af * pf * mf * 100 - obs * 3.5)));
};
const solarCol = s => s >= 90 ? '#22C55E' : s >= 70 ? '#F59E0B' : '#EF4444';

/* ─── AUTO-DETECTED OBSTRUCTIONS BANNER ─────────────────────────────────── */
const AutoObstructionsBanner = ({ items }) => {
  if (!items || items.length === 0) return null;
  return (
    <div style={{ width: '100%', borderRadius: 12, border: '1px solid rgba(249,115,22,.25)', background: 'rgba(249,115,22,.05)', padding: '10px 12px', boxSizing: 'border-box', flexShrink: 0, animation: 'rpFadeIn .3s ease' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
        <span style={{ fontSize: 13 }}>🤖</span>
        <span style={{ fontFamily: font, fontSize: 11, fontWeight: 700, color: '#C2410C' }}>AI Detected {items.length} Roof Feature{items.length !== 1 ? 's' : ''}</span>
        <div style={{ marginLeft: 'auto', background: 'rgba(255,107,53,.15)', borderRadius: 5, padding: '1px 6px' }}>
          <span style={{ fontFamily: font, fontSize: 9, fontWeight: 700, color: '#FF6B35' }}>Nearmap AI</span>
        </div>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
        {items.map((ob, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '3px 9px', borderRadius: 20, background: '#fff', border: '1px solid rgba(249,115,22,.25)', boxShadow: '0 1px 3px rgba(0,0,0,.06)' }}>
            <span style={{ fontSize: 10 }}>{getObIcon(ob.type)}</span>
            <span style={{ fontFamily: font, fontSize: 10, fontWeight: 600, color: '#92400E' }}>{ob.type}</span>
            {ob.confidence && <span style={{ fontFamily: font, fontSize: 9, color: '#B45309' }}>{ob.confidence}%</span>}
          </div>
        ))}
      </div>
      <div style={{ fontFamily: font, fontSize: 9, color: '#92400E', marginTop: 7, lineHeight: 1.5 }}>
        These features were auto-detected by Nearmap AI. You can also manually mark additional obstructions using the drawing tools on the left.
      </div>
    </div>
  );
};

/* ─── ROOF SUMMARY ───────────────────────────────────────────────────────── */
const RoofSummary = ({ pitch, azimuth, material, obsCount, nearmapData, loading }) => {
  const score = useMemo(() => solarScore(pitch, azimuth, material, obsCount), [pitch, azimuth, material, obsCount]);
  const sc = solarCol(score);
  const sqm = nearmapData?.areaSqm || '—';
  const sqft = nearmapData?.areaSqft || (sqm !== '—' ? (parseFloat(sqm) * SQ_M_TO_FT).toFixed(2) : '—');
  const fromNM = nearmapData?.areaSource === 'nearmap';
  const R = { display: 'flex', justifyContent: 'space-between', alignItems: 'center' };
  const L2 = { color: '#90A1B9', fontFamily: font, fontSize: 12, fontWeight: 400 };
  const V = { color: '#fff', fontFamily: font, fontSize: 12, fontWeight: 700 };
  return (
    <div style={{ width: '100%', padding: 13, borderRadius: 14, background: '#0F172B', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 7, flexShrink: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
        <span style={{ color: '#CAD5E2', fontFamily: font, fontSize: 12, fontWeight: 700 }}>Roof Summary</span>
        {loading && <div style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'rgba(255,107,53,.15)', borderRadius: 6, padding: '2px 7px' }}><div style={{ width: 5, height: 5, borderRadius: '50%', background: '#FF6B35', animation: 'pulse 1s infinite' }} /><span style={{ color: '#FF6B35', fontFamily: font, fontSize: 9, fontWeight: 600 }}>AI…</span></div>}
        {!loading && nearmapData && <div style={{ display: 'flex', alignItems: 'center', gap: 3, background: fromNM ? 'rgba(255,107,53,.15)' : 'rgba(34,197,94,.12)', borderRadius: 6, padding: '2px 7px' }}>{fromNM ? <NMIcon /> : <span style={{ fontSize: 8 }}>📐</span>}<span style={{ color: fromNM ? '#FF6B35' : '#22C55E', fontFamily: font, fontSize: 9, fontWeight: 600 }}>{fromNM ? 'Nearmap AI' : 'Measured'}</span></div>}
      </div>
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {[...Array(5)].map((_, i) => <div key={i} style={R}><div style={{ height: 10, borderRadius: 4, background: 'rgba(255,255,255,.1)', width: '35%' }} /><Skel w={`${38 + i * 5}%`} /></div>)}
        </div>
      ) : (
        <>
          <div style={R}><span style={L2}>Total Area:</span>{sqm !== '—' ? <div style={{ textAlign: 'right' }}><div style={V}>{sqm} m²</div><div style={{ color: '#90A1B9', fontSize: 9, fontFamily: font }}>{sqft} ft²</div></div> : <span style={V}>—</span>}</div>
          <div style={R}><span style={L2}>Orientation:</span><span style={V}>{azimuth !== null && azimuth !== undefined ? `${orient(azimuth)} (${azimuth}°)` : '—'}</span></div>
          <div style={R}><span style={L2}>Tilt Angle:</span><span style={V}>{pitch !== null && pitch !== undefined ? `${pitch}°` : '—'}</span></div>
          <div style={R}>
            <span style={L2}>Material:</span>
            <span style={V}>
              {material
                ? material
                : <span style={{ color: '#64748B', fontSize: 11, fontWeight: 400 }}>Not detected</span>
              }
            </span>
          </div>
          <div style={R}><span style={L2}>Obstructions:</span><span style={V}>{obsCount}</span></div>
          {nearmapData?.confidence != null && (
            <div style={{ padding: '3px 8px', borderRadius: 6, background: 'rgba(255,107,53,.10)', border: '1px solid rgba(255,107,53,.2)', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#FF6B35', fontFamily: font, fontSize: 9 }}>AI Confidence</span>
              <span style={{ color: '#FF6B35', fontFamily: font, fontSize: 10, fontWeight: 700 }}>{nearmapData.confidence}%</span>
            </div>
          )}
          <div style={{ height: 1, background: 'rgba(255,255,255,.1)', margin: '2px 0' }} />
          <div style={R}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}><SolarIcon /><span style={L2}>Solar Access:</span></div>
            <span style={{ ...V, color: sc }}>{score}%</span>
          </div>
          <div style={{ width: '100%', height: 5, borderRadius: 99, background: 'rgba(255,255,255,.10)', overflow: 'hidden' }}>
            <div style={{ width: `${score}%`, height: '100%', borderRadius: 99, background: sc, transition: 'width .4s ease' }} />
          </div>
          <div style={{ color: 'rgba(144,161,185,.7)', fontFamily: font, fontSize: 9, marginTop: 2 }}>
            {score >= 90 ? 'Excellent solar potential.' : score >= 70 ? 'Good solar potential. Minor losses.' : 'Reduced access — check orientation.'}
          </div>
        </>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════════════════════════════════ */
export default function RightPanel({
  material, setMaterial, pitch, setPitch, azimuth, setAzimuth,
  obstructions = [], onDeleteObstruction, roofArea, nearmapData, isLoadingNearmapData,
  trees = [], onDeleteTree, trimZones = [], onDeleteTrim,
}) {
  const [activeTab, setActiveTab] = useState('Geometry');
  const [showObs, setShowObs] = useState(true);

  // ── auto-detect mode ──────────────────────────────────────────────────────
  const [autoDetect, setAutoDetect] = useState(true);
  const [nmHasPitch,    setNmHasPitch]    = useState(false);
  const [nmHasAzimuth,  setNmHasAzimuth]  = useState(false);
  const [nmHasMaterial, setNmHasMaterial] = useState(false);

  // Manual override values
  const [manPitch,    setManPitch]    = useState(22);
  const [manAzimuth,  setManAzimuth]  = useState(180);
  const [manMaterial, setManMaterial] = useState('Tile');

  useEffect(() => {
    if (!nearmapData) return;

    // Check pitch
    const hp = nearmapData.pitch !== null && nearmapData.pitch !== undefined;
    // Check azimuth — 0 is valid (North)
    const ha = nearmapData.azimuth !== null && nearmapData.azimuth !== undefined;
    // Check material — must be a real non-empty value
    const hm = !!(nearmapData.material &&
      nearmapData.material.trim() !== '' &&
      nearmapData.material.toLowerCase() !== 'n/a' &&
      nearmapData.material.toLowerCase() !== 'null' &&
      nearmapData.material.toLowerCase() !== 'undefined');

    setNmHasPitch(hp);
    setNmHasAzimuth(ha);
    setNmHasMaterial(hm);

    if (!autoDetect) return;

    if (hp) {
      const v = Number(nearmapData.pitch);
      setPitch(String(v));
      setManPitch(v);
    }
    if (ha) {
      const v = Number(nearmapData.azimuth);
      setAzimuth(String(v));
      setManAzimuth(v);
    }
    if (hm) {
      setMaterial(nearmapData.material);
      setManMaterial(nearmapData.material);
    }
  }, [nearmapData]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleAuto = () => {
    const next = !autoDetect;
    setAutoDetect(next);
    if (next && nearmapData) {
      if (nearmapData.pitch !== null && nearmapData.pitch !== undefined) {
        setPitch(String(nearmapData.pitch));
        setManPitch(Number(nearmapData.pitch));
      }
      if (nearmapData.azimuth !== null && nearmapData.azimuth !== undefined) {
        setAzimuth(String(nearmapData.azimuth));
        setManAzimuth(Number(nearmapData.azimuth));
      }
      const hm = !!(nearmapData.material &&
        nearmapData.material.trim() !== '' &&
        nearmapData.material.toLowerCase() !== 'n/a');
      if (hm) {
        setMaterial(nearmapData.material);
        setManMaterial(nearmapData.material);
      }
    } else if (!next) {
      setPitch(String(manPitch));
      setAzimuth(String(manAzimuth));
      setMaterial(manMaterial);
    }
  };

  // Display values
  const dispPitch    = autoDetect ? (nmHasPitch    && nearmapData ? Number(nearmapData.pitch)    : Number(pitch)   || 22)  : manPitch;
  const dispAzimuth  = autoDetect ? (nmHasAzimuth  && nearmapData ? Number(nearmapData.azimuth)  : Number(azimuth) ?? 180) : manAzimuth;
  const dispMaterial = autoDetect ? (nmHasMaterial && nearmapData ? nearmapData.material          : material        || null) : (manMaterial || null);

  const displaySqm  = nearmapData?.areaSqm || roofArea || '—';
  const displaySqft = nearmapData?.areaSqft
    ? nearmapData.areaSqft
    : roofArea && roofArea !== '0.00'
      ? (parseFloat(roofArea) * SQ_M_TO_FT).toFixed(2)
      : '—';
  const matImages = { Tile: '/tile.png', Metal: '/metal.png', Shingle: '/shingle.png' };

  // Auto-detected obstructions from Nearmap
  const autoObstructions = nearmapData?.detectedObstructions || null;

  /* ── chip helpers ─────────────────────────────────────────────────────── */
  const ValueBox = ({ ok, load, children }) => (
    <div style={{ padding: '2px 8px', borderRadius: 5, border: ok && !load ? '1px solid rgba(255,107,53,.35)' : '1px solid rgba(45,55,72,.12)', background: ok && !load ? 'rgba(255,107,53,.07)' : '#fff' }}>
      <span style={{ color: ok && !load ? '#FF6B35' : '#2D3748', fontFamily: font, fontSize: 11, fontWeight: 700 }}>{children}</span>
    </div>
  );

  /* ── Material display helper ──────────────────────────────────────────── */
  const MaterialStatusChip = () => {
    if (isLoadingNearmapData) return (
      <div style={{ background: 'rgba(255,107,53,.10)', borderRadius: 4, padding: '1px 6px', animation: 'pulse 1s infinite' }}>
        <span style={{ color: '#FF6B35', fontFamily: font, fontSize: 9, fontWeight: 600 }}>Detecting…</span>
      </div>
    );
    if (autoDetect && nmHasMaterial) return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 3, background: 'rgba(255,107,53,.10)', borderRadius: 4, padding: '1px 5px' }}>
        <NMIcon /><span style={{ color: '#FF6B35', fontFamily: font, fontSize: 9, fontWeight: 600 }}>AI detected</span>
      </div>
    );
    if (autoDetect && !nmHasMaterial && nearmapData && !isLoadingNearmapData) return (
      <div style={{ background: 'rgba(100,116,139,.08)', borderRadius: 4, padding: '1px 6px', border: '1px solid rgba(100,116,139,.15)' }}>
        <span style={{ color: '#64748B', fontFamily: font, fontSize: 9, fontWeight: 600 }}>Not available — select manually</span>
      </div>
    );
    return null;
  };

  /* ── Geometry tab content ─────────────────────────────────────────────── */
  const geometryContent = (
    <>
      {/* ━━━ ① AUTO-DETECT TOGGLE ━━━ */}
      <div style={{ width: '100%', padding: '12px 13px', borderRadius: 13, boxSizing: 'border-box', flexShrink: 0, border: autoDetect ? '1.5px solid rgba(78,97,246,.45)' : '1px solid rgba(45,55,72,.10)', background: autoDetect ? 'linear-gradient(135deg,rgba(78,97,246,.08),rgba(255,107,53,.04))' : '#FAFAFA', transition: 'all .3s' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div style={{ width: 30, height: 30, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', background: autoDetect ? 'rgba(78,97,246,.13)' : 'rgba(45,55,72,.06)', flexShrink: 0 }}>
            {autoDetect
              ? <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.5" stroke="#4E61F6" strokeWidth="1.3" /><path d="M5 8L7 10L11 6" stroke="#4E61F6" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
              : <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M3 8H13M9 4L13 8L9 12" stroke="#718096" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ color: autoDetect ? '#4E61F6' : '#2D3748', fontFamily: font, fontSize: 12, fontWeight: 700 }}>Auto-detect</div>
          </div>
          <Toggle active={autoDetect} onToggle={toggleAuto} />
        </div>
      </div>

      {/* ━━━ ④ AUTO-DETECTED OBSTRUCTIONS (chimney/vent/skylight) ━━━ */}
      {autoObstructions && autoObstructions.length > 0 && (
        <AutoObstructionsBanner items={autoObstructions} />
      )}

      {/* ━━━ ⑤ MATERIAL ━━━ */}
      <div style={{ width: '100%', padding: 13, borderRadius: 13, background: '#fff', boxSizing: 'border-box', flexShrink: 0, boxShadow: '0 1px 3px rgba(0,0,0,.07)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ color: '#2D3748', fontFamily: font, fontSize: 12, fontWeight: 700 }}>Roof Material</span>
          {autoDetect && <LockIcon />}
        </div>

        {/* Material status */}
        <div style={{ marginBottom: 10 }}>
          <MaterialStatusChip />
          {/* If auto but no material detected, show note that manual selection is still possible */}
          {autoDetect && !nmHasMaterial && nearmapData && !isLoadingNearmapData && (
            <div style={{ fontFamily: font, fontSize: 9, color: '#64748B', marginTop: 4, lineHeight: 1.5 }}>
              Nearmap AI could not detect material for this roof. Toggle off auto-detect to set it manually.
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          {['Tile', 'Metal', 'Shingle'].map(t => {
            const sel = dispMaterial === t;
            // Allow selection even in auto mode when material was not detected
            const canSelect = !autoDetect || !nmHasMaterial;
            return (
              <div key={t}
                onClick={() => {
                  if (canSelect) {
                    setManMaterial(t);
                    setMaterial(t);
                  }
                }}
                style={{ display: 'flex', width: 82, height: 82, padding: '7px 7px 9px', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 6, borderRadius: 11, boxSizing: 'border-box', border: sel ? '2px solid #4E61F6' : '1px solid rgba(45,55,72,.09)', background: sel ? '#F0F4FF' : '#fff', cursor: canSelect ? 'pointer' : 'not-allowed', filter: (!canSelect) && !sel ? 'grayscale(.5)' : 'none', transition: 'all .2s', flexShrink: 0, opacity: (!canSelect) && !sel ? 0.6 : 1 }}>
                <div style={{ width: 60, height: 34, borderRadius: 8, border: '1px solid rgba(0,0,0,.07)', backgroundImage: `url(${matImages[t]})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundColor: '#f1f5f9', flexShrink: 0 }} />
                <span style={{ color: sel ? '#4E61F6' : '#2D3748', fontFamily: font, fontSize: 10, fontWeight: sel ? 600 : 400 }}>{t}</span>
              </div>
            );
          })}
        </div>

        {/* Current effective material display */}
        <div style={{ marginTop: 8, padding: '5px 10px', borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontFamily: font, fontSize: 10, color: '#94A3B8' }}>Active material:</span>
          <span style={{ fontFamily: font, fontSize: 11, fontWeight: 700, color: dispMaterial ? '#2D3748' : '#94A3B8' }}>
            {dispMaterial || 'Not set — using Tile as default'}
          </span>
        </div>
      </div>

      {/* ━━━ ⑥ PITCH & AZIMUTH ━━━ */}
      <div style={{ width: '100%', padding: 13, borderRadius: 13, background: '#fff', boxSizing: 'border-box', flexShrink: 0, boxShadow: '0 1px 3px rgba(0,0,0,.07)', display: 'flex', flexDirection: 'column', gap: 17 }}>
        {/* Roof face row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <div style={{ width: 27, height: 27, borderRadius: 11, border: '1px solid rgba(45,55,72,.06)', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 1px 3px rgba(0,0,0,.07)' }}><RoofIcon /></div>
            <div>
              <div style={{ color: '#2D3748', fontFamily: font, fontSize: 12, fontWeight: 700 }}>Roof Face 1</div>
              <div style={{ color: '#718096', fontFamily: font, fontSize: 9, textTransform: 'uppercase', letterSpacing: '.4px' }}>{orient(dispAzimuth)} FACING</div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ padding: '2px 8px', borderRadius: 5, border: nearmapData?.areaSource === 'nearmap' ? '1px solid rgba(255,107,53,.35)' : '1px solid rgba(45,55,72,.12)', background: nearmapData?.areaSource === 'nearmap' ? 'rgba(255,107,53,.07)' : '#fff' }}>
              <span style={{ color: nearmapData?.areaSource === 'nearmap' ? '#FF6B35' : '#2D3748', fontFamily: font, fontSize: 11, fontWeight: 700 }}>
                {displaySqm !== '—' ? `${displaySqm} m²` : '— m²'}
              </span>
            </div>
            {displaySqft !== '—' && <div style={{ color: '#718096', fontFamily: font, fontSize: 9, marginTop: 2 }}>{displaySqft} ft²</div>}
          </div>
        </div>

        {/* PITCH */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <svg width="10" height="10" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="4.5" stroke="#718096" strokeWidth=".75" /><path d="M6 3.5V6L7.5 7.5" stroke="#718096" strokeWidth=".75" strokeLinecap="round" /></svg>
              <span style={{ color: '#718096', fontFamily: font, fontSize: 11 }}>Pitch (Tilt)</span>
              {autoDetect && nmHasPitch && !isLoadingNearmapData && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 3, background: 'rgba(255,107,53,.10)', borderRadius: 4, padding: '1px 5px' }}>
                  <NMIcon /><span style={{ color: '#FF6B35', fontFamily: font, fontSize: 9, fontWeight: 600 }}>AI</span>
                </div>
              )}
              {autoDetect && isLoadingNearmapData && (
                <div style={{ padding: '1px 5px', borderRadius: 4, background: 'rgba(255,107,53,.10)', animation: 'pulse 1s infinite' }}>
                  <span style={{ color: '#FF6B35', fontFamily: font, fontSize: 9 }}>⟳</span>
                </div>
              )}
            </div>
            {autoDetect
              ? <ValueBox ok={nmHasPitch && !isLoadingNearmapData} load={isLoadingNearmapData}>{isLoadingNearmapData ? '…' : `${dispPitch}°`}</ValueBox>
              : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 3, border: '1px solid #4E61F6', borderRadius: 6, padding: '2px 7px', background: '#fff' }}>
                  <input type="number" min={0} max={89} value={manPitch}
                    onChange={e => { const v = Math.max(0, Math.min(89, Number(e.target.value))); setManPitch(v); setPitch(String(v)); }}
                    style={{ border: 'none', outline: 'none', width: 34, fontSize: 12, fontFamily: font, fontWeight: 600, color: '#2D3748', background: 'transparent' }} />
                  <span style={{ fontSize: 10, color: '#718096', fontFamily: font }}>°</span>
                </div>
              )}
          </div>
          <Slider min={0} max={50} value={dispPitch} disabled={autoDetect}
            onChange={e => { if (!autoDetect) { const v = Number(e.target.value); setManPitch(v); setPitch(String(v)); } }} />
          <div style={{ color: '#718096', fontFamily: font, fontSize: 9, marginTop: 4 }}>
            {isLoadingNearmapData
              ? 'Querying Nearmap AI for pitch…'
              : autoDetect && nmHasPitch
                ? `AI detected ${nearmapData?.pitch}° · toggle off to override`
                : autoDetect
                  ? 'Not detected — toggle off to set manually'
                  : 'Drag slider or type pitch · Optimal 20–30°'}
          </div>
        </div>

        {/* AZIMUTH */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <svg width="10" height="10" viewBox="0 0 12 12" fill="none"><path d="M6 1V2M6 10V11M1 6H2M10 6H11" stroke="#718096" strokeWidth=".75" strokeLinecap="round" /><circle cx="6" cy="6" r="3" stroke="#718096" strokeWidth=".75" /></svg>
              <span style={{ color: '#718096', fontFamily: font, fontSize: 11 }}>Azimuth</span>
              {autoDetect && nmHasAzimuth && !isLoadingNearmapData && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 3, background: 'rgba(255,107,53,.10)', borderRadius: 4, padding: '1px 5px' }}>
                  <NMIcon /><span style={{ color: '#FF6B35', fontFamily: font, fontSize: 9, fontWeight: 600 }}>AI</span>
                </div>
              )}
              {!nmHasAzimuth && nearmapData && !isLoadingNearmapData && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 3, background: 'rgba(34,197,94,.10)', borderRadius: 4, padding: '1px 5px' }}>
                  <span style={{ color: '#22C55E', fontFamily: font, fontSize: 9, fontWeight: 600 }}>Computed</span>
                </div>
              )}
              {autoDetect && isLoadingNearmapData && (
                <div style={{ padding: '1px 5px', borderRadius: 4, background: 'rgba(255,107,53,.10)', animation: 'pulse 1s infinite' }}>
                  <span style={{ color: '#FF6B35', fontFamily: font, fontSize: 9 }}>⟳</span>
                </div>
              )}
            </div>
            {autoDetect
              ? <ValueBox ok={(nmHasAzimuth || nearmapData) && !isLoadingNearmapData} load={isLoadingNearmapData}>
                  {isLoadingNearmapData ? '…' : `${dispAzimuth}° ${orient(dispAzimuth)}`}
                </ValueBox>
              : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 3, border: '1px solid #4E61F6', borderRadius: 6, padding: '2px 7px', background: '#fff' }}>
                  <input type="number" min={0} max={360} value={manAzimuth}
                    onChange={e => { const v = Math.max(0, Math.min(360, Number(e.target.value))); setManAzimuth(v); setAzimuth(String(v)); }}
                    style={{ border: 'none', outline: 'none', width: 38, fontSize: 12, fontFamily: font, fontWeight: 600, color: '#2D3748', background: 'transparent' }} />
                  <span style={{ fontSize: 10, color: '#718096', fontFamily: font }}>°</span>
                </div>
              )}
          </div>
          <Slider min={0} max={360} value={dispAzimuth} disabled={autoDetect}
            onChange={e => { if (!autoDetect) { const v = Number(e.target.value); setManAzimuth(v); setAzimuth(String(v)); } }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#718096', fontFamily: font, fontSize: 9, marginTop: 4 }}>
            <span>E 90°</span><span>S 180°</span><span>W 270°</span>
          </div>
          <div style={{ color: '#718096', fontFamily: font, fontSize: 9, marginTop: 3 }}>
            {isLoadingNearmapData
              ? 'Computing azimuth from geometry…'
              : autoDetect && nmHasAzimuth && !isLoadingNearmapData
                ? `AI: ${nearmapData?.azimuth}° (${orient(nearmapData?.azimuth)}) · toggle off to override`
                : autoDetect && nearmapData && !isLoadingNearmapData
                  ? `Computed from polygon geometry · toggle off to override`
                  : '0°=N 90°=E 180°=S 270°=W · Ideal = 180° (South)'}
          </div>
        </div>
      </div>

      {/* ━━━ ⑦ ROOF SUMMARY ━━━ */}
      <RoofSummary
        pitch={dispPitch} azimuth={dispAzimuth} material={dispMaterial || 'Tile'}
        obsCount={obstructions.length} nearmapData={nearmapData}
        loading={isLoadingNearmapData}
      />
    </>
  );

  /* ── Objects tab ─────────────────────────────────────────────────────── */
  const cnt = obstructions.length;
  const objectsContent = (
    <>
      {/* Auto-detected obstructions summary */}
      {autoObstructions && autoObstructions.length > 0 && (
        <AutoObstructionsBanner items={autoObstructions} />
      )}

      <div style={{ width: '100%', borderRadius: 12, border: '1px solid #E9D4FF', background: '#FAF5FF', display: 'flex', alignItems: 'center', gap: 9, padding: '10px 12px', boxSizing: 'border-box', flexShrink: 0 }}>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M14.7 8C14.7 4.3 11.7 1.3 8 1.3C4.3 1.3 1.3 4.3 1.3 8C1.3 11.7 4.3 14.7 8 14.7C11.7 14.7 14.7 11.7 14.7 8Z" stroke="#6E11B0" /><path d="M8 5.3V8" stroke="#6E11B0" strokeLinecap="round" /><path d="M7.99 10.7H8" stroke="#6E11B0" strokeLinecap="round" /></svg>
        <div>
          <div style={{ color: '#6E11B0', fontFamily: font, fontSize: 11, fontWeight: 700 }}>{cnt === 0 ? 'No manual obstructions' : `${cnt} manual obstruction${cnt !== 1 ? 's' : ''}`}</div>
          <div style={{ color: '#6E11B0', fontFamily: font, fontSize: 10 }}>{cnt === 0 ? 'Draw obstructions using the tools on the left.' : 'Click delete to remove.'}</div>
        </div>
      </div>
      {cnt > 0 && (
        <div style={{ display: 'flex', height: 62, padding: '0 12px', justifyContent: 'space-between', alignItems: 'center', width: '100%', borderRadius: 12, border: '1px solid rgba(45,55,72,.06)', background: '#F8FAFC', boxSizing: 'border-box', flexShrink: 0 }}>
          <span style={{ color: '#2D3748', fontFamily: font, fontSize: 13 }}>Show Obstructions</span>
          <Toggle active={showObs} onToggle={() => setShowObs(!showObs)} />
        </div>
      )}
      {showObs && obstructions.map(obs => (
        <div key={obs.id} style={{ display: 'flex', minHeight: 50, padding: 10, alignItems: 'center', width: '100%', borderRadius: 13, border: '1px solid rgba(45,55,72,.06)', boxShadow: '0 1px 3px rgba(0,0,0,.07)', gap: 9, boxSizing: 'border-box', background: '#fff', flexShrink: 0 }}>
          <div style={{ width: 28, height: 28, borderRadius: 14, background: '#FFE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><ObsIcon /></div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: '#2D3748', fontFamily: font, fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{obs.label || 'Obstruction'}</div>
            <div style={{ color: '#718096', fontFamily: font, fontSize: 9 }}>Drawn · Roof</div>
          </div>
          <div style={{ cursor: 'pointer', flexShrink: 0 }} onClick={() => onDeleteObstruction?.(obs.id)}><DelIcon /></div>
        </div>
      ))}
      <RoofSummary
        pitch={dispPitch} azimuth={dispAzimuth} material={dispMaterial || 'Tile'}
        obsCount={cnt} nearmapData={nearmapData} loading={isLoadingNearmapData}
      />
    </>
  );

  /* ── RENDER ──────────────────────────────────────────────────────────── */
  return (
    <>
      <style>{PANEL_CSS}</style>
      <div className="rp-scroll" style={{ position: 'absolute', top: 10, right: 10, zIndex: 2000, width: 318, height: 'calc(100vh - 210px)', padding: 11, borderRadius: 12, background: '#fff', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 8, overflowY: 'auto', scrollbarWidth: 'thin', scrollbarColor: 'rgba(148,163,184,.25) transparent', boxShadow: '0 4px 24px rgba(0,0,0,.12)' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
          <span style={{ color: '#2D3748', fontFamily: font, fontSize: 16, fontWeight: 700 }}>Roof Editor</span>
          <div style={{ display: 'flex', padding: 3, borderRadius: 16, background: '#D2D5DB', gap: 2 }}>
            {['Geometry', 'Objects'].map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)} style={{ border: 'none', padding: '4px 11px', borderRadius: 12, fontSize: 11, fontFamily: font, fontWeight: activeTab === tab ? 600 : 400, color: '#2D3748', background: activeTab === tab ? '#fff' : 'transparent', cursor: 'pointer', boxShadow: activeTab === tab ? '0 1px 3px rgba(0,0,0,.1)' : 'none', transition: 'all .15s' }}>{tab}</button>
            ))}
          </div>
        </div>
        {activeTab === 'Geometry' ? geometryContent : objectsContent}
      </div>
    </>
  );
}