import React, { useState } from 'react';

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
      <defs>
        <clipPath id="clip0_759_37379"><rect width="14" height="14" fill="white"/></clipPath>
      </defs>
    </svg>
  ),
  Tag: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none">
      <g clipPath="url(#clip0_759_37385)">
        <path d="M7.34216 1.50883C7.12342 1.29002 6.82672 1.16706 6.51733 1.16699H2.33366C2.02424 1.16699 1.72749 1.28991 1.5087 1.5087C1.28991 1.72749 1.16699 2.02424 1.16699 2.33366V6.51733C1.16706 6.82672 1.29002 7.12342 1.50883 7.34216L6.58616 12.4195C6.85129 12.683 7.20989 12.8308 7.58366 12.8308C7.95743 12.8308 8.31603 12.683 8.58116 12.4195L12.4195 8.58116C12.683 8.31603 12.8308 7.95743 12.8308 7.58366C12.8308 7.20989 12.683 6.85129 12.4195 6.58616L7.34216 1.50883Z" stroke="#00C950" strokeWidth="1.16667" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M4.37467 4.66634C4.53576 4.66634 4.66634 4.53576 4.66634 4.37467C4.66634 4.21359 4.53576 4.08301 4.37467 4.08301C4.21359 4.08301 4.08301 4.21359 4.08301 4.37467C4.08301 4.53576 4.21359 4.66634 4.37467 4.66634Z" fill="#00C950" stroke="#00C950" strokeWidth="1.16667" strokeLinecap="round" strokeLinejoin="round"/>
      </g>
      <defs>
        <clipPath id="clip0_759_37385"><rect width="14" height="14" fill="white"/></clipPath>
      </defs>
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
      <defs>
        <clipPath id="clip0_759_37449"><rect width="16" height="16" fill="white"/></clipPath>
      </defs>
    </svg>
  ),
  ChevronDown: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9"></polyline>
    </svg>
  )
};

const CustomToggle = ({ label, icon: Icon }) => {
  const [enabled, setEnabled] = useState(false);
  return (
    <div style={toggleRow}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Icon />
        <span style={toggleLabel}>{label}</span>
      </div>
      <div 
        onClick={() => setEnabled(!enabled)}
        style={{...toggleTrack, backgroundColor: enabled ? '#4052ff' : '#e2e8f0'}}
      >
        <div style={{...toggleThumb, transform: enabled ? 'translateX(18px)' : 'translateX(0)'}} />
      </div>
    </div>
  );
};

const MovableSlider = ({ label, value, unit, min, max, onChange }) => {
  const percentage = ((value - min) / (max - min)) * 100;

  return (
    <div style={sliderContainer}>
      <div style={sliderHeader}>
        <span style={sliderLabel}>{label}</span>
        <span style={sliderValue}>{value} {unit}</span>
      </div>
      <div style={trackBase}>
        <input 
          type="range"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          style={rangeInputStyle}
        />
        <div style={{...trackFill, width: `${percentage}%`}} />
        <div style={{...thumbStyle, left: `calc(${percentage}% - 9px)`}} />
      </div>
    </div>
  );
};

