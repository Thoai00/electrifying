import React, { useState, useEffect } from 'react';
import Dropdown from './Dropdown';
import { CATEGORY_DATA } from '../../../data/productCatalog';
import { computeMonthlyHrs } from '../../../utils/sunMath';

const PANEL_CATALOG = CATEGORY_DATA.solar.products;

// Dynamic Icon Component
const SolarIcon = ({ isActive }) => {
  const color = isActive ? '#4D55FF' : '#90A1B9';
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M13.5753 2.08301H6.68144C5.72818 2.08301 5.25156 2.08301 4.89691 2.32752C4.54226 2.57203 4.40209 2.99728 4.12175 3.84779L2.19899 9.68109C1.71106 11.1614 1.46709 11.9016 1.86853 12.409C2.26996 12.9163 3.09953 12.9163 4.75869 12.9163H11.6526C12.6058 12.9163 13.0824 12.9163 13.4371 12.6718C13.7917 12.4273 13.9319 12.0021 14.2122 11.1516L16.135 5.31822C16.6229 3.83791 16.8669 3.09775 16.4655 2.59038C16.064 2.08301 15.2344 2.08301 13.5753 2.08301Z" stroke={color} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M18.333 5L15.7978 12.6774C15.4282 13.7967 15.2433 14.3564 14.7758 14.6782C14.3081 15 13.6797 15 12.4228 15H3.33301" stroke={color} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M3.75 5.83301H15.8333M14.5833 9.16634H2.5" stroke={color} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M9.16664 15.417V17.917M9.16664 17.917H10.8333M9.16664 17.917H7.5" stroke={color} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M12.917 2.08301H8.7503L5.41699 12.9163H9.58363L12.917 2.08301Z" stroke={color} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
};

// Reusable Shading Row Component
const ShadingRow = ({ label, value, onChange }) => {
  const handleIncrement = () => onChange(Math.min(100, value + 1));
  const handleDecrement = () => onChange(Math.max(0, value - 1));

  const handleInputChange = (e) => {
    const val = e.target.value;
    if (val === '') { onChange(''); return; }
    const num = parseInt(val, 10);
    if (!isNaN(num)) onChange(Math.min(100, Math.max(0, num)));
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '12px' }}>
      <span style={{ width: '58px', fontSize: '11px', color: '#94A3B8', fontWeight: '600', letterSpacing: '0.5px' }}>
        {label}
      </span>
      <div style={{ ...stepperInput, width: '80px', padding: '6px 12px', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
          <input type="text" value={value} onChange={handleInputChange} onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} style={editableInputStyle}/>
          <span style={unitStyle}>%</span>
        </div>
        <div style={stepperArrows}>
          <svg onClick={handleIncrement} xmlns="http://www.w3.org/2000/svg" width="10" height="6" viewBox="0 0 12 7" fill="none" style={{ cursor: 'pointer' }}>
            <path d="M1 5.58344L6.00081 1L11 5.58344" stroke="#4D55FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <svg onClick={handleDecrement} xmlns="http://www.w3.org/2000/svg" width="10" height="6" viewBox="0 0 12 7" fill="none" style={{ cursor: 'pointer' }}>
            <path d="M11 1.41656L6.00081 6L1 1.41656" stroke="#4D55FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      </div>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
        <input type="range" min="0" max="100" value={value || 0} onChange={(e) => onChange(Number(e.target.value))} className="shading-slider"
          style={{ background: `linear-gradient(to right, #4D55FF 0%, #4D55FF ${value || 0}%, #F1F5F9 ${value || 0}%, #F1F5F9 100%)` }}
        />
      </div>
    </div>
  );
};

