import React, { useState, useMemo } from 'react';

const font = 'Urbanist, sans-serif';

// ─── Shared Toggle SVG ────────────────────────────────────────────────────────
const ToggleSwitch = ({ active, onToggle }) => (
  <div onClick={onToggle} style={{ cursor: 'pointer', lineHeight: 0, flexShrink: 0 }}>
    {active ? (
      <svg xmlns="http://www.w3.org/2000/svg" width="44" height="24" viewBox="0 0 44 24" fill="none">
        <path d="M0 12C0 5.37258 5.37258 0 12 0H32C38.6274 0 44 5.37258 44 12C44 18.6274 38.6274 24 32 24H12C5.37258 24 0 18.6274 0 12Z" fill="#4E61F6"/>
        <circle cx="32" cy="12" r="10" fill="white"/>
      </svg>
    ) : (
      <svg xmlns="http://www.w3.org/2000/svg" width="44" height="24" viewBox="0 0 44 24" fill="none">
        <path d="M0 12C0 5.37258 5.37258 0 12 0H32C38.6274 0 44 5.37258 44 12C44 18.6274 38.6274 24 32 24H12C5.37258 24 0 18.6274 0 12Z" fill="#CBD5E0"/>
        <circle cx="12" cy="12" r="10" fill="white"/>
      </svg>
    )}
  </div>
);

// ─── Custom Styled Slider ─────────────────────────────────────────────────────
const StyledSlider = ({ min, max, value, onChange }) => {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div style={{ position: 'relative', width: '100%', height: '16px', display: 'flex', alignItems: 'center' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, height: '16px', borderRadius: '33554400px', background: '#F7FAFC', overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: '#4E61F6', borderRadius: '33554400px' }} />
      </div>
      <input type="range" min={min} max={max} value={value} onChange={onChange}
        style={{ position: 'absolute', left: 0, right: 0, width: '100%', height: '16px', opacity: 0, cursor: 'pointer', margin: 0, zIndex: 2 }} />
      <div style={{
        position: 'absolute', left: `calc(${pct}% - 10px)`,
        width: '20px', height: '20px', borderRadius: '50%',
        background: '#FFF', border: '2px solid #4E61F6',
        boxShadow: '0 1px 4px rgba(78,97,246,0.3)',
        pointerEvents: 'none', zIndex: 1,
        top: '50%', transform: 'translateY(-50%)', boxSizing: 'border-box',
      }} />
    </div>
  );
};

