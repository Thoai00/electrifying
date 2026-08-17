import React from 'react';

const MenuOption = ({ isActive, onClick, type = "panel" }) => {

  // ─── ICON VIEW ─────────────────────────────────────────────────────────────
  if (type === "icon") {
    return (
      <div
        style={{
          width: '44px', height: '44px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          borderRadius: '12px', cursor: 'pointer', transition: 'all 0.2s ease',
          backgroundColor: isActive ? '#EEEFFF' : 'transparent',
        }}
        onClick={onClick}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M2.08301 9.99967C2.08301 6.26772 2.08301 4.40175 3.24237 3.24237C4.40175 2.08301 6.26772 2.08301 9.99967 2.08301C13.7316 2.08301 15.5976 2.08301 16.757 3.24237C17.9163 4.40175 17.9163 6.26772 17.9163 9.99967C17.9163 13.7316 17.9163 15.5976 16.757 16.757C15.5976 17.9163 13.7316 17.9163 9.99967 17.9163C6.26772 17.9163 4.40175 17.9163 3.24237 16.757C2.08301 15.5976 2.08301 13.7316 2.08301 9.99967Z" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25"/>
          <path d="M9.16699 5.83301H14.167"  stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round"/>
          <path d="M5.83301 5.83301H6.66634" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round"/>
          <path d="M5.83301 10H6.66634"      stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round"/>
          <path d="M5.83301 14.167H6.66634"  stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round"/>
          <path d="M9.16699 10H14.167"       stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round"/>
          <path d="M9.16699 14.167H14.167"   stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round"/>
        </svg>
      </div>
    );
  }

  // ─── CONTENT VIEW ──────────────────────────────────────────────────────────
  return (
    /*
      Outer wrapper:
      Width:   Fill (323px — set by RightSide panel)
      Height:  Fixed (913px — scroll handles overflow)
      Padding: 12px all sides
      Flow:    Vertical
      Gap:     sections separated individually
    */
    <div style={scrollWrapper}>
      <style>{`
        .menu-scroll::-webkit-scrollbar { width: 6px; }
        .menu-scroll::-webkit-scrollbar-track { background: transparent; }
        .menu-scroll::-webkit-scrollbar-thumb { background: #E2E8F0; border-radius: 10px; }
        .menu-scroll::-webkit-scrollbar-thumb:hover { background: #CBD5E1; }
      `}</style>

      <div className="menu-scroll" style={panelContainer}>

        {/* ── Header ── */}
        <div style={headerStyle}>
          {/* Settings icon 20×20, top: 4px */}
          <div style={{ width: '20px', height: '20px', position: 'relative', top: '4px', flexShrink: 0 }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M17.7643 5.95083L17.3529 5.237C17.0418 4.69714 16.8863 4.42722 16.6217 4.31958C16.357 4.21194 16.0577 4.29688 15.4591 4.46674L14.4423 4.75316C14.0601 4.84129 13.6591 4.79129 13.3102 4.612L13.0294 4.45003C12.7302 4.25837 12.5 3.97578 12.3726 3.64363L12.0943 2.81248C11.9113 2.26246 11.8198 1.98745 11.602 1.83015C11.3843 1.67285 11.0949 1.67285 10.5163 1.67285H9.58726C9.00867 1.67285 8.71934 1.67285 8.50151 1.83015C8.28371 1.98745 8.19222 2.26246 8.00925 2.81248L7.73095 3.64363C7.60355 3.97578 7.37338 4.25837 7.07415 4.45003L6.79341 4.612C6.44446 4.79129 6.0435 4.84129 5.66132 4.75316L4.64446 4.46674C4.04585 4.29688 3.74655 4.21194 3.4819 4.31958C3.21725 4.42722 3.06172 4.69714 2.75063 5.237L2.33932 5.95083C2.04772 6.45688 1.90192 6.7099 1.93022 6.97925C1.95851 7.2486 2.1537 7.46566 2.54406 7.89978L3.40326 8.86034C3.61326 9.12618 3.76235 9.58951 3.76235 10.0061C3.76235 10.4228 3.61331 10.886 3.40328 11.1519L2.54406 12.1125C2.1537 12.5467 1.95852 12.7637 1.93022 13.0331C1.90192 13.3024 2.04772 13.5554 2.33932 14.0614L2.75062 14.7753C3.0617 15.3151 3.21725 15.5851 3.4819 15.6927C3.74655 15.8003 4.04586 15.7154 4.64448 15.5455L5.66129 15.2591C6.04353 15.1709 6.44456 15.221 6.79356 15.4003L7.07426 15.5623C7.37343 15.754 7.60354 16.0365 7.73092 16.3687L8.00925 17.1999C8.19222 17.7499 8.28371 18.0249 8.50151 18.1823C8.71934 18.3395 9.00867 18.3395 9.58726 18.3395H10.5163C11.0949 18.3395 11.3843 18.3395 11.602 18.1823C11.8198 18.0249 11.9113 17.7499 12.0943 17.1999L12.3727 16.3687C12.5 16.0365 12.7301 15.754 13.0293 15.5623L13.31 15.4003C13.659 15.221 14.06 15.1709 14.4423 15.2591L15.4591 15.5455C16.0577 15.7154 16.357 15.8003 16.6217 15.6927C16.8863 15.5851 17.0418 15.3151 17.3529 14.7753L17.7643 14.0614C18.0558 13.5554 18.2016 13.3024 18.1733 13.0331C18.145 12.7637 17.9498 12.5467 17.5595 12.1125L16.7003 11.1519C16.4903 10.886 16.3412 10.4228 16.3412 10.0061C16.3412 9.58951 16.4903 9.12618 16.7003 8.86034L17.5595 7.89978C17.9498 7.46566 18.145 7.2486 18.1733 6.97925C18.2016 6.7099 18.0558 6.45688 17.7643 5.95083Z" stroke="#314158" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M12.9329 9.99967C12.9329 11.6105 11.6271 12.9163 10.0163 12.9163C8.40542 12.9163 7.09961 11.6105 7.09961 9.99967C7.09961 8.38884 8.40542 7.08301 10.0163 7.08301C11.6271 7.08301 12.9329 8.38884 12.9329 9.99967Z" stroke="#314158" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          {/* Title: Urbanist 700 18px, line-height 28px, top -1px */}
          <span style={titleStyle}>System details</span>
        </div>

        {/* ── Hero kWp ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div style={heroKwp}>
            6.40 <span style={heroUnit}>kWp</span>
          </div>
          <div style={heroSub}>16 × 400W REC · Flush mount</div>
          <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
            <div style={badgeBlue}>⚡ SolarEdge SE7600H ×1</div>
            <div style={badgeOrange}>Optimized</div>
          </div>
        </div>

        {/*
          ── Metrics Grid ──
          2-col grid
          Each cell: fill(145.5px), height 74px, radius 12px
          Cell padding: 10px all sides, gap 2px inside
          Grid gap: 8px between cells
          Row start: 1, Column start: 2
        */}
        <div style={metricsGrid}>
          <MetricCell bg="#F5F7FF" label="Annual Yield"   value="9.3 MWh"  valueColor="#4E61F6" sub="25.4 kWh/day"/>
          <MetricCell bg="#F0FDF4" label="Energy Offset"  value="77%"      valueColor="#00C950" sub="of 12 MWh use"/>
          <MetricCell bg="#F8FAFC" label="Specific Yield" value="1450"     valueColor="#334155" sub="kWh/kWp/yr"/>
          <MetricCell bg="#FFFBEB" label="Perf. Ratio"    value="79%"      valueColor="#D97706" sub="system efficiency"/>
        </div>

        {/*
          ── Progress Bar Container ──
          Width:  299px (fill)
          Height: 65px (fixed)
          Radius: 16px
          Padding: 8px top/bottom, 16px left/right
        */}
        <div style={progressContainer}>
          <div style={progressHeader}>
            <span style={progressLabel}>Energy offset</span>
            <span style={progressValue}>77% of annual consumption</span>
          </div>
          {/*
            Progress fill:
            Width: 167.8px (fill, driven by % value)
            Height: 8px fixed
            Radius: 33554400px (full pill)
            Gradient: #4E61F6 → #00C950
          */}
          <div style={progressTrack}>
            <div style={progressFill} />
          </div>
          <div style={progressTicks}>
            <span>0%</span><span>50%</span><span>100%</span>
          </div>
        </div>

        {/*
          ── System Specification Table ──
          Container: fill width, radius 16px, bg #F8FAFC
          Each row: padding left 12px, right 12px, gap label↔value 10px
          Divider: 1px #EDEDED between rows
        */}
        <div style={tableSection}>
          <div style={tableSectionHeader}>System Specification</div>
          <TableRow label="Panel Model"  value="REC400AA Pure" />
          <TableRow label="Panel Count"  value="16 modules" />
          <TableRow label="Inverter"     value="SolarEdge SE7600H (99.2% eff)" />
          <TableRow label="DC/AC Ratio"  value={<span>0.84 <span style={{ color: '#22C55E' }}>✓</span></span>} />
          <TableRow label="Azimuth / Tilt" value="213.5° / 20.5°" isLast />
        </div>

        {/* ── Financial Estimate Table ── */}
        <div style={tableSection}>
          <div style={tableSectionHeader}>Financial Estimate</div>
          <TableRow label="Install Cost"   value="$9,088" />
          <TableRow label="STC Rebate"     value={<span style={{ color: '#22C55E', fontWeight: 600 }}>-$5,042</span>} />
          <TableRow label="Net Cost"       value="$4,046" />
          <TableRow label="Annual Saving"  value={<span style={{ color: '#22C55E', fontWeight: 600 }}>$2,970</span>} />
          <TableRow label="Est. Payback"   value="14 yrs" />
          <TableRow label="25-yr Return"   value={<span style={{ color: '#22C55E', fontWeight: 700 }}>$72,023</span>} isLast />
        </div>

        {/* ── Footer Stats ── */}
        <div style={footerGrid}>
          <MetricCell bg="#F0FDF4" label="CO₂ Offset"   value="7.6 t/yr"   valueColor="#22C55E" sub="≈ 362 trees/yr"  small />
          <MetricCell bg="#F5F7FF" label="Clean Energy"  value="9.3 MWh/yr" valueColor="#4E61F6" sub="1450 kWh/kWp"    small />
        </div>

      </div>
    </div>
  );
};

// ─── Sub-components ───────────────────────────────────────────────────────────

/*
  MetricCell:
  Width:   Fill (145.5px in 2-col grid)
  Height:  Fixed (74px)
  Radius:  12px
  Padding: 10px all sides
  Gap:     2px between label / value / sub
  Flow:    Vertical
*/
const MetricCell = ({ bg, label, value, valueColor, sub, small }) => (
  <div style={{
    backgroundColor: bg,
    borderRadius: '12px',
    padding: '10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minHeight: '74px',
    boxSizing: 'border-box',
  }}>
    <span style={{ fontSize: small ? '11px' : '12px', color: '#64748b', fontFamily: 'Urbanist, sans-serif' }}>{label}</span>
    <span style={{ fontSize: small ? '16px' : '20px', fontWeight: '700', color: valueColor, fontFamily: 'Urbanist, sans-serif', lineHeight: 1.2 }}>{value}</span>
    <span style={{ fontSize: small ? '11px' : '12px', color: '#94a3b8', fontFamily: 'Urbanist, sans-serif' }}>{sub}</span>
  </div>
);

/*
  TableRow:
  Padding: 0 12px (left/right)
  Gap: 10px between label and value
  Divider: 1px solid #EDEDED bottom (except last)
  Height: auto (content hugs)
*/
const TableRow = ({ label, value, isLast }) => (
  <div style={{
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '14px 12px',
    borderBottom: isLast ? 'none' : '1px solid #EDEDED',
    gap: '10px',
    fontFamily: 'Urbanist, sans-serif',
  }}>
    <span style={{ fontSize: '14px', color: '#64748b' }}>{label}</span>
    <span style={{ fontSize: '14px', fontWeight: '500', color: '#1e293b', textAlign: 'right' }}>{value}</span>
  </div>
);

// ─── STYLES ───────────────────────────────────────────────────────────────────

/*
  Outer scroll wrapper:
  Width:   fills the RightSide panel (324px)
  Height:  maxHeight handled by RightSide (85vh)
  Radius:  12px (RightSide panel provides this)
  No extra border/shadow here — RightSide panel provides it
*/
const scrollWrapper = {
  width: '100%',
  display: 'flex',
  flexDirection: 'column',
  fontFamily: 'Urbanist, sans-serif',
};

/*
  Inner scroll container:
  Padding: 12px all sides (Figma: padding 12px)
  Gap:     12px between top-level sections
  Flow:    Vertical
*/
const panelContainer = {
  padding: '12px',
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  overflowY: 'auto',
  scrollBehavior: 'smooth',
  boxSizing: 'border-box',
};

const headerStyle = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: '8px',
};

