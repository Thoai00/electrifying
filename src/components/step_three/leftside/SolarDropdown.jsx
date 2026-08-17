import React, { useState, useEffect } from 'react';

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icons = {
  Grid: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path d="M11.0833 1.75H2.91667C2.27233 1.75 1.75 2.27233 1.75 2.91667V11.0833C1.75 11.7277 2.27233 12.25 2.91667 12.25H11.0833C11.7277 12.25 12.25 11.7277 12.25 11.0833V2.91667C12.25 2.27233 11.7277 1.75 11.0833 1.75Z" stroke="#2B7FFF" strokeWidth="1.16667" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M1.75 5.25H12.25" stroke="#2B7FFF" strokeWidth="1.16667" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M1.75 8.75H12.25" stroke="#2B7FFF" strokeWidth="1.16667" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M5.25 1.75V12.25" stroke="#2B7FFF" strokeWidth="1.16667" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M8.75 1.75V12.25" stroke="#2B7FFF" strokeWidth="1.16667" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  Energy: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none">
      <g clipPath="url(#clip0_759_37379)">
        <path d="M2.33337 8.16667C2.22298 8.16705 2.11475 8.1361 2.02126 8.07741C1.92776 8.01872 1.85284 7.93471 1.80519 7.83514C1.75754 7.73556 1.73912 7.62451 1.75208 7.51489C1.76503 7.40526 1.80882 7.30157 1.87837 7.21584L7.65337 1.26584C7.69669 1.21584 7.75572 1.18205 7.82078 1.17002C7.88583 1.15799 7.95304 1.16843 8.01138 1.19963C8.06972 1.23084 8.11571 1.28095 8.14182 1.34174C8.16792 1.40253 8.17258 1.47038 8.15504 1.53417L7.03504 5.04584C7.00201 5.13423 6.99092 5.22931 7.00271 5.32293C7.01451 5.41654 7.04884 5.5059 7.10276 5.58334C7.15667 5.66077 7.22857 5.72397 7.31228 5.76752C7.39599 5.81106 7.48901 5.83365 7.58337 5.83334H11.6667C11.7771 5.83296 11.8853 5.86392 11.9788 5.9226C12.0723 5.98129 12.1472 6.0653 12.1949 6.16487C12.2425 6.26445 12.2609 6.3755 12.248 6.48512C12.235 6.59475 12.1912 6.69845 12.1217 6.78417L6.3467 12.7342C6.30338 12.7842 6.24435 12.818 6.1793 12.83C6.11424 12.842 6.04703 12.8316 5.98869 12.8004C5.93036 12.7692 5.88436 12.7191 5.85826 12.6583C5.83215 12.5975 5.82749 12.5296 5.84504 12.4658L6.96504 8.95417C6.99806 8.86578 7.00915 8.7707 6.99736 8.67709C6.98556 8.58347 6.95123 8.49411 6.89732 8.41667C6.8434 8.33924 6.7715 8.27604 6.68779 8.2325C6.60408 8.18895 6.51106 8.16637 6.4167 8.16667H2.33337Z" stroke="#F0B100" strokeWidth="1.16667" strokeLinecap="round" strokeLinejoin="round"/>
      </g>
      <defs><clipPath id="clip0_759_37379"><rect width="14" height="14" fill="white"/></clipPath></defs>
    </svg>
  ),
  Tag: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none">
      <g clipPath="url(#clip0_759_37385)">
        <path d="M7.34216 1.50883C7.12342 1.29002 6.82672 1.16706 6.51733 1.16699H2.33366C2.02424 1.16699 1.72749 1.28991 1.5087 1.5087C1.28991 1.72749 1.16699 2.02424 1.16699 2.33366V6.51733C1.16706 6.82672 1.29002 7.12342 1.50883 7.34216L6.58616 12.4195C6.85129 12.683 7.20989 12.8308 7.58366 12.8308C7.95743 12.8308 8.31603 12.683 8.58116 12.4195L12.4195 8.58116C12.683 8.31603 12.8308 7.95743 12.8308 7.58366C12.8308 7.20989 12.683 6.85129 12.4195 6.58616L7.34216 1.50883Z" stroke="#00C950" strokeWidth="1.16667" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M4.37467 4.66634C4.53576 4.66634 4.66634 4.53576 4.66634 4.37467C4.66634 4.21359 4.53576 4.08301 4.37467 4.08301C4.21359 4.08301 4.08301 4.21359 4.08301 4.37467C4.08301 4.53576 4.21359 4.66634 4.37467 4.66634Z" fill="#00C950" stroke="#00C950" strokeWidth="1.16667" strokeLinecap="round" strokeLinejoin="round"/>
      </g>
      <defs><clipPath id="clip0_759_37385"><rect width="14" height="14" fill="white"/></clipPath></defs>
    </svg>
  ),
  ArrayIcon: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M7.08333 7.5H6.44377C5.53168 7.5 5.07564 7.5 4.72606 7.77824C4.37647 8.05648 4.21635 8.54688 3.89609 9.52771L3.21587 11.611C2.58957 13.5292 2.27642 14.4883 2.6822 15.1608C3.08798 15.8334 3.97983 15.8334 5.76353 15.8334H14.2365C16.0202 15.8334 16.912 15.8334 17.3178 15.1608C17.7236 14.4883 17.4104 13.5292 16.7842 11.611L16.1039 9.52771C15.7837 8.54688 15.6235 8.05648 15.2739 7.77824C14.9243 7.5 14.4683 7.5 13.5562 7.5H12.5" stroke="#2B7FFF" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M10 9.58301V15.833" stroke="#2B7FFF" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M16.6663 11.667H3.33301" stroke="#2B7FFF" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M9.99967 15.833V18.333M9.99967 18.333H11.6663M9.99967 18.333H8.33301" stroke="#2B7FFF" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M10.4163 1.66699L8.33301 4.58366H11.6663L9.58301 7.50033" stroke="#2B7FFF" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  Add: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
      <g clipPath="url(#clip0_759_37449)">
        <path d="M8 1.33301V14.6663" stroke="#62748E" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M10 12.667L8 14.667L6 12.667" stroke="#62748E" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M12.667 6L14.667 8L12.667 10" stroke="#62748E" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M1.33301 8H14.6663" stroke="#62748E" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M3.33301 6L1.33301 8L3.33301 10" stroke="#62748E" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M6 3.33301L8 1.33301L10 3.33301" stroke="#62748E" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
      </g>
      <defs><clipPath id="clip0_759_37449"><rect width="16" height="16" fill="white"/></clipPath></defs>
    </svg>
  ),
  ChevronDown: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9"/>
    </svg>
  ),
};