// ─── Icons ────────────────────────────────────────────────────────────────────
const RoofFaceIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M0.666687 14L2.76193 2H13.2381L15.3334 14H0.666687Z" stroke="#131927" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M1.33331 11H14.6666" stroke="#131927" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M2 8H14" stroke="#131927" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M2.66669 5H13.3334" stroke="#131927" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M8 2V14" stroke="#131927" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M5.33331 2.33337L4.33331 13.6667" stroke="#131927" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M10.6667 2.33337L11.6667 13.6667" stroke="#131927" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const PitchIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none">
    <g clipPath="url(#cp)">
      <path d="M10.6587 3.5707L10.4119 3.1424C10.2253 2.81848 10.132 2.65653 9.9732 2.59194C9.8144 2.52736 9.6348 2.57832 9.27565 2.68024L8.66555 2.85209C8.43625 2.90497 8.19565 2.87497 7.9863 2.7674L7.81785 2.67021C7.6383 2.55522 7.5002 2.38567 7.42375 2.18637L7.2568 1.68768C7.147 1.35767 7.0921 1.19267 6.9614 1.09829C6.83075 1.00391 6.65715 1.00391 6.30995 1.00391H5.75255C5.4054 1.00391 5.2318 1.00391 5.1011 1.09829C4.97042 1.19267 4.91553 1.35767 4.80574 1.68768L4.63876 2.18637C4.56232 2.38567 4.42422 2.55522 4.24468 2.67021L4.07624 2.7674C3.86687 2.87497 3.62629 2.90497 3.39699 2.85209L2.78687 2.68024C2.4277 2.57832 2.24812 2.52736 2.08933 2.59194C1.93054 2.65653 1.83722 2.81848 1.65057 3.1424L1.40378 3.5707C1.22883 3.87432 1.14135 4.02614 1.15833 4.18775C1.1753 4.34936 1.29241 4.47959 1.52663 4.74006L2.04215 5.3164C2.16815 5.4759 2.2576 5.7539 2.2576 6.00385C2.2576 6.2539 2.16818 6.5318 2.04216 6.69135L1.52663 7.2677C1.29241 7.5282 1.17531 7.6584 1.15833 7.82005C1.14135 7.98165 1.22883 8.13345 1.40378 8.43705L1.65057 8.86535C1.83721 9.18925 1.93054 9.35125 2.08933 9.4158C2.24812 9.4804 2.42771 9.42945 2.78688 9.3275L3.39697 9.15565C3.62631 9.10275 3.86693 9.1328 4.07633 9.2404L4.24475 9.3376C4.42425 9.4526 4.56232 9.6221 4.63875 9.8214L4.80574 10.3202C4.91553 10.6502 4.97042 10.8152 5.1011 10.9096C5.2318 11.0039 5.4054 11.0039 5.75255 11.0039H6.30995C6.65715 11.0039 6.83075 11.0039 6.9614 10.9096C7.0921 10.8152 7.147 10.6502 7.2568 10.3202L7.4238 9.8214C7.5002 9.6221 7.63825 9.4526 7.8178 9.3376L7.9862 9.2404C8.1956 9.1328 8.4362 9.10275 8.66555 9.15565L9.27565 9.3275C9.6348 9.42945 9.8144 9.4804 9.9732 9.4158C10.132 9.35125 10.2253 9.18925 10.4119 8.86535L10.6587 8.43705C10.8337 8.13345 10.9211 7.98165 10.9042 7.82005C10.8872 7.6584 10.7701 7.5282 10.5359 7.2677L10.0203 6.69135C9.89435 6.5318 9.8049 6.2539 9.8049 6.00385C9.8049 5.7539 9.8944 5.4759 10.0203 5.3164L10.5359 4.74006C10.7701 4.47959 10.8872 4.34936 10.9042 4.18775C10.9211 4.02614 10.8337 3.87432 10.6587 3.5707Z" stroke="#718096" strokeWidth="0.75"/>
      <path d="M7.75975 6C7.75975 6.9665 6.97625 7.75 6.00975 7.75C5.04325 7.75 4.25977 6.9665 4.25977 6C4.25977 5.0335 5.04325 4.25 6.00975 4.25C6.97625 4.25 7.75975 5.0335 7.75975 6Z" stroke="#718096" strokeWidth="0.75"/>
    </g>
    <defs><clipPath id="cp"><rect width="12" height="12" fill="white"/></clipPath></defs>
  </svg>
);

const AzimuthIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none">
    <g clipPath="url(#ca)">
      <path d="M5 5L2.5 11M7 5L9.5 11" stroke="#718096" strokeWidth="0.75" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M6 2V1" stroke="#718096" strokeWidth="0.75" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M6 5C6.82843 5 7.5 4.32843 7.5 3.5C7.5 2.67157 6.82843 2 6 2C5.17157 2 4.5 2.67157 4.5 3.5C4.5 4.32843 5.17157 5 6 5Z" stroke="#718096" strokeWidth="0.75"/>
      <path d="M1.5 6.5C2.49537 8.0121 4.13984 9 6 9C7.86015 9 9.50465 8.0121 10.5 6.5" stroke="#718096" strokeWidth="0.75" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M6 8.5V9.5" stroke="#718096" strokeWidth="0.75" strokeLinecap="round" strokeLinejoin="round"/>
    </g>
    <defs><clipPath id="ca"><rect width="12" height="12" fill="white"/></clipPath></defs>
  </svg>
);

const InfoIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M14.6673 7.99967C14.6673 4.31777 11.6825 1.33301 8.00065 1.33301C4.31875 1.33301 1.33398 4.31777 1.33398 7.99967C1.33398 11.6815 4.31875 14.6663 8.00065 14.6663C11.6825 14.6663 14.6673 11.6815 14.6673 7.99967Z" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M8.16081 11.333V7.99967C8.16081 7.68541 8.16081 7.52827 8.06314 7.43061C7.96554 7.33301 7.80841 7.33301 7.49414 7.33301" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M7.99414 5.33301H8.00014" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const ObstructionInfoIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M14.6654 7.99967C14.6654 4.31777 11.6806 1.33301 7.9987 1.33301C4.3168 1.33301 1.33203 4.31777 1.33203 7.99967C1.33203 11.6815 4.3168 14.6663 7.9987 14.6663C11.6806 14.6663 14.6654 11.6815 14.6654 7.99967Z" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M8.16276 11.333V7.99967C8.16276 7.68541 8.16276 7.52827 8.06509 7.43061C7.96749 7.33301 7.81036 7.33301 7.49609 7.33301" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M7.99414 5.33301H8.00014" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const ObstructionMarkerIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M7.9987 14.6663C11.6806 14.6663 14.6654 11.6816 14.6654 7.99967C14.6654 4.31778 11.6806 1.33301 7.9987 1.33301C4.3168 1.33301 1.33203 4.31778 1.33203 7.99967C1.33203 11.6816 4.3168 14.6663 7.9987 14.6663Z" stroke="#E7000B" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M7.99414 10H8.00014" stroke="#E7000B" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M8 7.99967V5.33301" stroke="#E7000B" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const DeleteIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M13 3.66699L12.5869 10.3504C12.4813 12.0579 12.4285 12.9117 12.0005 13.5256C11.7889 13.8291 11.5165 14.0852 11.2005 14.2777C10.5614 14.667 9.706 14.667 7.99513 14.667C6.28208 14.667 5.42553 14.667 4.78603 14.2769C4.46987 14.0841 4.19733 13.8275 3.98579 13.5235C3.55792 12.9087 3.5063 12.0537 3.40307 10.3438L3 3.66699" stroke="#FB2C36" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M2 3.66634H14M10.7038 3.66634L10.2487 2.72749C9.9464 2.10385 9.7952 1.79202 9.53447 1.59755C9.47667 1.55441 9.4154 1.51603 9.35133 1.48281C9.0626 1.33301 8.71607 1.33301 8.023 1.33301C7.31253 1.33301 6.95733 1.33301 6.66379 1.48909C6.59873 1.52368 6.53665 1.56361 6.47819 1.60845C6.21443 1.81081 6.06709 2.13404 5.77241 2.78051L5.36861 3.66634" stroke="#FB2C36" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M6.33398 11V7" stroke="#FB2C36" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M9.66602 11V7" stroke="#FB2C36" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const SolarIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none">
    <circle cx="7" cy="7" r="3" stroke="#F59E0B" strokeWidth="1.2"/>
    <path d="M7 1V2.5M7 11.5V13M1 7H2.5M11.5 7H13M2.93 2.93L3.99 3.99M10.01 10.01L11.07 11.07M11.07 2.93L10.01 3.99M3.99 10.01L2.93 11.07" stroke="#F59E0B" strokeWidth="1.2" strokeLinecap="round"/>
  </svg>
);

const NearmapBadgeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 10 10" fill="none">
    <rect width="10" height="10" rx="2" fill="#FF6B35"/>
    <path opacity="0.9" d="M2.5 7.5L5 2.5L7.5 7.5H2.5Z" fill="white"/>
  </svg>
);