const titleStyle = {
  fontSize: '18px',
  fontWeight: '700',
  lineHeight: '28px',
  letterSpacing: '0px',
  color: '#1e293b',
  fontFamily: 'Urbanist, sans-serif',
  position: 'relative',
  top: '-1px',
};

const heroKwp = {
  fontSize: '48px',
  fontWeight: '500',
  color: '#4E61F6',
  lineHeight: 1,
  fontFamily: 'Urbanist, sans-serif',
};

const heroUnit = {
  fontSize: '18px',
  color: '#1e293b',
  fontWeight: '400',
  fontFamily: 'Urbanist, sans-serif',
};

const heroSub = {
  fontSize: '14px',
  color: '#64748b',
  fontFamily: 'Urbanist, sans-serif',
};

const badgeBlue = {
  background: '#EEF2FF',
  color: '#4E61F6',
  padding: '6px 12px',
  borderRadius: '8px',
  fontSize: '12px',
  display: 'flex',
  alignItems: 'center',
  gap: '4px',
  fontFamily: 'Urbanist, sans-serif',
};

const badgeOrange = {
  background: '#FFF7ED',
  color: '#F97316',
  padding: '6px 12px',
  borderRadius: '8px',
  fontSize: '12px',
  fontFamily: 'Urbanist, sans-serif',
};

