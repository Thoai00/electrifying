import React from 'react';

const MenuOption = ({ isActive, onClick, type = "panel" }) => {
  if (type === "icon") {
    return (
      <div 
        style={{
          width: '44px',
          height: '44px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '12px',
          cursor: 'pointer',
          transition: 'all 0.2s ease',
          backgroundColor: isActive ? '#EEEFFF' : 'transparent',
        }}
        onClick={onClick}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M2.08301 9.99967C2.08301 6.26772 2.08301 4.40175 3.24237 3.24237C4.40175 2.08301 6.26772 2.08301 9.99967 2.08301C13.7316 2.08301 15.5976 2.08301 16.757 3.24237C17.9163 4.40175 17.9163 6.26772 17.9163 9.99967C17.9163 13.7316 17.9163 15.5976 16.757 16.757C15.5976 17.9163 13.7316 17.9163 9.99967 17.9163C6.26772 17.9163 4.40175 17.9163 3.24237 16.757C2.08301 15.5976 2.08301 13.7316 2.08301 9.99967Z" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25"/>
          <path d="M9.16699 5.83301H14.167" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round"/>
          <path d="M5.83301 5.83301H6.66634" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round"/>
          <path d="M5.83301 10H6.66634" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round"/>
          <path d="M5.83301 14.167H6.66634" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round"/>
          <path d="M9.16699 10H14.167" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round"/>
          <path d="M9.16699 14.167H14.167" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round"/>
        </svg>
      </div>
    );
  }

  return (
    <div style={scrollWrapper}>
      <style>{`
        .custom-scroll::-webkit-scrollbar { width: 6px; }
        .custom-scroll::-webkit-scrollbar-track { background: transparent; }
        .custom-scroll::-webkit-scrollbar-thumb { background: #E2E8F0; border-radius: 10px; }
        .custom-scroll::-webkit-scrollbar-thumb:hover { background: #CBD5E1; }
      `}</style>
      
      <div className="custom-scroll" style={panelContainer}>
        {/* Header Section */}
        <div style={headerStyle}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
          <span style={titleStyle}>System details</span>
        </div>

        {/* Hero Metric */}
        <div>
          <div style={{ fontSize: '48px', fontWeight: '500', color: '#5865F2', marginBottom: '4px' }}>
            6.40 <span style={{ fontSize: '18px', color: '#1e293b' }}>kWp</span>
          </div>
          <div style={{ color: '#64748b', fontSize: '14px', marginBottom: '16px' }}>16 × 400W REC · Flush mount</div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <div style={{ background: '#EEF2FF', color: '#5865F2', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              ⚡ SolarEdge SE7600H × 1
            </div>
            <div style={{ background: '#FFF7ED', color: '#F97316', padding: '6px 12px', borderRadius: '8px', fontSize: '12px' }}>
              Optimized
            </div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div style={gridStyle}>
          <div style={metricBox('#F5F7FF')}>
            <span style={{ fontSize: '12px', color: '#64748b' }}>Annual Yield</span>
            <span style={{ fontSize: '20px', fontWeight: '600', color: '#5865F2' }}>9.3 MWh</span>
            <span style={{ fontSize: '12px', color: '#94a3b8' }}>25.4 kWh/day</span>
          </div>
          <div style={metricBox('#F0FDF4')}>
            <span style={{ fontSize: '12px', color: '#64748b' }}>Energy Offset</span>
            <span style={{ fontSize: '20px', fontWeight: '600', color: '#22C55E' }}>77%</span>
            <span style={{ fontSize: '12px', color: '#94a3b8' }}>of 12 MWh use</span>
          </div>
          <div style={metricBox('#F8FAFC')}>
            <span style={{ fontSize: '12px', color: '#64748b' }}>Specific Yield</span>
            <span style={{ fontSize: '20px', fontWeight: '600', color: '#334155' }}>1450</span>
            <span style={{ fontSize: '12px', color: '#94a3b8' }}>kWh/kWp/yr</span>
          </div>
          <div style={metricBox('#FFFBEB')}>
            <span style={{ fontSize: '12px', color: '#64748b' }}>Perf. Ratio</span>
            <span style={{ fontSize: '20px', fontWeight: '600', color: '#D97706' }}>79%</span>
            <span style={{ fontSize: '12px', color: '#94a3b8' }}>system efficiency</span>
          </div>
        </div>

        {/* Progress Bar Section */}
        <div style={{ padding: '16px', backgroundColor: '#F8FAFC', borderRadius: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '8px' }}>
            <span style={{ color: '#64748b' }}>Energy offset</span>
            <span style={{ fontWeight: '600' }}>77% of annual consumption</span>
          </div>
          <div style={{ height: '8px', background: '#E2E8F0', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{ width: '77%', height: '100%', background: 'linear-gradient(90deg, #5865F2 0%, #22C55E 100%)' }}></div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#94a3b8', marginTop: '6px' }}>
            <span>0%</span><span>50%</span><span>100%</span>
          </div>
        </div>

        {/* Specifications Table */}
        <div style={tableSection}>
          <div style={{ ...rowStyle, borderBottom: 'none', padding: '12px 0 8px 0', color: '#64748b', fontWeight: '500' }}>System Specification</div>
          <div style={rowStyle}><span style={{ color: '#64748b' }}>Panel Model</span><span style={{ fontWeight: '500' }}>REC400AA Pure</span></div>
          <div style={rowStyle}><span style={{ color: '#64748b' }}>Panel Count</span><span style={{ fontWeight: '500' }}>16 modules</span></div>
          <div style={rowStyle}><span style={{ color: '#64748b' }}>Inverter</span><span style={{ fontWeight: '500', fontSize: '13px' }}>SolarEdge SE7600H</span></div>
          <div style={{ ...rowStyle, borderBottom: 'none' }}><span style={{ color: '#64748b' }}>Azimuth / Tilt</span><span style={{ fontWeight: '500' }}>213.5° / 20.5°</span></div>
        </div>

        {/* Financial Estimate Table */}
        <div style={{ ...tableSection }}>
          <div style={{ ...rowStyle, borderBottom: 'none', padding: '12px 0 8px 0', color: '#64748b', fontWeight: '500' }}>Financial Estimate</div>
          <div style={rowStyle}><span style={{ color: '#64748b' }}>Install Cost</span><span style={{ fontWeight: '500' }}>$9,088</span></div>
          <div style={rowStyle}><span style={{ color: '#64748b' }}>STC Rebate</span><span style={{ fontWeight: '600', color: '#22C55E' }}>-$5,042</span></div>
          <div style={rowStyle}><span style={{ color: '#64748b' }}>Annual Saving</span><span style={{ fontWeight: '600', color: '#22C55E' }}>$2,970</span></div>
          <div style={{ ...rowStyle, borderBottom: 'none' }}><span style={{ color: '#64748b' }}>25-yr Return</span><span style={{ fontWeight: '700', color: '#22C55E' }}>$72,023</span></div>
        </div>

        {/* Footer Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', paddingBottom: '20px' }}>
          <div style={metricBox('#F0FDF4')}>
            <span style={{ fontSize: '11px', color: '#64748b' }}>CO₂ Offset</span>
            <span style={{ fontSize: '16px', fontWeight: '700', color: '#22C55E' }}>7.61 t/yr</span>
            <span style={{ fontSize: '11px', color: '#22C55E' }}>≈ 362 trees/yr</span>
          </div>
          <div style={metricBox('#F5F7FF')}>
            <span style={{ fontSize: '11px', color: '#64748b' }}>Clean Energy</span>
            <span style={{ fontSize: '16px', fontWeight: '700', color: '#5865F2' }}>9.3 MWh/yr</span>
            <span style={{ fontSize: '11px', color: '#94a3b8' }}>1450 kWh/kWp</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- STYLES ---
const scrollWrapper = { 
  height: '70vh', 
  width: '360px', 
  overflow: 'hidden', 
  display: 'flex', 
  flexDirection: 'column', 
  border: '1px solid #F1F5F9', 
  borderRadius: '32px',
  backgroundColor: '#FFFFFF',
  boxShadow: '0 10px 40px rgba(0,0,0,0.04)',
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
};

const panelContainer = { 
  padding: '24px', 
  display: 'flex', 
  flexDirection: 'column', 
  gap: '24px', 
  overflowY: 'auto', 
  height: '100%', 
  scrollBehavior: 'smooth' 
};

const headerStyle = { display: 'flex', alignItems: 'center', gap: '10px' };
const titleStyle = { fontSize: '22px', fontWeight: '700', color: '#334155' };

const gridStyle = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '12px'
};

const metricBox = (bg) => ({
  backgroundColor: bg,
  padding: '16px',
  borderRadius: '20px',
  display: 'flex',
  flexDirection: 'column',
  gap: '4px'
});

const tableSection = {
  backgroundColor: '#F8F9FA',
  borderRadius: '24px',
  padding: '4px 16px'
};

const rowStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  padding: '14px 0',
  borderBottom: '1px solid #EDEDED',
  fontSize: '14px'
};

export default MenuOption;