// ─── Value Badge ──────────────────────────────────────────────────────────────
const ValueBadge = ({ children }) => (
  <div style={{
    display: 'flex', padding: '1px 8px', justifyContent: 'center', alignItems: 'center',
    borderRadius: '4px', border: '1px solid rgba(45,55,72,0.06)', background: '#FFF', flexShrink: 0,
  }}>
    <span style={{ color: '#2D3748', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', fontWeight: 400, lineHeight: '16px' }}>
      {children}
    </span>
  </div>
);

// ─── Skeleton shimmer ─────────────────────────────────────────────────────────
const shimmerStyle = `
  @keyframes shimmer {
    0%   { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }
  @keyframes pulse { 0%,100% { opacity:1 } 50% { opacity:0.4 } }
`;
const SkeletonBar = ({ w = '60%' }) => (
  <div style={{
    height: '14px', borderRadius: '6px', width: w,
    background: 'linear-gradient(90deg,rgba(255,255,255,0.06) 0%,rgba(255,255,255,0.18) 50%,rgba(255,255,255,0.06) 100%)',
    backgroundSize: '200% 100%',
    animation: 'shimmer 1.4s ease-in-out infinite',
  }} />
);

// ─── Helpers ──────────────────────────────────────────────────────────────────
const getSolarColor = (pct) => pct >= 90 ? '#22C55E' : pct >= 70 ? '#F59E0B' : '#EF4444';

const calcSolarAccess = (pitch, azimuth, material, obstructionCount) => {
  const p = Number(pitch), az = Number(azimuth);
  const azimuthFactor = 1 - (Math.abs(az - 180) / 180) * 0.25;
  let pitchFactor = p < 5 ? 0.80 : p < 10 ? 0.85 : p < 20 ? 0.93 : p <= 30 ? 1.00 : p <= 40 ? 0.95 : 0.87;
  const materialFactor = material === 'Metal' ? 0.98 : material === 'Shingle' ? 0.99 : 1.00;
  return Math.round(Math.max(0, Math.min(100, (azimuthFactor * pitchFactor * materialFactor * 100) - obstructionCount * 3.5)));
};

const getOrientationLabel = (az) => {
  const a = Number(az);
  if (a <= 22.5 || a > 337.5) return 'N';
  if (a <= 67.5)  return 'NE';
  if (a <= 112.5) return 'E';
  if (a <= 157.5) return 'SE';
  if (a <= 202.5) return 'S';
  if (a <= 247.5) return 'SW';
  if (a <= 292.5) return 'W';
  return 'NW';
};

const SQ_M_TO_FT = 10.7639;

// ─── Dual-unit area display (used in RoofFace card) ──────────────────────────
const AreaDisplay = ({ sqm, sqft }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '1px' }}>
    <span style={{ color: '#FFF', fontFamily: 'Urbanist, sans-serif', fontSize: '14px', fontWeight: 700, lineHeight: '18px' }}>
      {sqm} m²
    </span>
    <span style={{ color: '#90A1B9', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', fontWeight: 400, lineHeight: '14px' }}>
      {sqft} ft²
    </span>
  </div>
);

// ─── Roof Summary ─────────────────────────────────────────────────────────────
const RoofSummary = ({ pitch, azimuth, material, obstructionCount, nearmapData, isLoadingNearmapData }) => {
  const effectivePitch    = nearmapData?.pitch    ?? pitch;
  const effectiveAzimuth  = nearmapData?.azimuth  ?? azimuth;
  const effectiveMaterial = nearmapData?.material || material;

  const solarAccess  = useMemo(() => calcSolarAccess(effectivePitch, effectiveAzimuth, effectiveMaterial, obstructionCount),
    [effectivePitch, effectiveAzimuth, effectiveMaterial, obstructionCount]);
  const solarColor   = getSolarColor(solarAccess);
  const orientLabel  = getOrientationLabel(effectiveAzimuth);

  const sqm  = nearmapData?.areaSqm  || '—';
  const rawSqft = nearmapData?.areaSqft;
  // Compute sq ft: prefer Nearmap value, else derive from sqm
  const sqft = rawSqft
    ? rawSqft
    : sqm !== '—'
    ? (parseFloat(sqm) * SQ_M_TO_FT).toFixed(2)
    : '—';
  const fromNearmap = nearmapData?.areaSource === 'nearmap';

  const rowStyle   = { display: 'flex', justifyContent: 'space-between', alignItems: 'center' };
  const labelSt    = { color: '#90A1B9', fontFamily: 'Urbanist, sans-serif', fontSize: '14px', fontWeight: 400, lineHeight: '20px' };
  const valStyle   = { color: '#FFF', fontFamily: 'Urbanist, sans-serif', fontSize: '14px', fontWeight: 700, lineHeight: '20px' };

  return (
    <div style={{
      width: '100%', padding: '16px', display: 'flex', flexDirection: 'column', flexShrink: 0,
      borderRadius: '20px', border: '1px solid rgba(45,55,72,0.06)', background: '#0F172B',
      boxShadow: '0 1px 3px 0 rgba(0,0,0,0.10)', boxSizing: 'border-box',
    }}>
      <style>{shimmerStyle}</style>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ color: '#CAD5E2', fontFamily: 'Urbanist, sans-serif', fontSize: '14px', fontWeight: 700 }}>Roof Summary</span>
        {isLoadingNearmapData && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(255,107,53,0.15)', borderRadius: '6px', padding: '2px 8px' }}>
            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#FF6B35', animation: 'pulse 1s ease-in-out infinite' }} />
            <span style={{ color: '#FF6B35', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', fontWeight: 600 }}>Fetching AI…</span>
          </div>
        )}
        {!isLoadingNearmapData && nearmapData && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: fromNearmap ? 'rgba(255,107,53,0.15)' : 'rgba(34,197,94,0.12)', borderRadius: '6px', padding: '2px 8px' }}>
            {fromNearmap ? <NearmapBadgeIcon /> : <span style={{ fontSize: '9px' }}>📐</span>}
            <span style={{ color: fromNearmap ? '#FF6B35' : '#22C55E', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', fontWeight: 600 }}>
              {fromNearmap ? 'Nearmap AI' : 'Measured'}
            </span>
          </div>
        )}
      </div>

      <div style={{ height: '16px' }} />

      {/* Rows */}
      {isLoadingNearmapData ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {[...Array(5)].map((_, i) => (
            <div key={i} style={rowStyle}>
              <div style={{ height: '12px', borderRadius: '4px', background: 'rgba(255,255,255,0.1)', width: '35%' }} />
              <SkeletonBar w={`${40 + i * 5}%`} />
            </div>
          ))}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {/* Total Area — dual unit */}
          <div style={rowStyle}>
            <span style={labelSt}>Total Area:</span>
            {sqm !== '—' ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '1px' }}>
                <span style={valStyle}>{sqm} m²</span>
                <span style={{ color: '#90A1B9', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', fontWeight: 400, lineHeight: '14px' }}>
                  {sqft} ft²
                </span>
              </div>
            ) : (
              <span style={valStyle}>—</span>
            )}
          </div>
          <div style={rowStyle}>
            <span style={labelSt}>Orientation:</span>
            <span style={valStyle}>{orientLabel} ({effectiveAzimuth}°)</span>
          </div>
          <div style={rowStyle}>
            <span style={labelSt}>Tilt Angle:</span>
            <span style={valStyle}>{effectivePitch}°</span>
          </div>
          <div style={rowStyle}>
            <span style={labelSt}>Material:</span>
            <span style={valStyle}>{effectiveMaterial}</span>
          </div>
          <div style={rowStyle}>
            <span style={labelSt}>Obstructions:</span>
            <span style={valStyle}>{obstructionCount}</span>
          </div>
        </div>
      )}

      {/* Confidence */}
      {!isLoadingNearmapData && nearmapData?.confidence !== null && nearmapData?.confidence !== undefined && (
        <div style={{ marginTop: '10px', padding: '6px 10px', borderRadius: '8px', background: 'rgba(255,107,53,0.10)', border: '1px solid rgba(255,107,53,0.20)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: '#FF6B35', fontFamily: 'Urbanist, sans-serif', fontSize: '10px' }}>AI Confidence</span>
          <span style={{ color: '#FF6B35', fontFamily: 'Urbanist, sans-serif', fontSize: '11px', fontWeight: 700 }}>{nearmapData.confidence}%</span>
        </div>
      )}

      <div style={{ marginTop: '16px', marginBottom: '14px', height: '1px', background: 'rgba(255,255,255,0.12)' }} />

      {/* Solar Access */}
      <div style={rowStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <SolarIcon />
          <span style={labelSt}>Solar Access:</span>
        </div>
        {isLoadingNearmapData ? <SkeletonBar w="30%" /> : <span style={{ ...valStyle, color: solarColor }}>{solarAccess}%</span>}
      </div>
      <div style={{ marginTop: '10px', width: '100%', height: '6px', borderRadius: '99px', background: 'rgba(255,255,255,0.10)', overflow: 'hidden' }}>
        {!isLoadingNearmapData && (
          <div style={{ width: `${solarAccess}%`, height: '100%', borderRadius: '99px', background: solarColor, transition: 'width 0.4s ease' }} />
        )}
      </div>
      <div style={{ marginTop: '8px', color: 'rgba(144,161,185,0.7)', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', lineHeight: '14px' }}>
        {isLoadingNearmapData ? 'Analysing roof…' :
          solarAccess >= 90 ? 'Excellent solar potential for this roof.' :
          solarAccess >= 70 ? 'Good solar potential. Minor losses detected.' :
          'Reduced solar access. Check orientation or obstructions.'}
      </div>
    </div>
  );
};

// ═════════════════════════════════════════════════════════════════════════════
const RightPanel = ({
  material, setMaterial,
  pitch, setPitch,
  azimuth, setAzimuth,
  obstructions = [], onDeleteObstruction,
  roofArea,
  nearmapData,
  isLoadingNearmapData,
}) => {
  const [activeTab, setActiveTab] = useState('Geometry');
  const [showObstructions, setShowObstructions] = useState(true);

  const materialImages = { Tile: '/tile.png', Metal: '/metal.png', Shingle: '/shingle.png' };

  React.useEffect(() => {
    if (!nearmapData) return;
    if (nearmapData.pitch    != null) setPitch(String(nearmapData.pitch));
    if (nearmapData.azimuth  != null) setAzimuth(String(nearmapData.azimuth));
    if (nearmapData.material)         setMaterial(nearmapData.material);
  }, [nearmapData]);

  const displaySqm  = nearmapData?.areaSqm  || roofArea  || '—';
  const displaySqft = nearmapData?.areaSqft
    ? nearmapData.areaSqft
    : roofArea && roofArea !== '0.00'
    ? (parseFloat(roofArea) * SQ_M_TO_FT).toFixed(2)
    : '—';

  // ── Geometry Tab ────────────────────────────────────────────────────────
  const GeometryContent = () => (
    <>
      {/* Status banner */}
      <div style={{
        flexShrink: 0, width: '100%', borderRadius: '16px', padding: '12px 14px', boxSizing: 'border-box',
        display: 'flex', alignItems: 'center', gap: '10px',
        border: isLoadingNearmapData ? '1px solid #FFEDD4' : nearmapData ? '1px solid #FFD7BE' : '1px solid #BEDBFF',
        background: isLoadingNearmapData ? '#FFF7ED' : nearmapData ? '#FFF7F0' : '#EFF6FF',
      }}>
        {nearmapData && !isLoadingNearmapData ? <NearmapBadgeIcon /> : <InfoIcon />}
        <div>
          {isLoadingNearmapData
            ? <>
                <div style={{ color: '#C2410C', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', fontWeight: 700 }}>Fetching Nearmap AI data…</div>
                <div style={{ color: '#C2410C', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', fontWeight: 400 }}>Retrieving pitch, azimuth &amp; material</div>
              </>
            : nearmapData
            ? <>
                <div style={{ color: '#C2410C', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', fontWeight: 700 }}>
                  {nearmapData.areaSource === 'nearmap' ? 'Nearmap AI synced' : 'Measured from drawing'}
                </div>
                <div style={{ color: '#C2410C', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', fontWeight: 400 }}>
                  {displaySqm} m² &nbsp;·&nbsp; {displaySqft} ft²
                </div>
              </>
            : <>
                <div style={{ color: '#193CB8', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', fontWeight: 700 }}>Draw a shape on the roof</div>
                <div style={{ color: '#193CB8', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', fontWeight: 400 }}>to measure area &amp; fetch AI data</div>
              </>
          }
        </div>
      </div>

      {/* Roof Material */}
      <div style={{ width: '100%', padding: '16px 0 16px 16px', display: 'flex', flexDirection: 'column', gap: '14px', flexShrink: 0, borderRadius: '20px', background: '#FFF', boxShadow: '0 1px 3px 0 rgba(0,0,0,0.10)', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ color: '#2D3748', fontFamily: 'Urbanist, sans-serif', fontSize: '14px', fontWeight: 700 }}>Roof Material</span>
          {nearmapData?.material && !isLoadingNearmapData && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '3px', background: 'rgba(255,107,53,0.10)', borderRadius: '4px', padding: '1px 6px' }}>
              <NearmapBadgeIcon />
              <span style={{ color: '#FF6B35', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', fontWeight: 600 }}>AI detected</span>
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {['Tile', 'Metal', 'Shingle'].map((type) => (
            <div key={type} onClick={() => setMaterial(type)} style={{
              display: 'flex', width: '84.656px', height: '90px', padding: '9px 9px 12px 9px',
              flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: '8px', flexShrink: 0,
              borderRadius: '12px',
              border: material === type ? '2px solid #4E61F6' : '1px solid rgba(45,55,72,0.10)',
              background: material === type ? '#F0F4FF' : '#FFF',
              cursor: 'pointer', boxSizing: 'border-box',
            }}>
              <div style={{ width: '66.656px', height: '40px', borderRadius: '10px', border: '1px solid rgba(0,0,0,0.10)', backgroundImage: `url(${materialImages[type]})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundColor: '#f1f5f9', boxShadow: '0 1px 3px 0 rgba(0,0,0,0.10)', flexShrink: 0 }} />
              <span style={{ color: material === type ? '#4E61F6' : '#2D3748', textAlign: 'center', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', fontWeight: material === type ? 600 : 400, lineHeight: '15px' }}>{type}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Roof Face card */}
      <div style={{ width: '100%', padding: '16px', display: 'flex', flexDirection: 'column', gap: '20px', flexShrink: 0, borderRadius: '20px', background: '#FFF', boxShadow: '0 1px 3px 0 rgba(0,0,0,0.10)', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ display: 'flex', width: '30px', height: '30px', justifyContent: 'center', alignItems: 'center', flexShrink: 0, borderRadius: '14px', border: '1px solid rgba(45,55,72,0.06)', background: '#FFF', boxShadow: '0 1px 3px 0 rgba(0,0,0,0.10)' }}>
              <RoofFaceIcon />
            </div>
            <div>
              <div style={{ color: '#2D3748', fontFamily: 'Urbanist, sans-serif', fontSize: '14px', fontWeight: 700, lineHeight: '20px' }}>Roof Face 1</div>
              <div style={{ color: '#718096', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', fontWeight: 400, lineHeight: '15px', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                {getOrientationLabel(azimuth)} FACING
              </div>
            </div>
          </div>
          {/* Dual-unit area badge */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '1px' }}>
            <ValueBadge>{displaySqm !== '—' ? `${displaySqm} m²` : '— m²'}</ValueBadge>
            {displaySqft !== '—' && (
              <span style={{ color: '#718096', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', paddingRight: '2px' }}>{displaySqft} ft²</span>
            )}
          </div>
        </div>

        {/* Pitch */}
        <div style={{ width: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <PitchIcon />
              <span style={{ color: '#718096', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', fontWeight: 400, lineHeight: '16px' }}>Pitch (Tilt)</span>
              {nearmapData?.pitch != null && !isLoadingNearmapData && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '3px', background: 'rgba(255,107,53,0.10)', borderRadius: '4px', padding: '1px 5px' }}>
                  <NearmapBadgeIcon />
                  <span style={{ color: '#FF6B35', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', fontWeight: 600 }}>AI</span>
                </div>
              )}
            </div>
            <ValueBadge>{pitch}°</ValueBadge>
          </div>
          <StyledSlider min={0} max={50} value={Number(pitch)} onChange={e => setPitch(e.target.value)} />
          <div style={{ color: '#718096', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', marginTop: '6px' }}>
            {nearmapData?.pitch != null && !isLoadingNearmapData
              ? `Nearmap AI detected ${nearmapData.pitch}°. Override manually if needed.`
              : 'Optimal 20–30° for most locations.'}
          </div>
        </div>

        {/* Azimuth */}
        <div style={{ width: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <AzimuthIcon />
              <span style={{ color: '#718096', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', fontWeight: 400, lineHeight: '16px' }}>Azimuth</span>
              {nearmapData?.azimuth != null && !isLoadingNearmapData && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '3px', background: 'rgba(255,107,53,0.10)', borderRadius: '4px', padding: '1px 5px' }}>
                  <NearmapBadgeIcon />
                  <span style={{ color: '#FF6B35', fontFamily: 'Urbanist, sans-serif', fontSize: '9px', fontWeight: 600 }}>AI</span>
                </div>
              )}
            </div>
            <ValueBadge>{azimuth}° {getOrientationLabel(azimuth)}</ValueBadge>
          </div>
          <StyledSlider min={0} max={360} value={Number(azimuth)} onChange={e => setAzimuth(e.target.value)} />
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#718096', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', marginTop: '6px' }}>
            <span>E (90°)</span><span>S (180°)</span><span>W (270°)</span>
          </div>
        </div>
      </div>

      <RoofSummary
        pitch={pitch} azimuth={azimuth} material={material}
        obstructionCount={obstructions.length}
        nearmapData={nearmapData}
        isLoadingNearmapData={isLoadingNearmapData}
      />
    </>
  );

  // ── Objects Tab ─────────────────────────────────────────────────────────
  const ObjectsContent = () => {
    const count = obstructions.length;
    return (
      <>
        <div style={{ minHeight: '78px', flexShrink: 0, width: '100%', borderRadius: '16px', border: '1px solid #E9D4FF', background: '#FAF5FF', display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 14px', boxSizing: 'border-box' }}>
          <ObstructionInfoIcon />
          <div>
            <div style={{ color: '#6E11B0', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', fontWeight: 700 }}>
              {count === 0 ? 'No obstructions' : `${count} obstruction${count !== 1 ? 's' : ''}`}
            </div>
            <div style={{ color: '#6E11B0', fontFamily: 'Urbanist, sans-serif', fontSize: '12px', fontWeight: 400 }}>
              {count === 0 ? 'Draw obstructions using the tools on the left.' : 'drawn on the roof. Click delete to remove.'}
            </div>
          </div>
        </div>

        {count > 0 && (
          <div style={{ display: 'flex', height: '78px', padding: '0 12px', justifyContent: 'space-between', alignItems: 'center', width: '100%', borderRadius: '16px', border: '1px solid rgba(45,55,72,0.06)', background: '#F8FAFC', boxSizing: 'border-box', flexShrink: 0 }}>
            <span style={{ color: '#2D3748', fontFamily: 'Urbanist, sans-serif', fontSize: '14px', fontWeight: 400 }}>Show Obstructions</span>
            <ToggleSwitch active={showObstructions} onToggle={() => setShowObstructions(!showObstructions)} />
          </div>
        )}

        {showObstructions && obstructions.map((obs) => (
          <div key={obs.id} style={{ display: 'flex', minHeight: '61px', padding: '12px', flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', width: '100%', borderRadius: '20px', border: '1px solid rgba(45,55,72,0.06)', boxShadow: '0 1px 3px 0 rgba(0,0,0,0.10)', gap: '10px', boxSizing: 'border-box', background: '#FFF', flexShrink: 0 }}>
            <div style={{ display: 'flex', width: '32px', height: '32px', justifyContent: 'center', alignItems: 'center', flexShrink: 0, borderRadius: '16px', background: '#FFE2E2' }}>
              <ObstructionMarkerIcon />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: '#2D3748', fontFamily: 'Urbanist, sans-serif', fontSize: '14px', fontWeight: 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{obs.label || 'Obstruction'}</div>
              <div style={{ color: '#718096', fontFamily: 'Urbanist, sans-serif', fontSize: '10px', fontWeight: 400 }}>Drawn · Roof</div>
            </div>
            <div style={{ cursor: 'pointer', flexShrink: 0, paddingRight: '4px' }} onClick={() => onDeleteObstruction?.(obs.id)}>
              <DeleteIcon />
            </div>
          </div>
        ))}

        <RoofSummary
          pitch={pitch} azimuth={azimuth} material={material}
          obstructionCount={count}
          nearmapData={nearmapData}
          isLoadingNearmapData={isLoadingNearmapData}
        />
      </>
    );
  };

  return (
    <>
      <style>{`
        .rp-scroll::-webkit-scrollbar { width: 2px; }
        .rp-scroll::-webkit-scrollbar-track { background: transparent; }
        .rp-scroll::-webkit-scrollbar-thumb { background: rgba(148,163,184,0.25); border-radius: 99px; }
      `}</style>
      <div className="rp-scroll" style={{
        position: 'absolute', top: '10px', right: '10px', zIndex: 2000,
        display: 'inline-flex', width: '324px', maxHeight: 'calc(100vh - 200px)',
        padding: '14px 10px', flexDirection: 'column', alignItems: 'flex-start', gap: '8px',
        borderRadius: '12px', background: '#FFF', boxSizing: 'border-box',
        overflowY: 'auto', scrollbarWidth: 'thin', scrollbarColor: 'rgba(148,163,184,0.25) transparent',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
          <span style={{ color: '#2D3748', fontFamily: 'Urbanist, sans-serif', fontSize: '18px', fontWeight: 700 }}>Roof Editor</span>
          <div style={{ display: 'flex', padding: '4px', borderRadius: '20px', background: '#D2D5DB', gap: '2px' }}>
            {['Geometry', 'Objects'].map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab)} style={{
                border: 'none', padding: '4px 12px', borderRadius: '14px',
                fontSize: '12px', fontFamily: 'Urbanist, sans-serif',
                fontWeight: activeTab === tab ? 600 : 400,
                color: '#2D3748', backgroundColor: activeTab === tab ? '#FFF' : 'transparent',
                cursor: 'pointer', boxShadow: activeTab === tab ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                transition: 'all 0.15s',
              }}>{tab}</button>
            ))}
          </div>
        </div>
        {activeTab === 'Geometry' ? <GeometryContent /> : <ObjectsContent />}
      </div>
    </>
  );
};

export default RightPanel;