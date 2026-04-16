import React from 'react';

const StepNavigation = ({ step, totalSteps, handleBack, handleNext, saveDraft }) => {
  
  const onBack = () => {
    if (step > 1) {
      if (saveDraft) saveDraft();
      handleBack();
    }
  };

  const onNext = () => {
    if (saveDraft) saveDraft();
    handleNext();
  };

  return (
    <div style={containerStyle}>
      {/* Left Side: Back Button (Visible but disabled on Step 1) */}
      <button 
        onClick={onBack} 
        disabled={step === 1}
        style={{ 
          ...backBtnStyle, 
          opacity: step === 1 ? 0.5 : 1,
          cursor: step === 1 ? 'not-allowed' : 'pointer'
        }}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M7.99967 12.6663L3.33301 7.99967L7.99967 3.33301" stroke="#45556C" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M12.6663 8H3.33301" stroke="#45556C" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <span style={{ marginLeft: '6px' }}>Back</span>
      </button>

      {/* Right Side: Step Text + Next Button */}
      <div style={rightGroupStyle}>
        <span style={stepTextStyle}>
          Step {step} of {totalSteps}
        </span>
        
        <button onClick={onNext} style={nextBtnStyle}>
          <span style={nextBtnTextStyle}>
            {step === totalSteps ? 'Next Step': 'Next Step'}
          </span>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ marginLeft: '6px' }}>
            <path d="M3.33301 8H12.6663" stroke="white" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M8 3.33301L12.6667 7.99967L8 12.6663" stroke="white" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>
    </div>
  );
};

// --- Styles ---

const containerStyle = {
  display: 'flex',
  width: '100%',
  height: '73px',
  padding: '0 32px',
  justifyContent: 'space-between',
  alignItems: 'center',
  borderTop: '1px solid rgba(45, 55, 72, 0.06)',
  background: '#FFF',
  boxShadow: '0 -4px 20px 0 rgba(0, 0, 0, 0.02)',
  boxSizing: 'border-box', // CRITICAL: keeps padding inside the 100% width
  position: 'relative',
  zIndex: 10
};

const backBtnStyle = {
  display: 'flex',
  height: '40px',
  padding: '9px 21px',
  alignItems: 'center',
  borderRadius: '12px',
  border: '1px solid #E2E8F0',
  background: '#FFF',
  color: '#45556C',
  fontFamily: 'Urbanist',
  fontSize: '13px',
  fontWeight: '600',
  lineHeight: '19.5px',
  outline: 'none'
};

const rightGroupStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '24px'
};

const stepTextStyle = {
  color: '#90A1B9',
  fontFamily: 'Inter',
  fontSize: '12px',
  fontWeight: '500',
  lineHeight: '18px'
};

const nextBtnStyle = {
  display: 'flex',
  height: '40px',
  padding: '0 12px', // Matches your "padding: 12px" requirement
  justifyContent: 'center',
  alignItems: 'center',
  borderRadius: '12px',
  background: '#4E61F6',
  border: 'none',
  cursor: 'pointer'
};

const nextBtnTextStyle = {
  color: '#FFF',
  fontFamily: 'Urbanist',
  fontSize: '14px',
  fontWeight: '500',
  lineHeight: '20px'
};

export default StepNavigation;