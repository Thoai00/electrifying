import React from 'react';

const InverterOption = ({ isActive, onClick, type = "icon" }) => {

  // ─── ICON VIEW (sidebar button) ───────────────────────────────────────────
  if (type === "icon") {
    return (
      // Icon container: 20×20px, top: 4px (applied by parent via marginTop)
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
        <path d="M6.66699 15.8333H10.8337C13.1907 15.8333 14.3692 15.8333 15.1014 15.1011C15.8337 14.3688 15.8337 13.1903 15.8337 10.8333C15.8337 9.28048 15.8337 8.23915 15.6243 7.49996M4.58366 5.86523C3.5354 5.92405 2.87364 6.09109 2.39923 6.56551C1.66699 7.29774 1.66699 8.47623 1.66699 10.8333C1.66699 12.7031 1.66699 13.8312 2.03254 14.5833" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round"/>
        <path d="M15.833 8.75L16.689 8.89267C17.2568 8.98725 17.5406 9.03458 17.756 9.17217C17.9678 9.3075 18.134 9.50367 18.2327 9.73483C18.333 9.96992 18.333 10.2577 18.333 10.8333C18.333 11.4088 18.333 11.6967 18.2327 11.9317C18.134 12.1629 17.9678 12.3591 17.756 12.4944C17.5406 12.632 17.2568 12.6793 16.689 12.7739L15.833 12.9167" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round"/>
        <path d="M4.194 16.6663C3.78719 12.1663 7.49994 11.2497 9.16651 9.16634M9.19459 13.1958C11.3153 12.6033 12.6753 11.185 13.1798 9.03992C13.7513 6.61055 12.7268 3.3024 10.0852 3.33322C10.0852 3.33322 10.3541 4.38268 10.1188 4.89667C9.25151 6.79181 6.24989 6.66016 5.27676 9.06376C4.69727 10.4087 5.04772 11.9112 6.13814 12.7729C6.82333 13.3145 8.17628 13.4803 9.19459 13.1958Z" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    );
  }

  // ─── CONTENT VIEW (details panel) ─────────────────────────────────────────
  // Panel: width 324px (Fixed), height hug
  // Padding: top 18px, right 10px, bottom 18px, left 10px
  // Gap: 8px
  // Radius: 12px
  return (
    <div style={panelContainer}>

      {/* Header row: icon 20×20 + title Urbanist 700 18px line-height 28px */}
      <div style={headerStyle}>
        {/* Settings icon: 20×20px, positioned top: 4px relative */}
        <div style={{ width: '20px', height: '20px', position: 'relative', top: '4px', flexShrink: 0 }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M17.7633 5.95083L17.3519 5.237C17.0409 4.69714 16.8854 4.42722 16.6207 4.31958C16.356 4.21194 16.0567 4.29688 15.4581 4.46674L14.4413 4.75316C14.0591 4.84129 13.6581 4.79129 13.3092 4.612L13.0284 4.45003C12.7292 4.25837 12.499 3.97578 12.3716 3.64363L12.0934 2.81248C11.9104 2.26246 11.8189 1.98745 11.601 1.83015C11.3833 1.67285 11.0939 1.67285 10.5153 1.67285H9.58628C9.0077 1.67285 8.71836 1.67285 8.50053 1.83015C8.28274 1.98745 8.19125 2.26246 8.00827 2.81248L7.72997 3.64363C7.60257 3.97578 7.37241 4.25837 7.07317 4.45003L6.79244 4.612C6.44348 4.79129 6.04252 4.84129 5.66035 4.75316L4.64349 4.46674C4.04487 4.29688 3.74557 4.21194 3.48092 4.31958C3.21627 4.42722 3.06074 4.69714 2.74966 5.237L2.33834 5.95083C2.04675 6.45688 1.90095 6.7099 1.92925 6.97925C1.95754 7.2486 2.15272 7.46566 2.54308 7.89978L3.40228 8.86034C3.61228 9.12618 3.76137 9.58951 3.76137 10.0061C3.76137 10.4228 3.61233 10.886 3.40231 11.1519L2.54308 12.1125C2.15272 12.5467 1.95755 12.7637 1.92925 13.0331C1.90095 13.3024 2.04675 13.5554 2.33834 14.0614L2.74965 14.7753C3.06072 15.3151 3.21627 15.5851 3.48092 15.6927C3.74557 15.8003 4.04488 15.7154 4.64351 15.5455L5.66031 15.2591C6.04256 15.1709 6.44359 15.221 6.79259 15.4003L7.07328 15.5623C7.37245 15.754 7.60256 16.0365 7.72995 16.3687L8.00827 17.1999C8.19125 17.7499 8.28274 18.0249 8.50053 18.1823C8.71836 18.3395 9.0077 18.3395 9.58628 18.3395H10.5153C11.0939 18.3395 11.3833 18.3395 11.601 18.1823C11.8189 18.0249 11.9104 17.7499 12.0934 17.1999L12.3717 16.3687C12.499 16.0365 12.7291 15.754 13.0284 15.5623L13.309 15.4003C13.658 15.221 14.059 15.1709 14.4413 15.2591L15.4581 15.5455C16.0567 15.7154 16.356 15.8003 16.6207 15.6927C16.8854 15.5851 17.0409 15.3151 17.3519 14.7753L17.7633 14.0614C18.0549 13.5554 18.2006 13.3024 18.1724 13.0331C18.144 12.7637 17.9489 12.5467 17.5585 12.1125L16.6993 11.1519C16.4893 10.886 16.3402 10.4228 16.3402 10.0061C16.3402 9.58951 16.4894 9.12618 16.6993 8.86034L17.5585 7.89978C17.9489 7.46566 18.144 7.2486 18.1724 6.97925C18.2006 6.7099 18.0549 6.45688 17.7633 5.95083Z" stroke="#314158" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M12.9329 9.99967C12.9329 11.6105 11.6271 12.9163 10.0163 12.9163C8.40542 12.9163 7.09961 11.6105 7.09961 9.99967C7.09961 8.38884 8.40542 7.08301 10.0163 7.08301C11.6271 7.08301 12.9329 8.38884 12.9329 9.99967Z" stroke="#314158" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        {/* Title: Urbanist 700 18px, line-height 28px, left: 28px from panel left */}
        <span style={titleStyle}>Inverter</span>
      </div>

      {/*
        Selection card container:
        Width: Fill (305px = 324 - 10 - 10 padding)
        Height: Hug (157px)
        Radius: 12px
        Padding: 10px all sides
        Gap: 12px
      */}
      <div style={selectionCard}>
        {/* Label: text above dropdown */}
        <div style={labelStyle}>Inverter Model</div>

        {/* Dropdown pill */}
        <div style={dropdownStyle}>
          <span>SolarEdge SE7600H-US</span>
          <svg xmlns="http://www.w3.org/2000/svg" width="10" height="6" viewBox="0 0 10 6" fill="none">
            <path d="M0.666504 0.666667L4.6665 4.66667L8.6665 0.666667" stroke="#718096" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>

        {/* Add button */}
        <button style={addButton}>
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M12.002 5V19.002" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M19.002 12.002H5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Add New Inverter
        </button>
      </div>

      {/* Stats row */}
      <div style={statsRow}>
        <span style={statsLabel}>DC/AC Ratio (Load)</span>
        <span style={statsValue}>84%</span>
      </div>

      {/* Progress bar */}
      <div style={progressContainer}>
        <div style={progressFill} />
      </div>

      {/* Warning box */}
      <div style={warningBox}>
        Inverter undersized (176%)
      </div>

    </div>
  );
};

// ─── STYLES ───────────────────────────────────────────────────────────────────

const panelContainer = {
  // Width: Fixed 324px (set by parent wrapper)
  // Padding: top 18px, right 10px, bottom 18px, left 10px
  // Gap: 8px between direct children
  // Radius: 12px (set by parent details panel)
  padding: '18px 10px',
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
  boxSizing: 'border-box',
  fontFamily: 'Urbanist, sans-serif',
};

const headerStyle = {
  display: 'flex',
  alignItems: 'flex-start',   // align to top so icon sits at top:4px
  gap: '8px',
  marginBottom: '0px',
};

const titleStyle = {
  // Font: Urbanist 700 18px, line-height 28px, letter-spacing 0px
  // Position: top -1px, left 28px from panel edge (icon 20px + gap 8px = 28px)
  fontSize: '18px',
  fontWeight: '700',
  lineHeight: '28px',
  letterSpacing: '0px',
  color: '#1e293b',
  fontFamily: 'Urbanist, sans-serif',
  position: 'relative',
  top: '-1px',
};

const selectionCard = {
  // Width: Fill (100% = 304px content area)
  // Height: Hug (~157px)
  // Radius: 12px
  // Padding: 10px all sides
  // Gap: 12px
  width: '100%',
  backgroundColor: '#f8fafc',
  padding: '10px',
  borderRadius: '12px',
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  boxSizing: 'border-box',
};

const labelStyle = {
  fontSize: '16px',
  color: '#475569',
  fontWeight: '400',
  fontFamily: 'Urbanist, sans-serif',
};

const dropdownStyle = {
  backgroundColor: '#fff',
  border: '1px solid #e2e8f0',
  borderRadius: '30px',
  padding: '12px 20px',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  color: '#334155',
  fontSize: '15px',
  fontFamily: 'Urbanist, sans-serif',
  cursor: 'pointer',
};

const addButton = {
  backgroundColor: '#4D55FF',
  color: 'white',
  border: 'none',
  borderRadius: '12px',
  padding: '12px 17px',
  fontSize: '16px',
  fontWeight: '500',
  fontFamily: 'Urbanist, sans-serif',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  cursor: 'pointer',
  width: '100%',
  boxSizing: 'border-box',
};

const statsRow = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginTop: '4px',
};

const statsLabel = {
  color: '#334155',
  fontWeight: '700',
  fontSize: '14px',
  fontFamily: 'Urbanist, sans-serif',
};

const statsValue = {
  color: '#f97316',
  fontWeight: '700',
  fontSize: '14px',
  fontFamily: 'Urbanist, sans-serif',
};

const progressContainer = {
  width: '100%',
  height: '10px',
  backgroundColor: '#dcfce7',
  borderRadius: '5px',
  overflow: 'hidden',
};

const progressFill = {
  width: '35%',
  height: '100%',
  backgroundColor: '#334e68',
  borderRadius: '5px',
};

const warningBox = {
  padding: '30px',
  borderRadius: '24px',
  border: '1.5px solid #ef4444',
  backgroundColor: '#fef2f2',
  color: '#ef4444',
  textAlign: 'center',
  fontSize: '16px',
  fontWeight: '400',
  fontFamily: 'Urbanist, sans-serif',
};

export default InverterOption;
