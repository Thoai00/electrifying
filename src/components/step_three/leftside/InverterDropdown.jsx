import React from 'react';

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
  Add: ({ color = 'white' }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path d="M12.001 5V19.002" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M19.002 12H5" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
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
const InverterDropdown = ({
  mppts = [],
  activeMpptId,
  addStringMode,
  visualStringing,
  setVisualStringing,
  onAddMppt,
  onSelectMppt,
  onDeleteMppt,
  onAddString,
  onDoneString,
}) => {
  return (
    /*
      Wrapper:
      Position: absolute, top 12px, left 10px
      Width:    322px (Fixed)
      Height:   hug
      Radius:   12px
      Padding:  10px
      Gap:      12px
    */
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
          onClick={() => setVisualStringing?.(v => !v)}
          style={{ ...S.toggleTrack, backgroundColor: visualStringing ? '#4E61F6' : '#E2E8F0' }}
        >
          <div style={{ ...S.toggleThumb, transform: visualStringing ? 'translateX(20px)' : 'translateX(0)' }} />
        </div>
      </div>

      {/* Auto-String Panels — fill, height 44px, pill, border 1px */}
      <button style={S.autoStringBtn}>
        <Icons.Refresh />
        <span style={S.autoStringTxt}>Auto-String Panels</span>
      </button>

      {/* Helper text */}
      <p style={S.helperText}>Automatically assign panels to 2 MPPTs</p>

      {/* Existing MPPT strings — swatch + label + string/panel counts,
          click a row to target it for the next "Add String", × to delete */}
      {mppts.length > 0 && (
        <div style={S.mpptList}>
          {mppts.map(m => {
            const isSelected = m.id === activeMpptId;
            return (
              <div
                key={m.id}
                style={{ ...S.mpptRow, ...(isSelected ? S.mpptRowActive : null) }}
                onClick={() => onSelectMppt?.(m.id)}
              >
                <div style={S.mpptRowHead}>
                  <span style={{ ...S.mpptSwatch, background: m.color }} />
                  <span style={S.mpptLabel}>{m.label}</span>
                  <span style={S.mpptBadge}>
                    {String(m.stringCount ?? 0).padStart(2, '0')} String{(m.stringCount ?? 0) === 1 ? '' : 's'}
                  </span>
                  <span
                    style={S.mpptDelete}
                    onClick={e => { e.stopPropagation(); onDeleteMppt?.(m.id); }}
                    title="Delete MPPT"
                  >
                    ×
                  </span>
                </div>
                <span style={S.mpptSubtext}>{m.panelCount ?? 0} panel{(m.panelCount ?? 0) === 1 ? '' : 's'} wired</span>
              </div>
            );
          })}
        </div>
      )}

      {addStringMode ? (
        <div style={S.btnContainer}>
          <button style={{ ...S.actionBtn, background: '#334155', width: '100%' }} onClick={onDoneString}>
            <span style={S.actionBtnTxt}>Done Wiring String</span>
          </button>
        </div>
      ) : (
        <div style={{ ...S.btnContainer, flexDirection: 'row', gap: '10px' }}>
          <button style={S.actionBtn} onClick={() => onAddString?.()}>
            <Icons.Add />
            <span style={S.actionBtnTxt}>Add String</span>
          </button>
          <button style={{ ...S.actionBtn, background: '#fff', border: '1px solid #E2E8F0' }} onClick={onAddMppt}>
            <Icons.Add color="#334155" />
            <span style={{ ...S.actionBtnTxt, color: '#334155' }}>Add MPPT</span>
          </button>
        </div>
      )}

    </div>
  );
};

// ─── STYLES ───────────────────────────────────────────────────────────────────
const S = {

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

  mpptList: {
    width:         '100%',
    display:       'flex',
    flexDirection: 'column',
    gap:           '6px',
  },
  mpptRow: {
    display:         'flex',
    flexDirection:   'column',
    gap:             '4px',
    width:           '100%',
    padding:         '10px 10px',
    borderRadius:    '10px',
    border:          '1px solid #F1F5F9',
    backgroundColor: '#FAFBFF',
    cursor:          'pointer',
    boxSizing:       'border-box',
  },
  mpptRowActive: {
    borderColor:     '#4E61F6',
    backgroundColor: '#EEF2FF',
  },
  mpptRowHead: {
    display:    'flex',
    alignItems: 'center',
    gap:        '8px',
    width:      '100%',
  },
  mpptSwatch: {
    width:        '10px',
    height:       '10px',
    borderRadius: '50%',
    flexShrink:   0,
  },
  mpptLabel: {
    flex:       1,
    fontSize:   '13px',
    fontWeight: '600',
    color:      '#334155',
    fontFamily: 'Urbanist, sans-serif',
  },
  mpptBadge: {
    fontSize:     '10px',
    fontWeight:   '700',
    color:        '#fff',
    backgroundColor: '#334155',
    padding:      '3px 8px',
    borderRadius: '20px',
    fontFamily:   'Urbanist, sans-serif',
    whiteSpace:   'nowrap',
  },
  mpptSubtext: {
    fontSize:   '11px',
    fontWeight: '500',
    color:      '#94A3B8',
    fontFamily: 'Urbanist, sans-serif',
    paddingLeft: '18px',
  },
  mpptDelete: {
    fontSize:   '16px',
    lineHeight: '16px',
    color:      '#94A3B8',
    cursor:     'pointer',
    padding:    '0 2px',
  },

  // Button container — fill, radius 12px, border-bottom 1px
  // padding 17px, alignItems flex-start so button stays hug width
  btnContainer: {
    width:           '100%',
    borderRadius:    '12px',
    borderBottom:    '1px solid #F1F5F9',
    padding:         '17px',
    display:         'flex',
    flexDirection:   'column',
    alignItems:      'flex-start',
    gap:             '16px',
    boxSizing:       'border-box',
    backgroundColor: '#FFFFFF',
    flexShrink:      0,
  },

  // Action button — width 132px (hug), height 40px, padding 0 12px
  // radius pill(40px), bg #4E61F6, left-aligned
  actionBtn: {
    display:         'inline-flex',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             '8px',
    width:           '132px',
    height:          '40px',
    padding:         '0 12px',
    borderRadius:    '40px',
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

export default InverterDropdown;