/*
  Metrics grid:
  2 columns, equal width
  Gap: 8px between cells
  Row/column grid placement from Figma: row start 1, col start 2
*/
const metricsGrid = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '8px',
};

/*
  Progress bar container:
  Width:  fill (100%)
  Height: 65px
  Radius: 16px
  Padding: 8px top/bottom, 16px left/right
*/
const progressContainer = {
  width: '100%',
  minHeight: '65px',
  borderRadius: '16px',
  backgroundColor: '#F8FAFC',
  padding: '8px 16px',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  gap: '4px',
  boxSizing: 'border-box',
};

const progressHeader = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
};

const progressLabel = {
  fontSize: '12px',
  color: '#64748b',
  fontFamily: 'Urbanist, sans-serif',
};

const progressValue = {
  fontSize: '12px',
  fontWeight: '600',
  color: '#1e293b',
  fontFamily: 'Urbanist, sans-serif',
};

/*
  Progress track:
  Height: 8px
  Radius: pill (full)
  Background: #E2E8F0
*/
const progressTrack = {
  height: '8px',
  backgroundColor: '#E2E8F0',
  borderRadius: '33554400px',
  overflow: 'hidden',
  width: '100%',
};

/*
  Progress fill:
  Width: 77% (matches value)
  Height: 8px
  Radius: 33554400px (full pill)
  Gradient: #4E61F6 → #00C950
*/
const progressFill = {
  width: '77%',
  height: '100%',
  background: 'linear-gradient(90deg, #4E61F6 0%, #00C950 100%)',
  borderRadius: '33554400px',
};

const progressTicks = {
  display: 'flex',
  justifyContent: 'space-between',
  fontSize: '10px',
  color: '#94a3b8',
  fontFamily: 'Urbanist, sans-serif',
};

/*
  Table section:
  Width: fill
  Radius: 16px
  Background: #F8FAFC
  No extra padding on the container — rows handle their own padding (12px left/right)
*/
const tableSection = {
  backgroundColor: '#F8FAFC',
  borderRadius: '16px',
  overflow: 'hidden',
};

const tableSectionHeader = {
  fontSize: '13px',
  fontWeight: '600',
  color: '#64748b',
  padding: '12px 12px 4px 12px',
  fontFamily: 'Urbanist, sans-serif',
  letterSpacing: '0.3px',
};

const footerGrid = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '8px',
  paddingBottom: '8px',
};

export default MenuOption;