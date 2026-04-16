import React, { useState } from 'react';

const Icons = {
  Refresh: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C14.8273 3 17.35 4.30367 19 6.34756M21 3V7H17" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  Add: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 5V19M5 12H19" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
};

const Battery = () => {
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
  borderRadius: '24px',
  padding: '24px',
  width: '380px',
  boxShadow: '0 10px 25px rgba(0,0,0,0.05)',
  fontFamily: "'Inter', sans-serif",
  display: 'flex',
  flexDirection: 'column',
  gap: '16px'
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
  alignItems: 'center'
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
  transition: 'background-color 0.3s ease'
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
  marginTop: '8px'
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
  width: 'fit-content'
};

const divider = {
  height: '1px',
  backgroundColor: '#f1f5f9',
  width: '100%',
  margin: '10px 0'
};

export default Battery;