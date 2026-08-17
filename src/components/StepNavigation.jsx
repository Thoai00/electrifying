import React from 'react';

const StepNavigation = ({ step, totalSteps, handleBack, handleNext, saveDraft, nextDisabled = false, onGenerateProposal }) => {

  const onBack = () => {
    if (step > 1) {
      if (saveDraft) saveDraft();
      handleBack();
    }
  };

  const onNext = () => {
    if (nextDisabled) return;
    if (saveDraft) saveDraft();
    handleNext();
  };

  const isNextBlocked = nextDisabled;

  return (
    <div style={containerStyle}>
      {/* Left: Back Button */}
      <button
        onClick={onBack}
        disabled={step === 1}
        style={{
          ...backBtnStyle,
          opacity: step === 1 ? 0.4 : 1,
          cursor: step === 1 ? 'not-allowed' : 'pointer'
        }}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M7.99967 12.6663L3.33301 7.99967L7.99967 3.33301" stroke="#45556C" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M12.6663 8H3.33301" stroke="#45556C" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <span style={{ marginLeft: '6px' }}>Back</span>
      </button>

      {/* Right: on last step show Generate Proposal; otherwise show Next */}
      {step === totalSteps && onGenerateProposal ? (
        <button
          onClick={onGenerateProposal}
          style={{
            ...nextBtnStyle,
            background: 'linear-gradient(135deg,#4E61F6,#6C7DFF)',
            padding: '0 22px',
            gap: '8px',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="8" r="3" stroke="white" strokeWidth="1.3"/>
            <path d="M8 1.5V3M8 13V14.5M1.5 8H3M13 8H14.5M3.4 3.4L4.4 4.4M11.6 11.6L12.6 12.6M12.6 3.4L11.6 4.4M4.4 11.6L3.4 12.6" stroke="white" strokeWidth="1.2" strokeLinecap="round"/>
          </svg>
          <span style={nextBtnTextStyle}>Generate Proposal</span>
        </button>
      ) : (
        <button
          onClick={onNext}
          disabled={isNextBlocked}
          style={{
            ...nextBtnStyle,
            opacity: isNextBlocked ? 0.45 : 1,
            cursor: isNextBlocked ? 'not-allowed' : 'pointer',
            background: isNextBlocked ? '#94A3B8' : '#4E61F6',
          }}
        >
          <span style={nextBtnTextStyle}>Next Step</span>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ marginLeft: '6px' }}>
            <path d="M3.33301 8H12.6663" stroke="white" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M8 3.33301L12.6667 7.99967L8 12.6663" stroke="white" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      )}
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
  background: '#FFF',
  boxSizing: 'border-box',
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
  outline: 'none',
  transition: 'opacity 0.15s',
};

const nextBtnStyle = {
  display: 'flex',
  height: '40px',
  padding: '0 18px',
  justifyContent: 'center',
  alignItems: 'center',
  borderRadius: '12px',
  background: '#4E61F6',
  border: 'none',
  transition: 'opacity 0.2s, background 0.2s',
};

const nextBtnTextStyle = {
  color: '#FFF',
  fontFamily: 'Urbanist',
  fontSize: '14px',
  fontWeight: '500',
  lineHeight: '20px'
};

export default StepNavigation;