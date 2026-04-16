import React, { useState } from 'react';

const Icons = {
  Refresh: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
  <path d="M13.6667 3.66699H6.33333C3.85781 3.66699 2 5.45701 2 8.00033" stroke="#2D3748" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M2.33301 12.3333H9.66634C12.1419 12.3333 13.9997 10.5433 13.9997 8" stroke="#2D3748" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M12.333 2C12.333 2 13.9997 3.22748 13.9997 3.66668C13.9997 4.10588 12.333 5.33333 12.333 5.33333" stroke="#2D3748" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M3.66665 10.667C3.66665 10.667 2.00001 11.8945 2 12.3337C1.99999 12.7729 3.66667 14.0003 3.66667 14.0003" stroke="#2D3748" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
  ),
  Add: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
  <path d="M12.001 5.00003V19.002" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M19.002 12.002H5" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
  )
};

const InverterDropdown = () => {
  const [visualStringing, setVisualStringing] = useState(false);

  return (
    <div style={containerStyle}>
      {/* Stats Section */}
      <div style={statsSection}>
        <div style={statRow}>
          <span style={statLabel}>System Size</span>
          <span style={statValue}>8.80 kW</span>
        </div>
        <div style={statRow}>
          <span style={statLabel}>Est. Output</span>
          <span style={statValue}>13.5 MWh/yr</span>
        </div>
        <div style={statRow}>
          <span style={statLabel}>Avg Efficiency</span>
          <span style={{ ...statValue, color: '#10b981' }}>92%</span>
        </div>
      </div>

      {/* Toggle Section */}
      <div style={toggleCard}>
        <div>
          <div style={cardTitle}>Visual Stringing</div>
          <div style={cardSubTitle}>Show connections</div>
        </div>
        <div 
          onClick={() => setVisualStringing(!visualStringing)}
          style={{
            ...toggleTrack,
            backgroundColor: visualStringing ? '#4D55FF' : '#e2e8f0'
          }}
        >
          <div style={{
            ...toggleThumb,
            transform: visualStringing ? 'translateX(20px)' : 'translateX(0px)'
          }} />
        </div>
      </div>

      {/* Auto-String Button */}
      <button style={outlineButtonStyle}>
        <Icons.Refresh />
        <span style={outlineButtonText}>Auto-String Panels</span>
      </button>
      
      <p style={helperText}>Automatically assign panels to 2 MPPTs</p>

      {/* Action Buttons */}
      <div style={buttonContainer}>
        <button style={primaryButtonStyle}>
          <Icons.Add />
          <span>Add String</span>
        </button>

        <div style={divider} />

        <button style={primaryButtonStyle}>
          <Icons.Add />
          <span style={{ textTransform: 'uppercase' }}>Add MPPT</span>
        </button>
      </div>
    </div>
  );
};

// --- STYLES ---

const containerStyle = {
  backgroundColor: '#fff',
  borderRadius: '12px',
  padding: '24px',
  width: '380px',
  maxWidth: '100%', // Ensures it doesn't overflow parent on small screens
  boxShadow: '0 10px 25px rgba(0,0,0,0.05)',
  fontFamily: "'Inter', sans-serif",
  display: 'flex',
  flexDirection: 'column',
  gap: '16px',
  boxSizing: 'border-box', // Crucial: includes padding in width calculation
  overflow: 'hidden'        // Removes any internal scrollbars/overflow
};

const statsSection = {
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  marginBottom: '10px'
};

const statRow = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center'
};

const statLabel = {
  color: '#94a3b8',
  fontSize: '15px',
  fontWeight: '400'
};

const statValue = {
  color: '#1e293b',
  fontSize: '16px',
  fontWeight: '700'
};

const toggleCard = {
  border: '1px solid #f1f5f9',
  borderRadius: '16px',
  padding: '16px',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  boxSizing: 'border-box'
};

const cardTitle = {
  fontSize: '15px',
  color: '#334155',
  fontWeight: '500'
};

const cardSubTitle = {
  fontSize: '13px',
  color: '#94a3b8'
};

const toggleTrack = {
  width: '44px',
  height: '24px',
  borderRadius: '12px',
  padding: '2px',
  cursor: 'pointer',
  transition: 'background-color 0.3s ease',
  flexShrink: 0
};

const toggleThumb = {
  width: '20px',
  height: '20px',
  backgroundColor: '#fff',
  borderRadius: '50%',
  boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
};

const outlineButtonStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '10px',
  height: '52px',
  borderRadius: '26px',
  border: '1px solid #e2e8f0',
  backgroundColor: '#fff',
  cursor: 'pointer',
  marginTop: '8px',
  width: '100%',
  boxSizing: 'border-box'
};

const outlineButtonText = {
  fontSize: '16px',
  color: '#334155',
  fontWeight: '500'
};

const helperText = {
  textAlign: 'center',
  color: '#94a3b8',
  fontSize: '13px',
  marginTop: '-8px'
};

const buttonContainer = {
  display: 'flex',
  flexDirection: 'column',
  gap: '20px',
  marginTop: '10px'
};

const primaryButtonStyle = {
  backgroundColor: '#5865F2',
  color: '#fff',
  border: 'none',
  borderRadius: '12px',
  height: '54px',
  display: 'flex',
  alignItems: 'center',
  padding: '0 20px',
  gap: '12px',
  fontSize: '16px',
  fontWeight: '600',
  cursor: 'pointer',
  width: 'max-content', // Adjusted to ensure it fits without forcing overflow
  maxWidth: '100%',
  boxSizing: 'border-box'
};

const divider = {
  height: '1px',
  backgroundColor: '#f1f5f9',
  width: '100%',
  margin: '10px 0'
};

export default InverterDropdown;