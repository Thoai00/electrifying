import React, { useState } from 'react';

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icons = {
  Refresh: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M13.6667 3.66699H6.33333C3.85781 3.66699 2 5.45701 2 8.00033" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M2.33301 12.3333H9.66634C12.1419 12.3333 13.9997 10.5433 13.9997 8" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M12.333 2C12.333 2 13.9997 3.22748 13.9997 3.66668C13.9997 4.10588 12.333 5.33333 12.333 5.33333" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M3.66665 10.667C3.66665 10.667 2.00001 11.8945 2 12.3337C1.99999 12.7729 3.66667 14.0003 3.66667 14.0003" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  Add: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path d="M12.001 5V19.002" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M19.002 12H5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
};

// ─── Stat Row ─────────────────────────────────────────────────────────────────
const StatRow = ({ label, value, valueColor = '#1e293b' }) => (
  <div style={S.statRow}>
    <span style={S.statLabel}>{label}</span>
    <span style={{ ...S.statValue, color: valueColor }}>{value}</span>
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────
const BatteryDropdown = () => {
  const [visualStringing, setVisualStringing] = useState(false);

  return (
    <div style={S.wrapper}>

      {/* Stats section — padding 17px top/bottom, gap 8px */}
      <div style={S.statsSection}>
        <StatRow label="System Size"    value="8.80 kW"     />
        <StatRow label="Est. Output"    value="13.5 MWh/yr" />
        <StatRow label="Avg Efficiency" value="92%"         valueColor="#10b981" />
      </div>

      {/* Visual Stringing toggle card */}
      <div style={S.toggleCard}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <span style={S.cardTitle}>Visual Stringing</span>
          <span style={S.cardSubTitle}>Show connections</span>
        </div>
        <div
          onClick={() => setVisualStringing(v => !v)}
          style={{ ...S.toggleTrack, backgroundColor: visualStringing ? '#4E61F6' : '#E2E8F0' }}
        >
          <div style={{ ...S.toggleThumb, transform: visualStringing ? 'translateX(20px)' : 'translateX(0)' }} />
        </div>
      </div>

      {/* Auto-String Panels button */}
      <button style={S.autoStringBtn}>
        <Icons.Refresh />
        <span style={S.autoStringTxt}>Auto-String Panels</span>
      </button>

      {/* Helper text */}
      <p style={S.helperText}>Automatically assign panels to 2 MPPTs</p>

      {/*
        Add String container:
        Width:   fill (302px)
        Radius:  12px
        Border:  bottom 1px solid #F1F5F9 (outside)
        Padding: top 17px | right 17px | bottom 17px | left 17px
        — Button inside: width hug(132px), height 40px, padding 12px, left-aligned
      */}
      <div style={S.btnContainer}>
        <button style={S.actionBtn}>
          <Icons.Add />
          <span style={S.actionBtnTxt}>Add String</span>
        </button>
      </div>

      {/*
        ADD MPPT container — same spec
        Width:   fill (302px)
        Radius:  12px
        Border:  bottom 1px solid #F1F5F9 (outside)
        Padding: top 17px | right 17px | bottom 17px | left 17px
        — Button inside: width hug(132px), height 40px, padding 12px, left-aligned
      */}
      <div style={S.btnContainer}>
        <button style={S.actionBtn}>
          <Icons.Add />
          <span style={S.actionBtnTxt}>ADD MPPT</span>
        </button>
      </div>

    </div>
  );
};

// ─── STYLES ───────────────────────────────────────────────────────────────────
const S = {

  // Outer wrapper
  // position absolute, top 12px, left 10px
  // width 322px, padding 10px, gap 12px, radius 12px
  wrapper: {
    position:        'absolute',
    top:             '0px',    // anchors to DropdownWrapper div in LeftSide
    left:            '0px',    // LeftSide container already at left:20px
    zIndex:          5000,
    pointerEvents:   'auto',
    width:           '322px',
    maxHeight:       'calc(100vh - 260px)',
    overflowY:       'auto',
    display:         'flex',
    flexDirection:   'column',
    gap:             '12px',
    padding:         '10px',
    borderRadius:    '12px',
    backgroundColor: '#FFFFFF',
    boxShadow:       '0 20px 50px rgba(0,0,0,0.14)',
    border:          '1px solid #F1F5F9',
    boxSizing:       'border-box',
    fontFamily:      'Urbanist, sans-serif',
  },

  // Stats section — padding 17px top/bottom, gap 8px
  statsSection: {
    width:         '100%',
    padding:       '17px 0',
    display:       'flex',
    flexDirection: 'column',
    gap:           '8px',
    boxSizing:     'border-box',
  },

  statRow: {
    display:        'flex',
    justifyContent: 'space-between',
    alignItems:     'center',
  },
  statLabel: {
    color:      '#94A3B8',
    fontSize:   '14px',
    fontWeight: '400',
    fontFamily: 'Urbanist, sans-serif',
  },
  statValue: {
    fontSize:   '15px',
    fontWeight: '700',
    fontFamily: 'Urbanist, sans-serif',
  },

  // Toggle card — radius 20px, border top 1px
  // padding 17px top/bottom, 16px left/right, gap 8px
  toggleCard: {
    width:           '100%',
    borderRadius:    '20px',
    borderTop:       '1px solid #F1F5F9',
    backgroundColor: '#FAFBFF',
    padding:         '17px 16px',
    display:         'flex',
    justifyContent:  'space-between',
    alignItems:      'center',
    gap:             '8px',
    boxSizing:       'border-box',
  },

  cardTitle: {
    fontSize:   '14px',
    fontWeight: '600',
    color:      '#334155',
    fontFamily: 'Urbanist, sans-serif',
  },
  cardSubTitle: {
    fontSize:   '12px',
    color:      '#94A3B8',
    fontFamily: 'Urbanist, sans-serif',
  },

  toggleTrack: {
    width:        '44px',
    height:       '24px',
    borderRadius: '12px',
    cursor:       'pointer',
    transition:   'background-color 0.3s ease',
    flexShrink:   0,
    position:     'relative',
    boxSizing:    'border-box',
  },
  toggleThumb: {
    width:           '20px',
    height:          '20px',
    backgroundColor: '#fff',
    borderRadius:    '50%',
    position:        'absolute',
    top:             '2px',
    left:            '2px',
    boxShadow:       '0 2px 4px rgba(0,0,0,0.12)',
    transition:      'transform 0.3s cubic-bezier(0.4,0,0.2,1)',
  },

  // Auto-String Panels — fill, height 44px, radius pill, border 1px
  autoStringBtn: {
    width:           '100%',
    height:          '44px',
    borderRadius:    '40px',
    border:          '1px solid #E2E8F0',
    backgroundColor: '#fff',
    display:         'flex',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             '10px',
    cursor:          'pointer',
    boxSizing:       'border-box',
    flexShrink:      0,
  },
  autoStringTxt: {
    fontSize:   '14px',
    fontWeight: '500',
    color:      '#334155',
    fontFamily: 'Urbanist, sans-serif',
  },

  helperText: {
    textAlign:  'center',
    color:      '#94A3B8',
    fontSize:   '12px',
    margin:     0,
    fontFamily: 'Urbanist, sans-serif',
  },

  // Button container:
  // fill width, radius 12px
  // border-bottom 1px solid #F1F5F9 (outside / separator)
  // padding: 17px all sides
  // display flex, align items start (button left-aligned, NOT stretched)
  btnContainer: {
    width:           '100%',
    borderRadius:    '12px',
    borderBottom:    '1px solid #F1F5F9',
    padding:         '17px',
    display:         'flex',
    flexDirection:   'column',
    alignItems:      'flex-start',  // ← button hugs to the LEFT, not stretched
    gap:             '16px',
    boxSizing:       'border-box',
    backgroundColor: '#FFFFFF',
    flexShrink:      0,
  },

  // Action button — hug(132px) × 40px, padding 12px, radius pill, bg #4E61F6
  // display inline-flex so it hugs its content width
  actionBtn: {
    display:         'inline-flex',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             '8px',
    // Width: hug(132px) — driven by content + padding 12px each side
    width:           '132px',
    height:          '40px',        // Fixed 40px
    padding:         '0 12px',      // 12px left/right; height set above
    borderRadius:    '40px',        // pill (spacing system)
    border:          'none',
    backgroundColor: '#4E61F6',
    cursor:          'pointer',
    boxSizing:       'border-box',
    flexShrink:      0,
    boxShadow:       '0 4px 12px rgba(78,97,246,0.25)',
    whiteSpace:      'nowrap',
  },
  actionBtnTxt: {
    fontSize:   '13px',
    fontWeight: '600',
    color:      '#fff',
    fontFamily: 'Urbanist, sans-serif',
    whiteSpace: 'nowrap',
  },
};

export default BatteryDropdown;