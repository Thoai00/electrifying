import React from 'react';

const Icons = {
  Add: ({ active }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M4 8H8M12 8H8M8 8V4M8 8V12"
        stroke={active ? "#2D3748" : "#9EA2AE"}
        strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  Auto: ({ active }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M4.66797 1.33301V14.6663" stroke={active ? "#2D3748" : "#9EA2AE"} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M11.332 1.33301V14.6663" stroke={active ? "#2D3748" : "#9EA2AE"} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M14.6654 4.66699H1.33203" stroke={active ? "#2D3748" : "#9EA2AE"} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M14.6654 11.333H1.33203" stroke={active ? "#2D3748" : "#9EA2AE"} strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  Rotate: ({ active }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M2.64648 9.87461L3.07937 9.61248C3.45334 9.39748 3.74754 9.06774 3.9184 8.67228L5.53541 4.92894C5.59372 4.79396 5.6737 4.6814 5.77041 4.58876C6.19796 4.17918 6.9369 4.35264 7.29584 4.82305C7.9585 5.6916 7.06837 6.51399 7.25644 7.23821L12.426 4.33524C13.6285 3.68712 14.667 5.40898 13.4718 6.2044L10.4118 7.90461C11.0011 8.67328 12.4954 12.4017 10.5804 13.5388C10.4716 13.6034 10.351 13.6464 10.2299 13.6838C10.152 13.7078 10.0741 13.732 9.99684 13.7561C9.39577 13.9435 8.25917 14.1791 7.48037 14.1113C6.66964 14.4406 6.1616 14.4724 5.53543 14.8324"
        stroke={active ? "#2D3748" : "#9EA2AE"} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M9.76523 3.1474C9.50036 3.41168 8.34816 3.33544 7.92316 3.28237M9.76523 3.1474C10.0301 2.8831 10.0377 1.59249 9.9845 1.16838M9.76523 3.1474C9.0839 1.96621 6.37492 0.0820666 3.68676 1.96621C2.38774 2.8767 2.20444 3.45048 1.99902 3.83488"
        stroke={active ? "#2D3748" : "#9EA2AE"} strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  Copy: ({ active }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M6 10C6 8.1144 6 7.1716 6.58579 6.58579C7.1716 6 8.1144 6 10 6H10.6667C12.5523 6 13.4951 6 14.0809 6.58579C14.6667 7.1716 14.6667 8.1144 14.6667 10V10.6667C14.6667 12.5523 14.6667 13.4951 14.0809 14.0809C13.4951 14.6667 12.5523 14.6667 10.6667 14.6667H10C8.1144 14.6667 7.1716 14.6667 6.58579 14.0809C6 13.4951 6 12.5523 6 10.6667V10Z"
        stroke={active ? "#2D3748" : "#9EA2AE"} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M11.3329 5.99967C11.3313 4.02828 11.3015 3.00715 10.7277 2.30796C10.6169 2.17293 10.4931 2.04913 10.3581 1.93831C9.62047 1.33301 8.52467 1.33301 6.33301 1.33301C4.14135 1.33301 3.04553 1.33301 2.30796 1.93831C2.17293 2.04912 2.04913 2.17293 1.93831 2.30796C1.33301 3.04553 1.33301 4.14135 1.33301 6.33301C1.33301 8.52467 1.33301 9.62047 1.93831 10.3581C2.04912 10.4931 2.17293 10.6169 2.30796 10.7277C3.00715 11.3015 4.02828 11.3313 5.99967 11.3329"
        stroke={active ? "#2D3748" : "#9EA2AE"} strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  Delete: ({ active }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M13 3.66699L12.5869 10.3504C12.4813 12.0579 12.4285 12.9117 12.0005 13.5256C11.7889 13.8291 11.5165 14.0852 11.2005 14.2777C10.5614 14.667 9.706 14.667 7.99513 14.667C6.28208 14.667 5.42553 14.667 4.78603 14.2769C4.46987 14.0841 4.19733 13.8275 3.98579 13.5235C3.55792 12.9087 3.5063 12.0537 3.40307 10.3438L3 3.66699"
        stroke={active ? "#2D3748" : "#9EA2AE"} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M2 3.66634H14M10.7038 3.66634L10.2487 2.72749C9.9464 2.10385 9.7952 1.79202 9.53447 1.59755C9.47667 1.55441 9.4154 1.51603 9.35133 1.48281C9.0626 1.33301 8.71607 1.33301 8.023 1.33301C7.31253 1.33301 6.95733 1.33301 6.66379 1.48909C6.59873 1.52368 6.53665 1.56361 6.47819 1.60845C6.21443 1.81081 6.06709 2.13404 5.77241 2.78051L5.36861 3.66634"
        stroke={active ? "#2D3748" : "#9EA2AE"} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M6.33301 11V7" stroke={active ? "#2D3748" : "#9EA2AE"} strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M9.66699 11V7" stroke={active ? "#2D3748" : "#9EA2AE"} strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  Align: ({ active }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="8" r="6.5" stroke={active ? "#4E61F6" : "#9EA2AE"} strokeWidth="1.3"/>
      <path d="M8 2V4M8 12V14M2 8H4M12 8H14" stroke={active ? "#4E61F6" : "#9EA2AE"} strokeWidth="1.3" strokeLinecap="round"/>
      <path d="M8 5.5L9.5 10.5L8 9L6.5 10.5L8 5.5Z" fill={active ? "#4E61F6" : "#9EA2AE"}/>
    </svg>
  ),
};

const Toggle = ({ on }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="52" height="28" viewBox="0 0 52 28" fill="none">
    <rect width="52" height="28" rx="14" fill={on ? "#4E61F6" : "#CBD5E1"} />
    <circle cx={on ? 38 : 14} cy="14" r="11" fill="white" />
  </svg>
);

const ACTION_BUTTONS = [
  { id: 'Add',    label: 'Add Panel'     },
  { id: 'Auto',   label: 'Auto Place'    },
  { id: 'Rotate', label: 'Rotate'        },
  { id: 'Copy',   label: 'Copy'          },
  { id: 'Delete', label: 'Delete'        },
];

const MapToolbar = ({
  panelCount,
  activeAction,
  setActiveAction,
  handleAddPanel,
  handleAutoPlace,
  handleDeletePanel,
  handleRotatePanel,
  handleCopyPanel,
  handleAlignToRoof,
  roofAzimuth,
  isEfficiencyOn,
  setIsEfficiencyOn,
  isSpacingOn,
  setIsSpacingOn,
  setIsHoveringUI,
  hasSidePanelOpen,
}) => {
  const handleClick = (id) => {
    if (id === 'Add')    return handleAddPanel?.();
    if (id === 'Auto')   return handleAutoPlace?.();
    if (id === 'Delete') return handleDeletePanel?.();
    if (id === 'Rotate') return handleRotatePanel?.();
    if (id === 'Copy')   return handleCopyPanel?.();
    setActiveAction(id);
  };

  const azimuthLabel = (() => {
    if (roofAzimuth == null || isNaN(Number(roofAzimuth))) return null;
    const n = ((Number(roofAzimuth) % 360) + 360) % 360;
    const dirs = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
    const dir = dirs[Math.round(n / 22.5) % 16];
    return `${Math.round(n)}° ${dir}`;
  })();

  return (
    // ── FIX: bottom fixed at 20px always — does not shift when panels are open.
    // LeftSide/RightSide use z-index 5500 so they naturally appear ON TOP of
    // the toolbar (z-index 5000) when expanded. No bottom offset needed.
    <div style={positionerStyle}>
      <div
        style={toolbarStyle}
        onMouseEnter={() => setIsHoveringUI(true)}
        onMouseLeave={() => setIsHoveringUI(false)}
      >
        {/* Layout info */}
        <div style={layoutSection}>
          <span style={labelStyle}>Layout</span>
          <span style={panelCountStyle}>{panelCount} Panels</span>
        </div>

        <div style={dividerStyle} />

        {/* Action buttons */}
        <div style={actionGroupStyle}>
          {ACTION_BUTTONS.map(({ id, label }) => {
            const isActive = activeAction === id;
            const IconComp = Icons[id];
            return (
              <div
                key={id}
                style={isActive ? btnActive : btnBase}
                onClick={() => handleClick(id)}
              >
                <IconComp active={isActive} />
                <span style={isActive ? btnLabelActive : btnLabelBase}>{label}</span>
              </div>
            );
          })}
        </div>

        <div style={dividerStyle} />

        {/* Roof angle info + align button */}
        <div style={roofAngleSection}>
          {azimuthLabel ? (
            <>
              <div style={roofAngleInfo}>
                <span style={labelStyle}>Roof Facing</span>
                <span style={roofAngleBadge}>{azimuthLabel}</span>
              </div>
              <div
                style={alignBtn}
                onClick={() => handleAlignToRoof?.()}
                title="Snap selected panel(s) to roof orientation"
              >
                <Icons.Align active={false} />
                <span style={alignBtnLabel}>Align to Roof</span>
              </div>
            </>
          ) : (
            <div style={roofAngleInfo}>
              <span style={labelStyle}>Roof Facing</span>
              <span style={{ ...roofAngleBadge, background: '#F1F5F9', color: '#94A3B8' }}>Not set</span>
            </div>
          )}
        </div>

        <div style={dividerStyle} />

        {/* Efficiency toggle */}
        <div style={toggleGroup} onClick={() => setIsEfficiencyOn(!isEfficiencyOn)}>
          <span style={toggleLabelStyle}>Efficiency</span>
          <Toggle on={isEfficiencyOn} />
        </div>

        {/* Spacing toggle */}
        <div style={{ ...toggleGroup, paddingLeft: '16px' }} onClick={() => setIsSpacingOn(!isSpacingOn)}>
          <span style={toggleLabelStyle}>Spacing</span>
          <Toggle on={isSpacingOn} />
        </div>
      </div>
    </div>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const positionerStyle = {
  position: 'absolute',
  bottom: '20px',
  left: 0,
  right: 0,
  zIndex: 5000,
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  pointerEvents: 'none',
};

const toolbarStyle = {
  pointerEvents: 'auto',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0px',
  padding: '8px 24px',
  borderRadius: '12px',
  border: '1px solid rgba(226, 232, 240, 0.80)',
  background: '#FFF',
  boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
  cursor: 'default',
  fontFamily: 'Urbanist, sans-serif',
  whiteSpace: 'nowrap',
};

const layoutSection = {
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  gap: '1px',
  paddingRight: '24px',
};

const labelStyle = {
  color: '#90A1B9',
  fontFamily: 'Urbanist, sans-serif',
  fontSize: '10px',
  fontWeight: 700,
  lineHeight: '15px',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
};

const panelCountStyle = {
  color: '#2D3748',
  fontFamily: 'Urbanist, sans-serif',
  fontSize: '14px',
  fontWeight: 700,
  lineHeight: '20px',
};

const dividerStyle = {
  width: '1px',
  height: '36px',
  backgroundColor: '#E2E8F0',
  flexShrink: 0,
};

const actionGroupStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '4px',
  padding: '0 20px',
};

const btnBase = {
  display: 'flex',
  padding: '8px 12px',
  flexDirection: 'column',
  justifyContent: 'center',
  alignItems: 'center',
  gap: '5px',
  borderRadius: '10px',
  cursor: 'pointer',
  transition: 'background 0.15s',
  minWidth: '80px',
};

const btnActive = {
  ...btnBase,
  background: '#E6F4FF',
  boxShadow: '0 1px 2px -1px rgba(0,0,0,0.10), 0 1px 3px 0 rgba(0,0,0,0.10)',
};

const btnLabelBase = {
  color: '#9EA2AE',
  fontFamily: 'Urbanist, sans-serif',
  fontSize: '11px',
  fontWeight: 500,
  lineHeight: '14px',
  textAlign: 'center',
};

const btnLabelActive = {
  ...btnLabelBase,
  color: '#2D3748',
  fontWeight: 600,
};

const roofAngleSection = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  padding: '0 20px',
};

const roofAngleInfo = {
  display: 'flex',
  flexDirection: 'column',
  gap: '2px',
  minWidth: '72px',
};

const roofAngleBadge = {
  background: 'linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%)',
  color: '#4E61F6',
  fontFamily: 'Urbanist, sans-serif',
  fontSize: '13px',
  fontWeight: 800,
  padding: '2px 8px',
  borderRadius: '6px',
  letterSpacing: '0.3px',
  display: 'inline-block',
};

const alignBtn = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '5px',
  padding: '8px 12px',
  borderRadius: '10px',
  cursor: 'pointer',
  background: 'transparent',
  transition: 'background 0.15s',
  minWidth: '72px',
  border: '1px dashed #CBD5E1',
};

const alignBtnLabel = {
  color: '#64748B',
  fontFamily: 'Urbanist, sans-serif',
  fontSize: '11px',
  fontWeight: 600,
  lineHeight: '14px',
  textAlign: 'center',
};

const toggleGroup = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  cursor: 'pointer',
  flexShrink: 0,
  paddingLeft: '24px',
};

const toggleLabelStyle = {
  color: '#90A1B9',
  fontFamily: 'Urbanist, sans-serif',
  fontSize: '10px',
  fontWeight: 700,
  lineHeight: '15px',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
};


export default MapToolbar;