import React from 'react';

/**
 * UpperProgressBar
 *
 * Shows 4 phase groups regardless of how many internal steps there are:
 *   Group 1 "Customer & Site"  → steps 1-3
 *   Group 2 "Roof & Design"    → steps 4-5
 *   Group 3 "System Config"    → steps 6-8
 *   Group 4 "Financials"       → step  9
 */

const GROUPS = [
  {
    id: 1,
    label: 'Customer & Site',
    steps: [1, 2, 3],
    icon: (color) => (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M4.385 10.321C3.442 10.882 0.969 12.029 2.475 13.464C3.211 14.165 4.03 14.666 5.061 14.666H10.94C11.97 14.666 12.789 14.165 13.525 13.464C15.031 12.029 12.558 10.882 11.615 10.321C9.403 9.004 6.597 9.004 4.385 10.321Z" stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M11 4.333C11 5.99 9.657 7.333 8 7.333C6.343 7.333 5 5.99 5 4.333C5 2.676 6.343 1.333 8 1.333C9.657 1.333 11 2.676 11 4.333Z" stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    id: 2,
    label: 'Roof & Design',
    steps: [4, 5],
    icon: (color) => (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="8" cy="8" r="2.667" stroke={color} strokeWidth="1.2" strokeLinecap="round"/>
        <path d="M8 2V1M8 15v-1M2 8H1M15 8h-1M3.757 3.757l-.707-.707M13.657 13.657l-.707-.707M3.757 12.243l-.707.707M13.657 2.343l-.707.707" stroke={color} strokeWidth="1.2" strokeLinecap="round"/>
      </svg>
    ),
  },
  {
    id: 3,
    label: 'System Config',
    steps: [6, 7, 8],
    icon: (color) => (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M8 10a2 2 0 100-4 2 2 0 000 4z" stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M13.333 8a5.333 5.333 0 01-.053.733l1.587 1.24-1.334 2.307-1.946-.654a5.32 5.32 0 01-1.267.733l-.32 2.041H8l-.32-2.04a5.32 5.32 0 01-1.267-.734l-1.946.654L3.133 9.973l1.587-1.24A5.333 5.333 0 014.667 8c0-.247.018-.491.053-.733L3.133 6.027l1.334-2.307 1.946.654a5.32 5.32 0 011.267-.733L8 1.6h1.333l.32 2.04a5.32 5.32 0 011.267.734l1.946-.654 1.334 2.307-1.587 1.24c.035.242.053.486.053.733z" stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    id: 4,
    label: 'Financials',
    steps: [9],
    icon: (color) => (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M8 1.333v1.334M8 13.333v1.334" stroke={color} strokeWidth="1.2" strokeLinecap="round"/>
        <path d="M11.333 4.889C11.333 3.845 9.84 3 8 3S4.667 3.845 4.667 4.889c0 1.044.889 1.778 3.333 1.778 2.444 0 3.333.889 3.333 2.222S10.187 11 8 11s-3.333-.845-3.333-1.889" stroke={color} strokeWidth="1.2" strokeLinecap="round"/>
      </svg>
    ),
  },
];

const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
    <circle cx="8" cy="8" r="7" stroke="#22C55E" strokeWidth="1.3"/>
    <path d="M5 8l2.3 2.3L11 5.5" stroke="#22C55E" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const UpperProgressBar = ({ currentStep = 1, onClose, onSaveDraft }) => {

  const activeGroup = GROUPS.find(g => g.steps.includes(currentStep)) ?? GROUPS[0];
  const activeGroupId = activeGroup.id;

  return (
    <div style={wrapStyle}>
      {/* ── Navigation row ── */}
      <div style={rowStyle}>

        {/* LEFT: close + project title */}
        <div style={leftStyle}>
          <button onClick={onClose} style={closeBtnStyle}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M18 6L6 18" stroke="#90A1B9" strokeWidth="2" strokeLinecap="round"/>
              <path d="M6 6L18 18" stroke="#90A1B9" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </button>
          <div>
            <div style={titleStyle}>New Solar Project</div>
            <div style={subTitleStyle}>
              <span style={{ color: '#718096', fontSize: '12px', fontFamily: 'Urbanist, sans-serif' }}>{activeGroup.label}</span>
              <span style={dotStyle}/>
              <span style={{ color: '#718096', fontSize: '12px', fontFamily: 'Urbanist, sans-serif' }}>Step {currentStep}</span>
            </div>
          </div>
        </div>

        {/* CENTER: 4-group pill nav */}
        <nav style={navStyle}>
          {GROUPS.map((group, idx) => {
            const isActive = group.id === activeGroupId;
            const isDone   = group.id < activeGroupId;
            const iconColor = isActive ? '#FFFFFF' : isDone ? '#22C55E' : '#718096';

            return (
              <React.Fragment key={group.id}>
                <div style={isActive ? activeItemStyle : isDone ? doneItemStyle : idleItemStyle}>
                  {isDone ? <CheckIcon /> : group.icon(iconColor)}
                  <span style={isActive ? activeTxtStyle : isDone ? doneTxtStyle : idleTxtStyle}>
                    {group.label}
                  </span>
                </div>

                {idx < GROUPS.length - 1 && (
                  <div style={{ ...connStyle, background: isDone ? '#22C55E' : '#E2E8F0' }} />
                )}
              </React.Fragment>
            );
          })}
        </nav>

        {/* RIGHT: save draft */}
        <div style={rightStyle}>
          <button onClick={onSaveDraft} style={saveBtnStyle}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M8 18L11 21L16 16" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M20 17.607C21.494 17.022 23 15.689 23 13c0-4-3.333-5-5-5 0-2 0-6-6-6S6 6 6 8C4.333 8 1 9 1 13c0 2.689 1.506 4.022 3 4.607" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span style={{ color: '#FFF', fontFamily: 'Urbanist, sans-serif', fontSize: '13px', fontWeight: '600' }}>Save Draft</span>
          </button>
        </div>

      </div>

      {/* ── Thin accent line ── */}
      <div style={accentLineStyle}/>
    </div>
  );
};

// ── Styles ──────────────────────────────────────────────────────────────────

const wrapStyle = {
  width: '100%', background: '#FFFFFF',
  boxShadow: '0 1px 0 0 rgba(45,55,72,0.06)',
  boxSizing: 'border-box',
};

const rowStyle = {
  display: 'flex', height: '72px', padding: '0 32px',
  alignItems: 'center', justifyContent: 'space-between',
};

const leftStyle  = { display: 'flex', alignItems: 'center', gap: '16px', minWidth: '180px' };
const rightStyle = { display: 'flex', alignItems: 'center', minWidth: '140px', justifyContent: 'flex-end' };

const closeBtnStyle = {
  background: 'none', border: 'none', cursor: 'pointer', padding: 0,
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  width: 32, height: 32, borderRadius: 8,
};

const titleStyle = {
  margin: 0, fontFamily: 'Urbanist, sans-serif', fontSize: '14px',
  fontWeight: '700', color: '#222F43', lineHeight: 1.3,
};

const subTitleStyle = { display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' };

const dotStyle = {
  width: '3px', height: '3px', borderRadius: '50%',
  background: '#4E61F6', display: 'inline-block', flexShrink: 0,
};

/* Nav pill container */
const navStyle = {
  display: 'flex', alignItems: 'center',
  height: '46px', padding: '4px 6px',
  borderRadius: '100px',
  border: '1px solid rgba(45,55,72,0.08)',
  background: 'rgba(247,250,252,0.60)',
  gap: '2px',
  boxSizing: 'border-box',
};

/* Shared base for items */
const baseItemStyle = {
  display: 'flex', alignItems: 'center', gap: '7px',
  height: '38px', padding: '0 16px',
  borderRadius: '100px', boxSizing: 'border-box',
  whiteSpace: 'nowrap',
};

const activeItemStyle = {
  ...baseItemStyle,
  background: '#131927',
  boxShadow: '0 1px 4px rgba(0,0,0,0.18)',
};

const doneItemStyle = {
  ...baseItemStyle,
  background: 'rgba(34,197,94,0.07)',
};

const idleItemStyle = {
  ...baseItemStyle,
  background: 'transparent',
};

const activeTxtStyle = {
  fontFamily: 'Urbanist, sans-serif', fontSize: '13px',
  fontWeight: '600', color: '#FFFFFF',
};

const doneTxtStyle = {
  fontFamily: 'Urbanist, sans-serif', fontSize: '13px',
  fontWeight: '600', color: '#22C55E',
};

const idleTxtStyle = {
  fontFamily: 'Urbanist, sans-serif', fontSize: '13px',
  fontWeight: '500', color: '#90A1B9',
};

const connStyle = {
  width: '24px', height: '1.5px', borderRadius: '100px',
  flexShrink: 0, transition: 'background 0.3s',
};

const saveBtnStyle = {
  display: 'flex', height: '38px', padding: '0 18px',
  alignItems: 'center', gap: '7px',
  borderRadius: '10px', background: '#4E61F6',
  border: 'none', cursor: 'pointer',
};

const accentLineStyle = {
  width: '100%', height: '2px', background: '#F1F5F9',
};

export default UpperProgressBar;