const Dropdown = ({ onClose }) => {
  const [rowSpacing, setRowSpacing] = useState(8);
  const [colSpacing, setColSpacing] = useState(4);
  const [azimuth, setAzimuth] = useState(-5);
  const [pitch, setPitch] = useState(20);

  return (
    <div style={dropdownWrapper}>
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }
        .custom-scrollbar { scrollbar-width: thin; scrollbar-color: #e2e8f0 transparent; }
      `}</style>
      
      <div style={metricsBar}>
        <div style={metricItem}><Icons.Grid /> <span style={metricText}>6.40 kW</span></div>
        <div style={metricDivider} />
        <div style={metricItem}><Icons.Energy /> <span style={metricText}>138%</span></div>
        <div style={metricDivider} />
        <div style={metricItem}><Icons.Tag /> <span style={metricText}>8832</span></div>
      </div>

      <div style={scrollArea} className="custom-scrollbar">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '20px' }}>
          
          {[1, 2].map((i) => (
            <div key={i} style={arrayCard}>
              <div style={arrayHeader}>
                <div style={iconBox}><Icons.ArrayIcon /></div>
                <div style={{ flex: 1 }}>
                  <div style={arrayTitle}>Main Array {i} <span style={activeBadge}>Active</span></div>
                  <div style={arraySubtitle}>16 Modules · 400W</div>
                </div>
              </div>
              <div style={selectBox}>
                <span>Trina Vertex S+ 440W</span>
                <Icons.ChevronDown />
              </div>
              <CustomToggle label="Optimizers" icon={Icons.Energy} />
            </div>
          ))}

          <button style={addArrayBtn}>
            <Icons.Add /> Add New Array
          </button>

          <div style={sectionDivider}>
            <span style={sectionTitle}>Customization</span>
          </div>
          
          <MovableSlider label="Row Spacing" value={rowSpacing} unit="cm" min={0} max={50} onChange={setRowSpacing} />
          <MovableSlider label="Column Spacing" value={colSpacing} unit="cm" min={0} max={50} onChange={setColSpacing} />
          <MovableSlider label="Roof Azimuth" value={azimuth} unit="°" min={-180} max={180} onChange={setAzimuth} />
          <MovableSlider label="Roof Pitch" value={pitch} unit="°" min={0} max={90} onChange={setPitch} />
        </div>
      </div>
    </div>
  );
};

const dropdownWrapper = {
  backgroundColor: '#fff',
  borderRadius: '20px',
  width: '324px',
  height: '580px',
  boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
  display: 'flex',
  flexDirection: 'column',
  padding: '16px 12px 12px 12px',
  position: 'absolute',
  top: '-4px',
  left: '0px',
  zIndex: 5000,
  pointerEvents: 'auto',
  overflow: 'hidden',
  border: '1px solid #f1f5f9'
};

const metricsBar = {
  display: 'flex',
  justifyContent: 'space-around',
  alignItems: 'center',
  backgroundColor: '#f8fafc',
  borderRadius: '14px',
  padding: '12px',
  marginBottom: '16px',
  border: '1px solid #f1f5f9',
  flexShrink: 0
};

const scrollArea = {
  flex: 1,
  overflowY: 'auto',
  paddingRight: '4px',
};

const metricItem = { display: 'flex', alignItems: 'center', gap: '8px' };
const metricText = { fontSize: '12px', fontWeight: '800', color: '#1e293b', fontFamily: 'sans-serif' };
const metricDivider = { width: '1px', height: '16px', backgroundColor: '#e2e8f0' };

const arrayCard = {
  backgroundColor: '#fff',
  border: '1px solid #f1f5f9',
  borderRadius: '16px',
  padding: '14px',
  display: 'flex',
  flexDirection: 'column',
  gap: '12px'
};

const arrayHeader = { display: 'flex', gap: '12px', alignItems: 'center' };
const iconBox = { 
  width: '44px', height: '44px', backgroundColor: '#eff6ff', 
  borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' 
};

const arrayTitle = { fontSize: '14px', fontWeight: '600', color: '#1e293b', display: 'flex', justifyContent: 'space-between', alignItems: 'center' };
const activeBadge = { backgroundColor: '#f1f5f9', color: '#64748b', padding: '4px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '500' };
const arraySubtitle = { fontSize: '12px', color: '#94a3b8' };

const selectBox = {
  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
  padding: '12px 14px', border: '1px solid #f1f5f9', borderRadius: '12px',
  fontSize: '13px', color: '#475569', cursor: 'pointer', backgroundColor: '#fff'
};

const toggleRow = { display: 'flex', justifyContent: 'space-between', alignItems: 'center' };
const toggleLabel = { fontSize: '13px', fontWeight: '600', color: '#475569' };
const toggleTrack = { width: '38px', height: '20px', borderRadius: '20px', position: 'relative', cursor: 'pointer', transition: '0.3s' };
const toggleThumb = { width: '16px', height: '16px', backgroundColor: '#fff', borderRadius: '50%', position: 'absolute', top: '2px', left: '2px', transition: '0.3s' };

const addArrayBtn = {
  width: '100%', padding: '14px', borderRadius: '14px', border: 'none',
  backgroundColor: '#f8fafc', color: '#64748b', fontSize: '13px', fontWeight: '600',
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer'
};

const sectionDivider = { borderBottom: '1px solid #f1f5f9', paddingBottom: '8px', marginBottom: '4px' };
const sectionTitle = { fontSize: '14px', fontWeight: '600', color: '#1e293b' };

const sliderContainer = { display: 'flex', flexDirection: 'column', gap: '10px' };
const sliderHeader = { display: 'flex', justifyContent: 'space-between', alignItems: 'center' };
const sliderLabel = { fontSize: '12px', color: '#64748b', fontWeight: '500' };
const sliderValue = { backgroundColor: '#f1f5f9', color: '#1e293b', padding: '2px 8px', borderRadius: '6px', fontSize: '12px', fontWeight: '700' };

const trackBase = { width: '100%', height: '6px', backgroundColor: '#f1f5f9', borderRadius: '10px', position: 'relative', marginTop: '4px' };
const trackFill = { height: '100%', backgroundColor: '#4052ff', borderRadius: '10px', position: 'absolute', top: 0, left: 0 };
const thumbStyle = { 
  width: '18px', height: '18px', backgroundColor: '#fff', border: '2px solid #4052ff',
  borderRadius: '50%', position: 'absolute', top: '-6px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', zIndex: 1, pointerEvents: 'none'
};

const rangeInputStyle = {
  position: 'absolute',
  top: 0,
  left: 0,
  width: '100%',
  height: '100%',
  opacity: 0,
  cursor: 'pointer',
  zIndex: 2,
  margin: 0
};

const footerContext = { marginTop: '16px', textAlign: 'center' };
const footerDivider = { height: '1px', backgroundColor: '#f1f5f9', width: '100%', marginBottom: '16px' };
const footerText = { fontSize: '11px', color: '#94a3b8', lineHeight: '1.5', padding: '0 10px' };

export default Dropdown;