// ─── Toggle ───────────────────────────────────────────────────────────────────
const CustomToggle = ({ label, icon: Icon }) => {
  const [enabled, setEnabled] = useState(false);
  return (
    <div style={S.toggleRow}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Icon />
        <span style={S.toggleLabel}>{label}</span>
      </div>
      <div
        onClick={() => setEnabled(v => !v)}
        style={{ ...S.toggleTrack, backgroundColor: enabled ? '#4E61F6' : '#E2E8F0' }}
      >
        <div style={{ ...S.toggleThumb, transform: enabled ? 'translateX(18px)' : 'translateX(0)' }} />
      </div>
    </div>
  );
};

// ─── Custom Slider (pure inline — no CSS class dependency) ───────────────────
const MovableSlider = ({ label, value, unit, min, max, onChange }) => {
  const pct = ((value - min) / (max - min)) * 100;

  // Local text buffer so the field can hold intermediate states while
  // typing (e.g. "-", "") without forcing them through Number() on every
  // keystroke; commits (clamped to min/max) on blur or Enter.
  const [textValue, setTextValue] = useState(String(value));
  useEffect(() => { setTextValue(String(value)); }, [value]);

  const commit = raw => {
    const n = Number(raw);
    if (raw === '' || Number.isNaN(n)) { setTextValue(String(value)); return; }
    const clamped = Math.min(max, Math.max(min, n));
    onChange(clamped);
    setTextValue(String(clamped));
  };

  return (
    <div style={S.sliderBlock}>
      {/* Header row: label left, editable value badge right */}
      <div style={S.sliderHeader}>
        <span style={S.sliderLabel}>{label}</span>
        <div style={S.sliderBadge}>
          <input
            className="sd-num"
            type="number"
            value={textValue}
            min={min}
            max={max}
            onChange={e => setTextValue(e.target.value)}
            onBlur={e => commit(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { commit(e.target.value); e.target.blur(); } }}
            style={S.sliderBadgeInput}
          />
          <span>{unit}</span>
        </div>
      </div>
      {/* Custom track + fill + thumb overlay */}
      <div style={S.trackWrap}>
        {/* Grey background track */}
        <div style={S.trackBg} />
        {/* Blue fill */}
        <div style={{ ...S.trackFill, width: `${pct}%` }} />
        {/* White + blue-border thumb */}
        <div style={{ ...S.thumb, left: `calc(${pct}% - 9px)` }} />
        {/* Invisible native range on top for interaction */}
        <input
          type="range"
          min={min} max={max} value={value}
          onChange={e => onChange(Number(e.target.value))}
          style={S.rangeHidden}
        />
      </div>
    </div>
  );
};

