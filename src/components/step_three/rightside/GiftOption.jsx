import React, { useState } from 'react';

const Icons = {
  Settings: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  ),
  ChevronDown: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 9 6 6 6-6"/>
    </svg>
  ),
  Check: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
};

const GiftOption = ({ isActive, onClick, type = "panel" }) => {
  const [selectedIds, setSelectedIds] = useState([]);

  const incentives = [
    { id: 1,  name: 'STC Point of Sale Discount',              tag: 'Federal',      value: 6232, disabled: false },
    { id: 2,  name: 'Solar Victoria Rebate',                   tag: 'VIC',          value: 1400, disabled: false },
    { id: 3,  name: 'Solar Victoria Interest Free Loan',       tag: 'VIC',          value: 1888, disabled: false },
    { id: 4,  name: 'Solar for Business (VIC)',                tag: 'VIC Business', value: 3500, disabled: false },
    { id: 5,  name: 'Solar for Low Income (ACT)',              tag: 'ACT',          value: 2500, disabled: false },
    { id: 6,  name: 'Federal Battery Rebate',                  tag: 'Federal',      value: 0,    disabled: true, note: 'Requires battery' },
    { id: 7,  name: 'SA Battery Scheme (Concession Holder)',   tag: 'SA',           value: 0,    disabled: true, note: 'Requires battery' },
    { id: 8,  name: 'Large-Scale Generation Certificates (LGCs)', tag: 'Federal',   value: 461,  disabled: false },
    { id: 9,  name: 'Virtual Power Plant (VPP) Incentive',    tag: 'Optional',     value: 650,  disabled: true, note: 'Requires battery' },
    { id: 10, name: 'Next Generation Energy Storage (ACT)',    tag: 'ACT',          value: 2250, disabled: true, note: 'Requires battery' },
  ];

  const toggleIncentive = (e, id, isDisabled) => {
    e.stopPropagation();
    if (isDisabled) return;
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const totalSavings = incentives
    .filter(item => selectedIds.includes(item.id))
    .reduce((sum, item) => sum + item.value, 0);

  if (type === "icon") {
    return (
      <div style={{ ...iconContainerStyle, backgroundColor: isActive ? '#EEEFFF' : 'transparent' }} onClick={onClick}>
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M3.33301 9.16699V12.5003C3.33301 15.2502 3.33301 16.6251 4.18728 17.4794C5.04155 18.3337 6.41648 18.3337 9.16634 18.3337H10.833C13.5828 18.3337 14.9578 18.3337 15.8121 17.4794C16.6663 16.6251 16.6663 15.2502 16.6663 12.5003V9.16699" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M2.5 7.49967C2.5 6.8766 2.5 6.56506 2.66747 6.33301C2.77717 6.18099 2.93497 6.05475 3.125 5.96698C3.41507 5.83301 3.80448 5.83301 4.58333 5.83301H15.4167C16.1955 5.83301 16.5849 5.83301 16.875 5.96698C17.065 6.05475 17.2228 6.18099 17.3325 6.33301C17.5 6.56506 17.5 6.8766 17.5 7.49967C17.5 8.12275 17.5 8.43426 17.3325 8.66634C17.2228 8.81834 17.065 8.94459 16.875 9.03234C16.5849 9.16634 16.1955 9.16634 15.4167 9.16634H4.58333C3.80448 9.16634 3.41507 9.16634 3.125 9.03234C2.93497 8.94459 2.77717 8.81834 2.66747 8.66634C2.5 8.43426 2.5 8.12275 2.5 7.49967Z" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinejoin="round"/>
          <path d="M5 3.15508C5 2.33323 5.66624 1.66699 6.48809 1.66699H6.78572C8.56092 1.66699 10 3.10608 10 4.88128V5.83366H7.67857C6.19923 5.83366 5 4.63442 5 3.15508Z" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinejoin="round"/>
          <path d="M15 3.15508C15 2.33323 14.3338 1.66699 13.5119 1.66699H13.2142C11.4391 1.66699 10 3.10608 10 4.88128V5.83366H12.3214C13.8007 5.83366 15 4.63442 15 3.15508Z" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinejoin="round"/>
          <path d="M10 9.16699V18.3337" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
    );
  }

  return (
    /*
      Panel:
      Width:   Hug (497px)
      Height:  Hug
      Radius:  12px
      Border:  1px inside
      Padding: 10px all sides
    */
    <div style={panelContainer}>
      <style>{`
        .gift-scrollbar::-webkit-scrollbar { width: 4px; }
        .gift-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .gift-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
      `}</style>

      {/* Header */}
      <div style={headerStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <div style={settingsIconStyle}><Icons.Settings/></div>
          <div style={{ minWidth: 0 }}>
            <div style={headerTitle}>Incentives & rebates</div>
            <div style={headerSub}>
              {selectedIds.length} applied · saving{' '}
              <span style={{ color: '#4D55FF', fontWeight: '600' }}>${totalSavings.toLocaleString()}</span>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
          {selectedIds.length > 0 && <div style={badgeStyle}>{selectedIds.length}</div>}
          <div style={{ color: '#94a3b8' }}><Icons.ChevronDown/></div>
        </div>
      </div>

      {/* Scrollable list */}
      <div style={scrollableContainer} className="gift-scrollbar">
        <div style={listContainer}>
          {incentives.map((item) => {
            const isSelected = selectedIds.includes(item.id);
            return (
              /*
                Row:
                Width:  Fill (465px)
                Height: Fixed (40px)
                Padding left/right: 12px
                Gap: 12px
                Flow: Horizontal
                Justify: space-between
              */
              <div
                key={item.id}
                onClick={(e) => toggleIncentive(e, item.id, item.disabled)}
                style={{
                  ...rowStyle,
                  backgroundColor: isSelected ? '#F5F6FF' : 'transparent',
                  borderColor: isSelected ? '#4D55FF' : '#f1f5f9',
                  opacity: item.disabled ? 0.4 : 1,
                }}
              >
                <div style={rowLeftContent}>
                  <div style={{
                    ...checkboxStyle,
                    backgroundColor: isSelected ? '#4D55FF' : '#fff',
                    borderColor: isSelected ? '#4D55FF' : '#cbd5e1',
                  }}>
                    {isSelected && <Icons.Check/>}
                  </div>
                  <div style={textAndTagWrapper}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span style={itemName}>{item.name}</span>
                      <span style={{ ...tagStyle, backgroundColor: getTagColor(item.tag).bg, color: getTagColor(item.tag).text }}>
                        {item.tag}
                      </span>
                    </div>
                    {item.note && <span style={noteStyle}>{item.note}</span>}
                  </div>
                </div>
                <div style={rowRightContent}>
                  <span style={{ ...itemValue, color: isSelected ? '#10b981' : '#1e293b' }}>
                    ${item.value.toLocaleString()}
                  </span>
                  <div style={{ color: '#94a3b8', flexShrink: 0 }}><Icons.ChevronDown/></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/*
        Footer:
        Width:   Fill (477px)
        Height:  Fixed (66px)
        Radius:  16px
        Border:  1px inside
        Padding: left/right 14px
        Justify: space-between
        Flow:    Horizontal
      */}
      <div style={footerStyle}>
        <div style={{ minWidth: 0 }}>
          <div style={footerLabel}>Total Incentive Savings</div>
          <div style={footerSubLabel}>{selectedIds.length} incentive{selectedIds.length !== 1 ? 's' : ''} applied</div>
        </div>
        <div style={footerTotal}>${totalSavings.toLocaleString()}</div>
      </div>
    </div>
  );
};

const getTagColor = (tag) => {
  switch (tag) {
    case 'Federal':      return { bg: '#E8EFFF', text: '#4D55FF' };
    case 'VIC':          return { bg: '#F3E8FF', text: '#A855F7' };
    case 'VIC Business': return { bg: '#F3E8FF', text: '#A855F7' };
    case 'ACT':          return { bg: '#E0FAFF', text: '#06B6D4' };
    case 'SA':           return { bg: '#FFE4E6', text: '#FB7185' };
    case 'Optional':     return { bg: '#FFF7ED', text: '#F97316' };
    default:             return { bg: '#f1f5f9', text: '#64748b' };
  }
};

// ─── STYLES ───────────────────────────────────────────────────────────────────

const iconContainerStyle = {
  width: '44px', height: '44px',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  borderRadius: '12px', cursor: 'pointer', transition: 'all 0.2s ease',
};

// Panel: Hug(497px), padding 10px, radius 12px, border 1px
const panelContainer = {
  padding: '10px',
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  backgroundColor: '#fff',
  borderRadius: '12px',
  border: '1px solid #f1f5f9',
  width: '100%',
  boxSizing: 'border-box',
  fontFamily: 'Urbanist, sans-serif',
};

// Scrollable list area
const scrollableContainer = {
  maxHeight: '300px',
  overflowY: 'auto',
  paddingRight: '4px',
  marginRight: '-4px',
};

const headerStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '2px 0',
};

const settingsIconStyle = { color: '#334155', display: 'flex', alignItems: 'center' };

const headerTitle = {
  fontSize: '20px',
  fontWeight: '700',
  color: '#1e293b',
  fontFamily: 'Urbanist, sans-serif',
};

const headerSub = {
  fontSize: '13px',
  color: '#64748b',
  fontFamily: 'Urbanist, sans-serif',
};

const badgeStyle = {
  backgroundColor: '#5865F2', color: '#fff', fontSize: '11px', fontWeight: '600',
  width: '20px', height: '20px', borderRadius: '50%',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
};

const listContainer = { display: 'flex', flexDirection: 'column', gap: '4px' };

// Row: fill, height 40px, padding left/right 12px, gap 12px, horizontal, justify space-between
const rowStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  minHeight: '40px',
  padding: '8px 12px',
  borderRadius: '12px',
  border: '1px solid transparent',
  transition: 'all 0.2s ease',
  cursor: 'pointer',
  gap: '12px',
  boxSizing: 'border-box',
};

const rowLeftContent = {
  display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0,
};

const textAndTagWrapper = {
  display: 'flex', flexDirection: 'column', gap: '2px', flex: 1, minWidth: 0,
};

const checkboxStyle = {
  width: '20px', height: '20px', borderRadius: '6px', border: '1.5px solid',
  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
};

const itemName = {
  fontSize: '14px', fontWeight: '600', color: '#334155',
  lineHeight: '1.4', wordBreak: 'break-word',
  fontFamily: 'Urbanist, sans-serif',
};

const tagStyle = {
  fontSize: '10px', fontWeight: '700', padding: '2px 8px',
  borderRadius: '10px', whiteSpace: 'nowrap',
};

const noteStyle = {
  fontSize: '12px', color: '#94a3b8',
  fontFamily: 'Urbanist, sans-serif',
};

const rowRightContent = {
  display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0,
};

const itemValue = {
  fontSize: '15px', fontWeight: '700',
  fontFamily: 'Urbanist, sans-serif',
};

// Footer: fill, height 66px, radius 16px, border 1px, padding left/right 14px, space-between, horizontal
const footerStyle = {
  backgroundColor: '#F0FDF4',
  padding: '0 14px',
  height: '66px',
  borderRadius: '16px',
  border: '1px solid #D1FAE5',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  boxSizing: 'border-box',
};

const footerLabel = {
  color: '#059669', fontSize: '14px', fontWeight: '700',
  fontFamily: 'Urbanist, sans-serif',
};

const footerSubLabel = {
  color: '#059669', fontSize: '12px', opacity: 0.8,
  fontFamily: 'Urbanist, sans-serif',
};

const footerTotal = {
  fontSize: '26px', fontWeight: '800', color: '#059669',
  fontFamily: 'Urbanist, sans-serif',
};

export default GiftOption;