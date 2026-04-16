import React from 'react';

const GiftDropdown = () => (
  <div style={{ padding: '20px' }}>
    <h3 style={{ color: '#1e293b', marginBottom: '15px' }}>Incentives & ROI</h3>
    <div style={metricItem}>Federal Rebate: $3,200</div>
    <div style={metricItem}>Payback Period: 6.2 Years</div>
  </div>
);

const metricItem = {
  backgroundColor: '#f8fafc',
  padding: '12px',
  borderRadius: '8px',
  marginBottom: '10px',
  color: '#475569',
  fontSize: '14px',
  border: '1px solid #f1f5f9'
};

export default GiftDropdown;