// ─── Array Card ───────────────────────────────────────────────────────────────
const ArrayCard = ({ array, onSelect }) => {
  const productName = array.product?.name || array.product?.model || 'No product selected';
  return (
    <div
      style={{ ...S.arrayCard, cursor: onSelect ? 'pointer' : 'default' }}
      onClick={() => onSelect && onSelect(array.id)}
    >
      {/* Header: icon + title/subtitle + Active badge */}
      <div style={S.arrayHeader}>
        <div style={S.iconBox}>
          <Icons.ArrayIcon />
        </div>
        <div style={{ flex: 1 }}>
          <div style={S.arrayTitleRow}>
            <span style={S.arrayTitle}>{array.label}</span>
            {array.isActive && <span style={S.activeBadge}>Active</span>}
          </div>
          <div style={S.arraySubtitle}>{array.count} Modules · {array.wattageW}W</div>
        </div>
      </div>

      {/* Panel selector pill */}
      <div style={S.selectPill}>
        <span style={S.selectText}>{productName}</span>
        <Icons.ChevronDown />
      </div>

      {/* Optimizers toggle */}
      <CustomToggle label="Optimizers" icon={Icons.Energy} />
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────
const SolarDropdown = ({ arrays = [], onSelectArray, onAzimuthPitchChange, onSpacingChange }) => {
  const activeArray = arrays.find(a => a.isActive) || null;

  const [rowSpacing, setRowSpacing] = useState(8);
  const [colSpacing, setColSpacing] = useState(4);
  const [azimuth,    setAzimuth]    = useState(activeArray ? activeArray.azimuthDeg : -5);
  const [pitch,      setPitch]      = useState(activeArray ? activeArray.pitchDeg : 20);

  const totalKw = arrays.reduce((sum, a) => sum + a.totalKw, 0);

  // Row/Column Spacing move the active array's panels by a relative scale
  // factor (new ÷ previous slider value) rather than an absolute distance,
  // since panel spacing isn't stored anywhere — this reflows live around
  // the array's centroid. Roof Azimuth/Pitch write straight to every panel
  // in the active array. Both are no-ops with nothing selected.
  const handleRowSpacingChange = (val) => {
    if (activeArray && onSpacingChange && rowSpacing > 0) {
      onSpacingChange(activeArray.id, 1, val / rowSpacing);
    }
    setRowSpacing(val);
  };
  const handleColSpacingChange = (val) => {
    if (activeArray && onSpacingChange && colSpacing > 0) {
      onSpacingChange(activeArray.id, val / colSpacing, 1);
    }
    setColSpacing(val);
  };
  const handleAzimuthChange = (val) => {
    if (activeArray && onAzimuthPitchChange) onAzimuthPitchChange(activeArray.id, val, pitch);
    setAzimuth(val);
  };
  const handlePitchChange = (val) => {
    if (activeArray && onAzimuthPitchChange) onAzimuthPitchChange(activeArray.id, azimuth, val);
    setPitch(val);
  };

  return (
    /*
      ── Figma specs ──────────────────────────────────────────
      Position: absolute, top: 12px, left: 10px
      Width:    325px (hug)
      Height:   hug(803px) → maxHeight for screen fit
      Radius:   12px
      Padding:  10px all sides
      Gap:      12px between direct children
      Border:   1px solid #F1F5F9
      Shadow:   0 20px 50px rgba(0,0,0,0.14)
      ─────────────────────────────────────────────────────────
    */
    <div style={S.wrapper}>
      <style>{`
        .sd-scroll::-webkit-scrollbar { width: 4px; }
        .sd-scroll::-webkit-scrollbar-track { background: transparent; }
        .sd-scroll::-webkit-scrollbar-thumb { background: #E2E8F0; border-radius: 10px; }
        .sd-scroll::-webkit-scrollbar-thumb:hover { background: #CBD5E1; }
        .sd-num::-webkit-outer-spin-button, .sd-num::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
        .sd-num { -moz-appearance: textfield; }
      `}</style>

      {/*
        ── Metrics bar ─────────────────────────────────────────
        Width:   fill (305px = 325 - 10 - 10)
        Height:  32px
        Radius:  16px
        Border:  1px solid #F1F5F9
        Padding: 0 12px
        Justify: space-between
        ─────────────────────────────────────────────────────────
      */}
      <div style={S.metricsBar}>
        <div style={S.metricCell}><Icons.Grid /><span style={S.metricTxt}>{totalKw.toFixed(2)} kW</span></div>
        <div style={S.metricDiv} />
        <div style={S.metricCell}><Icons.Energy /><span style={S.metricTxt}>138%</span></div>
        <div style={S.metricDiv} />
        <div style={S.metricCell}><Icons.Tag /><span style={S.metricTxt}>8832</span></div>
      </div>

      {/* ── Scrollable body ── */}
      <div className="sd-scroll" style={S.scrollBody}>

        {/* One card per placed array, gap: 12px via scrollBody column gap */}
        {arrays.length > 0 ? (
          arrays.map(array => (
            <ArrayCard key={array.id} array={array} onSelect={onSelectArray} />
          ))
        ) : (
          <div style={S.emptyState}>No arrays yet — place solar panels on the roof to create one.</div>
        )}

        {/*
          ── Add New Array button ─────────────────────────────
          Padding: 8px top/bottom, 32px left/right
          Gap icon ↔ text: 15px
          Radius: 12px
          bg: #F8FAFC
          text: Urbanist 500 13px #4E61F6
          ─────────────────────────────────────────────────────
        */}
        <button style={S.addBtn}>
          <Icons.Add />
          <span style={S.addBtnTxt}>Add New Array</span>
        </button>

        {/*
          ── Customization section ────────────────────────────
          Title + 4 sliders
          Padding: 0 10px 10px
          Gap between sliders: 16px
          ─────────────────────────────────────────────────────
        */}
        <div style={S.customSection}>
          <span style={S.customTitle}>Customization</span>
          <MovableSlider label="Row Spacing"    value={rowSpacing} unit="cm" min={0}    max={50}  onChange={handleRowSpacingChange} />
          <MovableSlider label="Column Spacing" value={colSpacing} unit="cm" min={0}    max={50}  onChange={handleColSpacingChange} />
          <MovableSlider label="Roof Azimuth"   value={azimuth}    unit="°"  min={-180} max={180} onChange={handleAzimuthChange} />
          <MovableSlider label="Roof Pitch"     value={pitch}      unit="°"  min={0}    max={90}  onChange={handlePitchChange} />
        </div>

      </div>
    </div>
  );
};

// ─── STYLES ───────────────────────────────────────────────────────────────────
const S = {

  // ── Outer wrapper ──────────────────────────────────────────
  wrapper: {
    position:        'absolute',
    top:             '0px',    // anchors to DropdownWrapper div in LeftSide
    left:            '0px',    // LeftSide container already at left:20px
    zIndex:          5000,
    pointerEvents:   'auto',
    width:           '325px',  // Figma: hug(325px)
    maxHeight:       'calc(100vh - 260px)',
    display:         'flex',
    flexDirection:   'column',
    gap:             '12px',   // Figma: gap 12px
    padding:         '10px',   // Figma: padding 10px
    borderRadius:    '12px',   // Figma: radius 12px
    backgroundColor: '#FFFFFF',
    boxShadow:       '0 20px 50px rgba(0,0,0,0.14)',
    border:          '1px solid #F1F5F9',
    boxSizing:       'border-box',
    fontFamily:      'Urbanist, sans-serif',
    overflow:        'hidden',
  },

  // ── Metrics bar ────────────────────────────────────────────
  metricsBar: {
    display:         'flex',
    justifyContent:  'space-between',
    alignItems:      'center',
    backgroundColor: '#F8FAFC',
    borderRadius:    '16px',   // Figma: radius 16px
    padding:         '0 12px', // Figma: padding left/right 12px
    height:          '32px',   // Figma: height 32px
    border:          '1px solid #F1F5F9',
    flexShrink:      0,
    boxSizing:       'border-box',
  },
  metricCell: { display: 'flex', alignItems: 'center', gap: '6px' },
  metricTxt:  { fontSize: '12px', fontWeight: '700', color: '#1e293b', fontFamily: 'Urbanist, sans-serif' },
  metricDiv:  { width: '1px', height: '14px', backgroundColor: '#E2E8F0', flexShrink: 0 },

  // ── Scroll body ────────────────────────────────────────────
  scrollBody: {
    flex:          1,
    overflowY:     'auto',
    overflowX:     'hidden',
    display:       'flex',
    flexDirection: 'column',
    gap:           '12px',     // gap between cards, add btn, customization
    paddingBottom: '4px',
    scrollbarWidth: 'thin',
    scrollbarColor: '#E2E8F0 transparent',
  },

  emptyState: {
    padding:    '20px 10px',
    textAlign:  'center',
    fontSize:   '12px',
    color:      '#94A3B8',
    fontFamily: 'Urbanist, sans-serif',
  },

  // ── Array card ─────────────────────────────────────────────
  // Width: fill(305px) | Height: ~190px | Radius: 20px
  // Border: 1px | Padding: 17px top/right/left, 16px bottom | Gap: 16px
  arrayCard: {
    width:           '100%',
    borderRadius:    '20px',
    border:          '1px solid #F1F5F9',
    backgroundColor: '#FFFFFF',
    padding:         '17px 17px 16px 17px',
    display:         'flex',
    flexDirection:   'column',
    gap:             '16px',
    boxSizing:       'border-box',
    flexShrink:      0,
  },

  arrayHeader: {
    display:    'flex',
    gap:        '10px',
    alignItems: 'center',
  },
  iconBox: {
    width:           '40px',
    height:          '40px',
    backgroundColor: '#EFF6FF',
    borderRadius:    '12px',
    display:         'flex',
    alignItems:      'center',
    justifyContent:  'center',
    flexShrink:      0,
  },
  arrayTitleRow: {
    display:     'flex',
    alignItems:  'center',
    justifyContent: 'space-between',
    gap:         '8px',
  },
  arrayTitle: {
    fontSize:   '14px',
    fontWeight: '600',
    color:      '#1e293b',
    fontFamily: 'Urbanist, sans-serif',
  },
  activeBadge: {
    backgroundColor: '#F1F5F9',
    color:           '#64748b',
    padding:         '3px 10px',
    borderRadius:    '20px',
    fontSize:        '11px',
    fontWeight:      '500',
    fontFamily:      'Urbanist, sans-serif',
    flexShrink:      0,
  },
  arraySubtitle: {
    fontSize:   '12px',
    color:      '#94A3B8',
    marginTop:  '2px',
    fontFamily: 'Urbanist, sans-serif',
  },

  // Dropdown pill — panel selector
  selectPill: {
    display:         'flex',
    justifyContent:  'space-between',
    alignItems:      'center',
    padding:         '0 14px',
    height:          '40px',
    border:          '1px solid #F1F5F9',
    borderRadius:    '40px',
    cursor:          'pointer',
    backgroundColor: '#FFFFFF',
    boxSizing:       'border-box',
  },
  selectText: {
    fontSize:   '13px',
    color:      '#334155',
    fontFamily: 'Urbanist, sans-serif',
  },

  // Toggle
  toggleRow: {
    display:        'flex',
    justifyContent: 'space-between',
    alignItems:     'center',
  },
  toggleLabel: {
    fontSize:   '13px',
    fontWeight: '600',
    color:      '#475569',
    fontFamily: 'Urbanist, sans-serif',
  },
  toggleTrack: {
    width:        '38px',
    height:       '20px',
    borderRadius: '20px',
    position:     'relative',
    cursor:       'pointer',
    transition:   'background-color 0.3s ease',
    flexShrink:   0,
    padding:      '2px',
    boxSizing:    'border-box',
  },
  toggleThumb: {
    width:           '16px',
    height:          '16px',
    backgroundColor: '#fff',
    borderRadius:    '50%',
    position:        'absolute',
    top:             '2px',
    left:            '2px',
    transition:      'transform 0.3s ease',
    boxShadow:       '0 1px 3px rgba(0,0,0,0.15)',
  },

  // Add New Array button
  // Padding: 8px top/bottom, 32px left/right | gap: 15px
  addBtn: {
    width:           '100%',
    padding:         '8px 32px',
    borderRadius:    '12px',
    border:          'none',
    backgroundColor: '#F8FAFC',
    display:         'flex',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             '15px',
    cursor:          'pointer',
    boxSizing:       'border-box',
    flexShrink:      0,
  },
  addBtnTxt: {
    fontSize:   '13px',
    fontWeight: '500',
    color:      '#4E61F6',
    fontFamily: 'Urbanist, sans-serif',
  },

  // Customization section
  // Padding: 0 10px 10px | Gap between sliders: 16px
  customSection: {
    display:       'flex',
    flexDirection: 'column',
    gap:           '16px',
    padding:       '0 10px 10px 10px',
    flexShrink:    0,
  },
  customTitle: {
    fontSize:   '14px',
    fontWeight: '600',
    color:      '#1e293b',
    fontFamily: 'Urbanist, sans-serif',
  },

  // Slider
  sliderBlock: {
    display:       'flex',
    flexDirection: 'column',
    gap:           '8px',
  },
  sliderHeader: {
    display:        'flex',
    justifyContent: 'space-between',
    alignItems:     'center',
  },
  sliderLabel: {
    fontSize:   '12px',
    color:      '#64748b',
    fontWeight: '500',
    fontFamily: 'Urbanist, sans-serif',
  },
  sliderBadge: {
    display:         'flex',
    alignItems:      'center',
    gap:             '3px',
    backgroundColor: '#F1F5F9',
    color:           '#1e293b',
    padding:         '2px 8px',
    borderRadius:    '6px',
    fontSize:        '12px',
    fontWeight:      '700',
    fontFamily:      'Urbanist, sans-serif',
  },
  sliderBadgeInput: {
    width:        '32px',
    border:        'none',
    outline:       'none',
    background:    'transparent',
    padding:       0,
    margin:        0,
    color:         'inherit',
    fontSize:      'inherit',
    fontWeight:    'inherit',
    fontFamily:    'inherit',
    textAlign:     'right',
  },

  // Custom slider track
  trackWrap: {
    position:  'relative',
    width:     '100%',
    height:    '18px',         // enough vertical space for thumb overflow
    display:   'flex',
    alignItems: 'center',
  },
  trackBg: {
    position:        'absolute',
    left:            0,
    right:           0,
    top:             '50%',
    transform:       'translateY(-50%)',
    height:          '6px',
    backgroundColor: '#F1F5F9',
    borderRadius:    '10px',
  },
  trackFill: {
    position:        'absolute',
    left:            0,
    top:             '50%',
    transform:       'translateY(-50%)',
    height:          '6px',
    backgroundColor: '#4E61F6',
    borderRadius:    '10px',
    pointerEvents:   'none',
  },
  thumb: {
    position:        'absolute',
    top:             '50%',
    transform:       'translateY(-50%)',
    width:           '18px',
    height:          '18px',
    backgroundColor: '#fff',
    border:          '2.5px solid #4E61F6',
    borderRadius:    '50%',
    boxShadow:       '0 2px 6px rgba(78,97,246,0.25)',
    pointerEvents:   'none',
    zIndex:          1,
  },
  rangeHidden: {
    position:  'absolute',
    top:       0,
    left:      0,
    width:     '100%',
    height:    '100%',
    opacity:   0,
    cursor:    'pointer',
    zIndex:    2,
    margin:    0,
    padding:   0,
  },
};

export default SolarDropdown;