const SolarOption = ({
  isActive, onClick, type = "icon", roofAzimuth, roofPitch, onSettingsChange,
  recommendedTilt, recommendedDualTilt, recommendedAzimuth,
  defaultMounting, defaultTilt, defaultOrientation, defaultAzimuth,
  editingArrayId, editingMounting, editingTilt, editingOrientation, editingAzimuth,
  product, defaultProduct, onProductChange,
  lat, shadingLossPct, solarInsights,
}) => {
  // RightSide remounts this component (via `key`) every time editingArrayId
  // changes, so these lazy initializers re-seed fresh: from the selected
  // array's own values when editing one, otherwise from the saved defaults
  // (falling back to the roof's own azimuth/pitch the very first time).
  const [mounting, setMounting] = useState(editingArrayId ? (editingMounting ?? 'flush') : (defaultMounting ?? 'flush'));
  const [orientation, setOrientation] = useState(editingArrayId ? (editingOrientation ?? 'landscape') : (defaultOrientation ?? 'landscape'));
  const [azimuth, setAzimuth] = useState(editingArrayId ? (editingAzimuth ?? roofAzimuth ?? 180) : (defaultAzimuth ?? roofAzimuth ?? 180));
  const [tilt, setTilt] = useState(editingArrayId ? (editingTilt ?? roofPitch ?? 20) : (defaultTilt ?? roofPitch ?? 20));

  // Live-sync the Azimuth field while dragging the canvas rotate handle on
  // the selected array. This adjusts state during render (React's pattern
  // for "reset/adjust state when a prop changes") rather than in an effect,
  // so it commits with the same render instead of an extra cascading one.
  // It only adopts editingAzimuth when it actually differs from both the
  // last externally-seen value and the field's current value, so it never
  // stomps a value the user is mid-typing (e.g. a blank field while
  // retyping a number). The push effect below then echoes the adopted value
  // straight back to onSettingsChange — harmless, since the parent just
  // re-normalizes the same rotation it was already holding.
  const [lastSeenExternalAzimuth, setLastSeenExternalAzimuth] = useState(editingAzimuth);
  if (editingArrayId && editingAzimuth != null && editingAzimuth !== lastSeenExternalAzimuth) {
    setLastSeenExternalAzimuth(editingAzimuth);
    if (editingAzimuth !== (Number(azimuth) || 0)) setAzimuth(editingAzimuth);
  }

  useEffect(() => {
    onSettingsChange?.(mounting, Number(tilt) || 0, orientation, Number(azimuth) || 0);
  }, [mounting, tilt, orientation, azimuth]); // eslint-disable-line react-hooks/exhaustive-deps

  // Seeded from the real product: the array being edited (product), else the
  // one picked in "Add Panel"/"Auto Place" (defaultProduct), else the
  // catalog's first entry — never a hardcoded name disconnected from what's
  // actually on the roof.
  const [selectedPanel, setSelectedPanel] = useState(
    (editingArrayId ? product : defaultProduct)?.name ?? PANEL_CATALOG[0].name
  );
  const selectedPanelProduct = PANEL_CATALOG.find(p => p.name === selectedPanel) ?? PANEL_CATALOG[0];

  const handlePanelSelect = (name) => {
    setSelectedPanel(name);
    const nextProduct = PANEL_CATALOG.find(p => p.name === name);
    if (nextProduct) onProductChange?.(nextProduct);
  };

  const panelOptions = PANEL_CATALOG.map(p => p.name);

  // Real starting values for the sliders below, computed the same way as the
  // Shading Analysis panel — instead of the flat 49% / 100% placeholders.
  // Annual: 100% minus the site's actual annual shading loss.
  const annualAccessDefault = shadingLossPct != null ? Math.round(100 - shadingLossPct) : 49;

  // Per-month: relative sun access (0-100) scaled off each month's share of
  // real sun hours (peak month = 100%). Falls back to no-shading (100) per
  // month when there's no site data yet.
  const monthlyHrs = lat != null && solarInsights?.maxSunHrs
    ? computeMonthlyHrs(lat, solarInsights.maxSunHrs)
    : null;
  const monthKeys = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  const monthPct = monthlyHrs
    ? monthlyHrs.map(h => Math.round((h / Math.max(...monthlyHrs, 1)) * 100))
    : monthKeys.map(() => 100);
  const monthAccessDefault = Object.fromEntries(monthKeys.map((k, i) => [k, monthPct[i]]));

  // Seasons: grouped by hemisphere (lat sign) so "Summer" means the site's
  // actual summer, then averaged from the per-month figures above.
  const isSouthern = lat != null && lat < 0;
  const seasonMonths = isSouthern
    ? { summer: [11,0,1], fall: [2,3,4], winter: [5,6,7], spring: [8,9,10] }
    : { summer: [5,6,7], fall: [8,9,10], winter: [11,0,1], spring: [2,3,4] };
  const avgOf = (idxs) => Math.round(idxs.reduce((s, i) => s + monthPct[i], 0) / idxs.length);
  const seasonAccessDefault = Object.fromEntries(Object.entries(seasonMonths).map(([s, idxs]) => [s, avgOf(idxs)]));

  const [shadingMethod, setShadingMethod] = useState('Annual Sun Access %');
  const [annualAccess, setAnnualAccess] = useState(annualAccessDefault);
  const [seasonAccess, setSeasonAccess] = useState(seasonAccessDefault);
  const [monthAccess, setMonthAccess] = useState(monthAccessDefault);

  const shadingOptions = ['Auto', 'Annual Sun Access %', 'By Season %', 'By Month(SunEye) %'];

  const handleGeometryChange = (type, val) => {
    if (val === '') { type === 'azimuth' ? setAzimuth('') : setTilt(''); return; }
    const num = parseFloat(val);
    if (!isNaN(num)) { if (type === 'azimuth') setAzimuth(num); else setTilt(num); }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Mounting-type click handler — OpenSolar-style defaults, computed from the
  // actual site (latitude/hemisphere) instead of one fixed number for every
  // property on Earth. See optimalTiltForLatitude/optimalDualTiltForLatitude/
  // equatorFacingAzimuth in App.jsx for the formulas.
  //
  // FLUSH : panel lies flat on the roof.
  //         → slope (tilt)  = roof pitch
  //         → azimuth       = roof azimuth
  //
  // TILT  : panel is raised on rear legs at a fixed rack angle,
  //         independent of the roof's own slope.
  //         → slope (tilt)  = site's optimal fixed-tilt angle (latitude-based,
  //                           falls back to 20° before a location is set),
  //                           user-adjustable
  //         → azimuth       = roof azimuth, else equator-facing for the site's
  //                           hemisphere (user-adjustable)
  //
  // DUAL  : East-West tent/ridge array — used mainly on flat roofs.
  //         → slope (tilt)  = ~half the site's optimal tilt (denser packing,
  //                           falls back to 10°), user-adjustable
  //         → azimuth       = roof azimuth, else equator-facing (this is the
  //                           RIDGE direction — the two panel faces
  //                           automatically point ridge±90°, shown as
  //                           read-only West/East below)
  // ─────────────────────────────────────────────────────────────────────────
  const handleMountingChange = (m) => {
    setMounting(m);
    const az = roofAzimuth ?? recommendedAzimuth ?? 180;
    if (m === 'flush') {
      setTilt(roofPitch ?? 20);
      setAzimuth(az);
    } else if (m === 'tilt') {
      setTilt(recommendedTilt ?? 20);
      setAzimuth(az);
    } else if (m === 'dual') {
      setTilt(recommendedDualTilt ?? 10);
      setAzimuth(az);
    }
  };

  // Derived East/West azimuths for Dual mode (ridge azimuth ± 90°)
  const westAzimuth = Math.round((((Number(azimuth) || 0) - 90) + 360) % 360);
  const eastAzimuth = Math.round((((Number(azimuth) || 0) + 90) + 360) % 360);

  const getMountingSVG = (type) => {
    const isSelected = mounting === type.toLowerCase();
    const activeYellow = "#FFAA00";
    const inactiveAsh = "#9EA2AE";
    switch (type) {
      case 'Flush':
        return (
          <svg xmlns="http://www.w3.org/2000/svg" width="65" height="25" viewBox="0 0 65 25" fill="none">
            <g clipPath="url(#clip0_759_32354)">
              <path d="M57.8358 24.3467L5.67578 10.3704" stroke={isSelected ? activeYellow : inactiveAsh} strokeWidth="0.75" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1.5 1.5"/>
              <path d="M50.3071 17.6703L15.0508 8.22339" stroke={isSelected ? activeYellow : inactiveAsh} strokeWidth="3.74" strokeLinecap="round" strokeLinejoin="round"/>
            </g>
          </svg>
        );
      case 'Tilt':
        return (
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="24" viewBox="0 0 64 24" fill="none">
            <g clipPath="url(#clip0_759_32360)">
              <path d="M60 23.5H6" stroke="#D2D5DB" strokeWidth="0.75" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1.5 1.5"/>
              <path d="M48 16.4995V22.4995" stroke="#D2D5DB" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="round"/>
              <path d="M18 8.5V22.45" stroke="#D2D5DB" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="round"/>
              <path d="M51 15L15 7" stroke={isSelected ? activeYellow : inactiveAsh} strokeWidth="3.74" strokeLinecap="round" strokeLinejoin="round"/>
            </g>
          </svg>
        );
      case 'Dual':
        // FIX: redrawn so it actually reads as an East-West "tent" (ridge in the
        // middle, two panel faces sloping down to the left and right) instead of
        // two parallel bars that look unrelated to "dual".
        return (
          <svg xmlns="http://www.w3.org/2000/svg" width="66" height="24" viewBox="0 0 66 24" fill="none">
            <g>
              {/* ground */}
              <path d="M2 23.5H64" stroke="#D2D5DB" strokeWidth="0.75" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1.5 1.5"/>
              {/* ridge support */}
              <path d="M33 23V11" stroke="#D2D5DB" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="round"/>
              {/* outer legs */}
              <path d="M9 23V18" stroke="#D2D5DB" strokeWidth="1.2" strokeLinecap="square" strokeLinejoin="round"/>
              <path d="M57 23V18" stroke="#D2D5DB" strokeWidth="1.2" strokeLinecap="square" strokeLinejoin="round"/>
              {/* West panel face */}
              <path d="M9 18L33 11" stroke={isSelected ? activeYellow : inactiveAsh} strokeWidth="3.74" strokeLinecap="round" strokeLinejoin="round"/>
              {/* East panel face */}
              <path d="M33 11L57 18" stroke={isSelected ? activeYellow : inactiveAsh} strokeWidth="3.74" strokeLinecap="round" strokeLinejoin="round"/>
            </g>
          </svg>
        );
      default: return null;
    }
  };

  if (type === "icon") {
    return (
      <div style={iconWrapperStyle(isActive)} onClick={onClick}>
        <SolarIcon isActive={isActive} />
      </div>
    );
  }

  return (
    /*
      Outer scroll wrapper:
      width: Fixed 324px
      height: Fixed (scrollable)
      radius: 12px
    */
    <div style={scrollWrapper}>
      <style>{`
        .custom-scroll::-webkit-scrollbar { width: 6px; }
        .custom-scroll::-webkit-scrollbar-track { background: transparent; }
        .custom-scroll::-webkit-scrollbar-thumb { background: #E2E8F0; border-radius: 10px; }
        .custom-scroll::-webkit-scrollbar-thumb:hover { background: #CBD5E1; }
        .shading-slider { -webkit-appearance: none; width: 100%; height: 32px; border-radius: 100px; outline: none; margin: 0; cursor: pointer; }
        .shading-slider::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 32px; height: 32px; background: #FFFFFF; border: 4px solid #4D55FF; border-radius: 50%; cursor: pointer; box-shadow: 0px 2px 4px rgba(0,0,0,0.1); transition: transform 0.1s ease; }
        .shading-slider::-moz-range-thumb { width: 32px; height: 32px; background: #FFFFFF; border: 4px solid #4D55FF; border-radius: 50%; cursor: pointer; box-shadow: 0px 2px 4px rgba(0,0,0,0.1); }
        .shading-slider:active::-webkit-slider-thumb { transform: scale(1.1); }
      `}</style>

      <div className="custom-scroll" style={panelContainer}>

        {/* Header */}
        <div style={headerStyle}>
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M17.7643 5.95083L17.3529 5.237C17.0418 4.69714 16.8863 4.42722 16.6217 4.31958C16.357 4.21194 16.0577 4.29688 15.4591 4.46674L14.4423 4.75316C14.0601 4.84129 13.6591 4.79129 13.3102 4.612L13.0294 4.45003C12.7302 4.25837 12.5 3.97578 12.3726 3.64363L12.0943 2.81248C11.9113 2.26246 11.8198 1.98745 11.602 1.83015C11.3843 1.67285 11.0949 1.67285 10.5163 1.67285H9.58726C9.00867 1.67285 8.71934 1.67285 8.50151 1.83015C8.28371 1.98745 8.19222 2.26246 8.00925 2.81248L7.73095 3.64363C7.60355 3.97578 7.37338 4.25837 7.07415 4.45003L6.79341 4.612C6.44446 4.79129 6.0435 4.84129 5.66132 4.75316L4.64446 4.46674C4.04585 4.29688 3.74655 4.21194 3.4819 4.31958C3.21725 4.42722 3.06172 4.69714 2.75063 5.237L2.33932 5.95083C2.04772 6.45688 1.90192 6.7099 1.93022 6.97925C1.95851 7.2486 2.1537 7.46566 2.54406 7.89978L3.40326 8.86034C3.61326 9.12618 3.76235 9.58951 3.76235 10.0061C3.76235 10.4228 3.61331 10.886 3.40328 11.1519L2.54406 12.1125C2.1537 12.5467 1.95852 12.7637 1.93022 13.0331C1.90192 13.3024 2.04772 13.5554 2.33932 14.0614L2.75062 14.7753C3.0617 15.3151 3.21725 15.5851 3.4819 15.6927C3.74655 15.8003 4.04586 15.7154 4.64448 15.5455L5.66129 15.2591C6.04353 15.1709 6.44456 15.221 6.79356 15.4003L7.07426 15.5623C7.37343 15.754 7.60354 16.0365 7.73092 16.3687L8.00925 17.1999C8.19222 17.7499 8.28371 18.0249 8.50151 18.1823C8.71934 18.3395 9.00867 18.3395 9.58726 18.3395H10.5163C11.0949 18.3395 11.3843 18.3395 11.602 18.1823C11.8198 18.0249 11.9113 17.7499 12.0943 17.1999L12.3727 16.3687C12.5 16.0365 12.7301 15.754 13.0293 15.5623L13.31 15.4003C13.659 15.221 14.06 15.1709 14.4423 15.2591L15.4591 15.5455C16.0577 15.7154 16.357 15.8003 16.6217 15.6927C16.8863 15.5851 17.0418 15.3151 17.3529 14.7753L17.7643 14.0614C18.0558 13.5554 18.2016 13.3024 18.1733 13.0331C18.145 12.7637 17.9498 12.5467 17.5595 12.1125L16.7003 11.1519C16.4903 10.886 16.3412 10.4228 16.3412 10.0061C16.3412 9.58951 16.4903 9.12618 16.7003 8.86034L17.5595 7.89978C17.9498 7.46566 18.145 7.2486 18.1733 6.97925C18.2016 6.7099 18.0558 6.45688 17.7643 5.95083Z" stroke="#314158" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M12.9329 9.99967C12.9329 11.6105 11.6271 12.9163 10.0163 12.9163C8.40542 12.9163 7.09961 11.6105 7.09961 9.99967C7.09961 8.38884 8.40542 7.08301 10.0163 7.08301C11.6271 7.08301 12.9329 8.38884 12.9329 9.99967Z" stroke="#314158" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span style={titleStyle}>System Design</span>
        </div>
        {/* Solar Panel Section */}
        <div>
          <div style={labelStyle}>Solar Panel</div>
          {/*
            Dropdown container:
            Width: Fill (285px)
            Height: Fixed (40px)
            Radius: 20px
            Border: 1px inside
            Padding left/right: 12px
            Gap: 8px
            Justify: space-between
          */}
          <div style={{ marginTop: '8px' }}>
            <Dropdown options={panelOptions} selected={selectedPanel} onSelect={handlePanelSelect}/>
          </div>
          {/*
            Specs box:
            Padding: 13px all sides
            Gap: 8px between rows
          */}
          <div style={specsBox}>
            <div style={specRow}><span>Power</span><strong>{selectedPanelProduct.ratingW}W</strong></div>
            <div style={specRow}><span>Efficiency</span><strong>{((selectedPanelProduct.ratingW / (selectedPanelProduct.widthMm * selectedPanelProduct.heightMm / 1e6)) / 10).toFixed(1)}%</strong></div>
            <div style={specRow}><span>Voc</span><strong>{selectedPanelProduct.voc}V</strong></div>
            <div style={specRow}><span>Isc</span><strong>{selectedPanelProduct.isc}A</strong></div>
          </div>
        </div>

        {/* Geometry Section */}
        <div>
          <div style={spaceBetween}>
            <span style={labelStyle}>Geometry</span>
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M10.5 6C10.5 8.4853 8.4853 10.5 6 10.5C3.51472 10.5 1.5 8.4853 1.5 6C1.5 3.51472 3.51472 1.5 6 1.5C7.60365 1.5 9.01135 2.33882 9.8083 3.60163M10.3533 1.50038L10.2672 2.52726C10.2052 3.26692 10.1742 3.63674 9.9332 3.84457C9.6922 4.05239 9.33665 4.01593 8.6255 3.94298L7.6033 3.83812" stroke="#90A1B9" strokeWidth="0.75" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
            <div style={{ flex: 1 }}>
              <div style={subLabel}>Azimuth (°)</div>
              <div style={{ ...stepperInput, width: '100%', boxSizing: 'border-box' }}>
                <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
                  <input type="text" value={azimuth} onChange={(e) => handleGeometryChange('azimuth', e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} style={editableInputStyle}/>
                  <span style={unitStyle}>°</span>
                </div>
                <div style={stepperArrows}>
                  <svg onClick={() => setAzimuth(Number(azimuth) + 1)} xmlns="http://www.w3.org/2000/svg" width="12" height="7" viewBox="0 0 12 7" fill="none" style={{ cursor: 'pointer' }}><path d="M1 5.58344L6.00081 1L11 5.58344" stroke="#9EA2AE" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  <svg onClick={() => setAzimuth(Number(azimuth) - 1)} xmlns="http://www.w3.org/2000/svg" width="12" height="7" viewBox="0 0 12 7" fill="none" style={{ cursor: 'pointer' }}><path d="M11 1.41656L6.00081 6L1 1.41656" stroke="#9EA2AE" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </div>
              </div>
              {/* FIX: small caption clarifying what "Azimuth" means per mounting type */}
              <div style={geoCaption}>
                {mounting === 'dual' ? 'Ridge direction (faces split ±90° below)' : 'Direction the panel faces'}
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={subLabel}>{mounting === 'dual' ? 'Panel Tilt (°)' : mounting === 'tilt' ? 'Rack Tilt (°)' : 'Slope (°)'}</div>
              <div style={{ ...stepperInput, width: '100%', boxSizing: 'border-box' }}>
                <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
                  <input type="text" value={tilt} onChange={(e) => handleGeometryChange('tilt', e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} style={editableInputStyle}/>
                  <span style={unitStyle}>°</span>
                </div>
                <div style={stepperArrows}>
                  <svg onClick={() => setTilt(Number(tilt) + 1)} xmlns="http://www.w3.org/2000/svg" width="12" height="7" viewBox="0 0 12 7" fill="none" style={{ cursor: 'pointer' }}><path d="M1 5.58344L6.00081 1L11 5.58344" stroke="#9EA2AE" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  <svg onClick={() => setTilt(Number(tilt) - 1)} xmlns="http://www.w3.org/2000/svg" width="12" height="7" viewBox="0 0 12 7" fill="none" style={{ cursor: 'pointer' }}><path d="M11 1.41656L6.00081 6L1 1.41656" stroke="#9EA2AE" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </div>
              </div>
              {/* FIX: small caption clarifying what "Slope/Tilt" means per mounting type */}
              <div style={geoCaption}>
                {mounting === 'flush' ? 'Matches roof pitch' : mounting === 'tilt' ? 'Rack angle above roof' : 'Tilt of each E/W face'}
              </div>
            </div>
          </div>

          {/* FIX: Dual-only — read-only East/West azimuth readout */}
          {mounting === 'dual' && (
            <div style={dualAzRow}>
              <div style={dualAzBox}>
                <span style={dualAzLabel}>WEST FACE</span>
                <span style={dualAzValue}>{westAzimuth}°</span>
              </div>
              <div style={dualAzBox}>
                <span style={dualAzLabel}>EAST FACE</span>
                <span style={dualAzValue}>{eastAzimuth}°</span>
              </div>
            </div>
          )}
        </div>

        {/* Mounting Type */}
        <div>
          <div style={labelStyle}>Mounting Type</div>
          <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
            {['Flush', 'Tilt', 'Dual'].map((t) => (
              <div key={t} onClick={() => handleMountingChange(t.toLowerCase())}
                style={{
                  ...mountingCard,
                  border: mounting === t.toLowerCase() ? '2px solid #4D55FF' : '1.5px solid #F1F5F9',
                  backgroundColor: mounting === t.toLowerCase() ? '#F0F2FF' : '#FFF'
                }}>
                <div style={mountingIconContainer}>{getMountingSVG(t)}</div>
                <span style={{ fontSize: '13px', fontWeight: '500', color: mounting === t.toLowerCase() ? '#4D55FF' : '#64748B' }}>{t}</span>
              </div>
            ))}
          </div>
          {/* FIX: short helper text under the cards explaining current mode */}
          <div style={mountingHint}>
            {mounting === 'flush' && 'Panel lies flat on the roof, matching its slope and direction.'}
            {mounting === 'tilt'  && 'Panel is raised on rear legs at its own rack angle, independent of roof slope.'}
            {mounting === 'dual'  && 'East-West ridge layout — ideal for flat roofs, with both faces tilted away from a central ridge.'}
          </div>
        </div>

        {/* Orientation */}
        <div>
          <div style={labelStyle}>Orientation</div>
          <div style={radioGroup}>
            {['Portrait', 'Landscape'].map((o) => (
              <div key={o} style={radioItem} onClick={() => setOrientation(o.toLowerCase())}>
                <span style={{ color: orientation === o.toLowerCase() ? '#4D55FF' : '#94A3B8', fontSize: '15px' }}>{o}</span>
                <div style={orientation === o.toLowerCase() ? radioOuterActive : radioOuter}>
                  {orientation === o.toLowerCase() && <div style={radioInner}/>}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Shading */}
        <div style={{ paddingBottom: '40px' }}>
          <div style={labelStyle}>Shading</div>
          <div style={shadingStats}>Annual Sun Access: {annualAccess}% , TSRF: {annualAccessDefault}%</div>
          <div style={{ ...subLabel, marginTop: '12px' }}>Shading Method</div>
          <Dropdown options={shadingOptions} selected={shadingMethod} onSelect={setShadingMethod}/>
          {shadingMethod !== 'Auto' && (
            <div style={{ marginTop: '16px' }}>
              {shadingMethod === 'Annual Sun Access %' && (
                <ShadingRow label="ANNUAL" value={annualAccess} onChange={setAnnualAccess}/>
              )}
              {shadingMethod === 'By Season %' && (
                <>
                  <ShadingRow label="SUMMER" value={seasonAccess.summer} onChange={(v) => setSeasonAccess({ ...seasonAccess, summer: v })}/>
                  <ShadingRow label="FALL"   value={seasonAccess.fall}   onChange={(v) => setSeasonAccess({ ...seasonAccess, fall: v })}/>
                  <ShadingRow label="WINTER" value={seasonAccess.winter} onChange={(v) => setSeasonAccess({ ...seasonAccess, winter: v })}/>
                  <ShadingRow label="SPRING" value={seasonAccess.spring} onChange={(v) => setSeasonAccess({ ...seasonAccess, spring: v })}/>
                </>
              )}
              {shadingMethod === 'By Month(SunEye) %' && (
                ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].map((m) => (
                  <ShadingRow key={m} label={m.toUpperCase()} value={monthAccess[m]} onChange={(v) => setMonthAccess({ ...monthAccess, [m]: v })}/>
                ))
              )}
              <div style={shadingWarningBox}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: '2px' }}>
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                  <line x1="12" y1="9" x2="12" y2="13"/>
                  <line x1="12" y1="17" x2="12.01" y2="17"/>
                </svg>
                <span style={{ fontSize: '13px', color: '#B45309', lineHeight: '1.5' }}>
                  Horizon shading is not available when you have a shading override set. Please remove shading override to enable horizon shading.
                </span>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

// ─── STYLES ───────────────────────────────────────────────────────────────────

const iconWrapperStyle = (isActive) => ({
  width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center',
  borderRadius: '12px', cursor: 'pointer', transition: 'all 0.2s ease',
  backgroundColor: isActive ? '#EEEFFF' : 'transparent', color: isActive ? '#4D55FF' : '#90A1B9',
});

// Panel outer:
// Width: Fixed 324px | Radius: 12px | overflow hidden for scroll
const scrollWrapper = {
  width: '324px',
  maxHeight: '70vh',
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
  borderRadius: '12px',
  border: '1px solid #F1F5F9',
  boxSizing: 'border-box',
};

// Inner scroll container:
// Padding: 18px top/bottom, 10px left/right
// Gap: 8px between sections
const panelContainer = {
  padding: '18px 10px',
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
  overflowY: 'auto',
  height: '100%',
  scrollBehavior: 'smooth',
  boxSizing: 'border-box',
  fontFamily: 'Urbanist, sans-serif',
};

const headerStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  marginBottom: '4px',
};

const titleStyle = {
  fontSize: '18px',
  fontWeight: '700',
  lineHeight: '28px',
  letterSpacing: '0px',
  color: '#1E293B',
  fontFamily: 'Urbanist, sans-serif',
  position: 'relative',
  top: '-1px',
};

const spaceBetween = { display: 'flex', justifyContent: 'space-between', alignItems: 'center' };

const labelStyle = {
  fontSize: '16px',
  color: '#334155',
  fontWeight: '500',
  fontFamily: 'Urbanist, sans-serif',
  marginBottom: '6px',
};

const subLabel = {
  fontSize: '13px',
  color: '#64748B',
  marginBottom: '6px',
  fontFamily: 'Urbanist, sans-serif',
};

// Specs box: padding 13px, gap 8px
const specsBox = {
  backgroundColor: '#F8FAFC',
  borderRadius: '20px',
  padding: '13px',
  marginTop: '8px',
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
};

const specRow = {
  display: 'flex',
  justifyContent: 'space-between',
  fontSize: '14px',
  color: '#64748B',
  fontFamily: 'Urbanist, sans-serif',
};

// Stepper input (azimuth/tilt): radius 20px, border 1px, height 40px, padding left/right 12px
const stepperInput = {
  border: '1px solid #E2E8F0',
  borderRadius: '20px',
  padding: '0 12px',
  height: '40px',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  fontSize: '16px',
  fontWeight: '600',
  backgroundColor: '#FFF',
  boxSizing: 'border-box',
};

const stepperArrows = { display: 'flex', flexDirection: 'column', gap: '2px' };

const mountingCard = {
  flex: 1,
  padding: '12px 0',
  borderRadius: '12px',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '8px',
  cursor: 'pointer',
  transition: 'all 0.2s ease',
};

const mountingIconContainer = { height: '30px', display: 'flex', alignItems: 'center' };

const radioGroup = { display: 'flex', gap: '30px', marginTop: '8px' };
const radioItem  = { display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' };
const radioOuter = { width: '20px', height: '20px', borderRadius: '50%', border: '2px solid #CBD5E1', display: 'flex', alignItems: 'center', justifyContent: 'center' };
const radioOuterActive = { ...radioOuter, border: '2px solid #4D55FF' };
const radioInner = { width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#4D55FF' };

const shadingStats = { fontSize: '12px', color: '#94A3B8', marginTop: '4px' };

const editableInputStyle = {
  width: '100%', border: 'none', outline: 'none', fontSize: '14px', fontWeight: '600',
  color: '#1E293B', background: 'transparent', padding: 0,
};

const unitStyle = { fontSize: '12px', color: '#94A3B8', fontWeight: '600', marginLeft: '2px' };

const shadingWarningBox = {
  display: 'flex', gap: '12px', alignItems: 'flex-start',
  backgroundColor: '#FFFBEB', border: '1.5px solid #FEF3C7',
  borderRadius: '16px', padding: '16px', marginTop: '16px',
};

// ── FIX: new small style helpers (additive only) ──────────────────────────────
const geoCaption = {
  fontSize: '10.5px',
  color: '#94A3B8',
  marginTop: '5px',
  fontFamily: 'Urbanist, sans-serif',
  lineHeight: '1.3',
};

const mountingHint = {
  fontSize: '11.5px',
  color: '#94A3B8',
  marginTop: '8px',
  lineHeight: '1.5',
  fontFamily: 'Urbanist, sans-serif',
};

const dualAzRow = {
  display: 'flex',
  gap: '12px',
  marginTop: '10px',
};

const dualAzBox = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '2px',
  padding: '8px 0',
  borderRadius: '12px',
  background: '#F8FAFC',
  border: '1px solid #F1F5F9',
};

const dualAzLabel = {
  fontSize: '10px',
  fontWeight: '700',
  color: '#90A1B9',
  letterSpacing: '0.5px',
  fontFamily: 'Urbanist, sans-serif',
};

const dualAzValue = {
  fontSize: '15px',
  fontWeight: '700',
  color: '#4D55FF',
  fontFamily: 'Urbanist, sans-serif',
};

export default SolarOption;