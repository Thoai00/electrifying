import React from 'react';

/**
 * UpperProgressBar Component
 * @param {number} currentStep - The current active step number (1 through 4)
 * @param {number} totalSteps - Total number of steps
 * @param {function} onClose - Callback for the 'X' button
 * @param {function} onSaveDraft - Callback for the 'Save Draft' button
 */
const UpperProgressBar = ({ currentStep = 1, totalSteps = 4, onClose, onSaveDraft }) => {
  
  // Calculate progress percentage for the blue line
  const progressPercentage = (currentStep / totalSteps) * 100;

  const steps = [
    { number: 1, label: 'Customer & Site', icon: (color) => (
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M4.38505 10.3208C3.44187 10.8824 0.968909 12.0291 2.47511 13.4641C3.21088 14.165 4.03033 14.6664 5.06058 14.6664H10.9394C11.9697 14.6664 12.7891 14.165 13.5249 13.4641C15.0311 12.0291 12.5581 10.8824 11.6149 10.3208C9.4032 9.00376 6.5968 9.00376 4.38505 10.3208Z" stroke={color} strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M11 4.33301C11 5.98986 9.65687 7.33301 8 7.33301C6.34315 7.33301 5 5.98986 5 4.33301C5 2.67615 6.34315 1.33301 8 1.33301C9.65687 1.33301 11 2.67615 11 4.33301Z" stroke={color} strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    )},
    { number: 2, label: 'Roof & Design', icon: (color) => (
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M11.3337 8.00033C11.3337 9.84126 9.84126 11.3337 8.00033 11.3337C6.15938 11.3337 4.66699 9.84126 4.66699 8.00033C4.66699 6.15938 6.15938 4.66699 8.00033 4.66699C9.84126 4.66699 11.3337 6.15938 11.3337 8.00033Z" stroke={color} strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M7.997 2H8.003M7.9974 14H8.0034M12.2392 3.75733H12.2452M3.75606 12.2427H3.76205M3.75606 3.75765H3.76205M12.2388 12.243H12.2448M13.994 8.0004H14M2 8.0004H2.00599" stroke={color} strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    )},
    { number: 3, label: 'System Config', icon: (color) => (
       <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
         <path d="M14.212 4.76125L13.8829 4.19019C13.6341 3.7583 13.5097 3.54236 13.2979 3.45625C13.0862 3.37014 12.8467 3.43809 12.3679 3.57398L11.5544 3.80311C11.2487 3.87362 10.9279 3.83362 10.6487 3.69019L10.4241 3.56061C10.1847 3.40728 10.0006 3.18121 9.89866 2.91549L9.67606 2.25057C9.52966 1.81055 9.45646 1.59055 9.28219 1.46471C9.10799 1.33887 8.87652 1.33887 8.41359 1.33887H7.67039C7.20753 1.33887 6.97606 1.33887 6.80179 1.46471C6.62756 1.59055 6.55436 1.81055 6.40798 2.25057L6.18534 2.91549C6.08342 3.18121 5.89929 3.40728 5.6599 3.56061L5.43532 3.69019C5.15615 3.83362 4.83538 3.87362 4.52964 3.80311L3.71616 3.57398C3.23726 3.43809 2.99782 3.37014 2.7861 3.45625C2.57438 3.54236 2.44996 3.7583 2.20109 4.19019L1.87204 4.76125C1.63876 5.16609 1.52212 5.36851 1.54476 5.58399C1.5674 5.79947 1.72354 5.97311 2.03583 6.32041L2.72319 7.08886C2.89119 7.30153 3.01046 7.67219 3.01046 8.00546C3.01046 8.33886 2.89123 8.70939 2.72321 8.92213L2.03583 9.69059C1.72354 10.0379 1.5674 10.2115 1.54476 10.4271C1.52212 10.6425 1.63876 10.8449 1.87204 11.2497L2.20108 11.8208C2.44994 12.2527 2.57438 12.4687 2.7861 12.5547C2.99782 12.6409 3.23727 12.5729 3.71617 12.437L4.52962 12.2079C4.83541 12.1373 5.15624 12.1774 5.43544 12.3209L5.65999 12.4505C5.89933 12.6038 6.08342 12.8298 6.18532 13.0955L6.40798 13.7605C6.55436 14.2005 6.62756 14.4205 6.80179 14.5464C6.97606 14.6722 7.20753 14.6722 7.67039 14.6722H8.41359C8.87652 14.6722 9.10799 14.6722 9.28219 14.5464C9.45646 14.4205 9.52966 14.2005 9.67606 13.7605L9.89873 13.0955C10.0006 12.8298 10.1847 12.6038 10.4241 12.4505L10.6486 12.3209C10.9278 12.1774 11.2486 12.1373 11.5544 12.2079L12.3679 12.437C12.8467 12.5729 13.0862 12.6409 13.2979 12.5547C13.5097 12.4687 13.6341 12.2527 13.8829 11.8208L14.212 11.2497C14.4453 10.8449 14.5619 10.6425 14.5393 10.4271C14.5166 10.2115 14.3605 10.0379 14.0482 9.69059L13.3608 8.92213C13.1928 8.70939 13.0735 8.33886 13.0735 8.00546C13.0735 7.67219 13.1929 7.30153 13.3608 7.08886L14.0482 6.32041C14.3605 5.97311 14.5166 5.79947 14.5393 5.58399C14.5166 5.36851 14.4453 5.16609 14.212 4.76125Z" stroke={color} strokeLinecap="round" strokeLinejoin="round"/>
         <path d="M10.3463 8.00033C10.3463 9.28899 9.30167 10.3337 8.013 10.3337C6.72433 10.3337 5.67969 9.28899 5.67969 8.00033C5.67969 6.71166 6.72433 5.66699 8.013 5.66699C9.30167 5.66699 10.3463 6.71166 10.3463 8.00033Z" stroke={color} strokeLinecap="round" strokeLinejoin="round"/>
       </svg>
    )},
    { number: 4, label: 'Financials', icon: (color) => (
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M11.9725 5.59259C11.9725 4.16074 10.1941 3 8.00033 3C5.80653 3 4.02811 4.16074 4.02811 5.59259C4.02811 7.02447 5.11144 7.8148 8.00033 7.8148C10.8892 7.8148 12.3337 8.55553 12.3337 10.4074C12.3337 12.2593 10.3936 13 8.00033 13C5.60709 13 3.66699 11.8393 3.66699 10.4074" stroke={color} strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M8.33301 1.66699V2.80699M8.33301 14.3337V13.1937" stroke={color} strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    )}
  ];

  return (
    <div style={mainContainerStyle}>
      {/* Top Flex Layout */}
      <div style={navigationRowStyle}>
        
        {/* LEFT SECTION */}
        <div style={leftSectionStyle}>
          <button onClick={onClose} style={closeButtonStyle}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M18 6L6 18" stroke="#90A1B9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M6 6L18 18" stroke="#90A1B9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <div style={titleGroupStyle}>
            <h1 style={projectTitleStyle}>New Solar Project</h1>
            <div style={subTitleGroupStyle}>
              <span style={projectSubTitleStyle}>Customer & Site</span>
              <span style={blueDotStyle} />
              <span style={stepIndicatorStyle}>Step {currentStep}</span>
            </div>
          </div>
        </div>

        {/* CENTER SECTION */}
        <nav style={progressNavStyle}>
          {steps.map((s, index) => {
            const isActive = s.number === currentStep;
            const iconColor = isActive ? '#FFFFFF' : '#718096';
            
            return (
              <React.Fragment key={s.number}>
                <div style={isActive ? activeSegmentStyle : inactiveSegmentStyle}>
                  {s.icon(iconColor)}
                  <span style={isActive ? activeLabelStyle : inactiveLabelStyle}>
                    {s.label}
                  </span>
                </div>
                {index < steps.length - 1 && <div style={connectorBarStyle} />}
              </React.Fragment>
            );
          })}
        </nav>

        {/* RIGHT SECTION */}
        <div style={rightSectionStyle}>
          <button onClick={onSaveDraft} style={saveDraftButtonStyle}>
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M8 18L11 21L16 16" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M20 17.6073C21.4937 17.0221 23 15.6889 23 13C23 9 19.6667 8 18 8C18 6 18 2 12 2C6 2 6 6 6 8C4.33333 8 1 9 1 13C1 15.6889 2.50628 17.0221 4 17.6073" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span style={saveDraftTextStyle}>Save Draft</span>
          </button>
        </div>
      </div>

      {/* BLUE PROGRESS LINE */}
      <div style={progressBarContainerStyle}>
        <div style={{ ...progressFillStyle, width: `${progressPercentage}%` }} />
      </div>

      {/* THREE DOTS CONTAINER (Placed Bottom after the line) */}
      <div style={dotContainerLayout}>
          {[1, 2, 3].map((dot) => (
              <div 
                  key={dot} 
                  style={dot === currentStep ? activeDotStyle : inactiveDotStyle} 
              />
          ))}
      </div>
    </div>
  );
};

// --- Styles ---

const mainContainerStyle = {
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  background: 'white',
  boxSizing: 'border-box',
};

const navigationRowStyle = {
  display: 'flex',
  height: '84px',
  padding: '0 40px',
  justifyContent: 'space-between',
  alignItems: 'center',
};

/* Left Section */
const leftSectionStyle = { display: 'flex', alignItems: 'center', gap: '20px' };
const closeButtonStyle = { background: 'none', border: 'none', cursor: 'pointer', padding: 0 };
const titleGroupStyle = { display: 'flex', flexDirection: 'column', gap: '1px' };
const projectTitleStyle = { margin: 0, color: '#222F43', fontFamily: 'Urbanist', fontSize: '15px', fontWeight: '700' };
const subTitleGroupStyle = { display: 'flex', alignItems: 'center', gap: '6px' };
const projectSubTitleStyle = { color: '#718096', fontSize: '12px', fontWeight: '400', fontFamily: 'Urbanist' };
const blueDotStyle = { width: '4px', height: '4px', backgroundColor: '#4E61F6', borderRadius: '50%' };
const stepIndicatorStyle = { color: '#718096', fontSize: '12px', fontWeight: '400', fontFamily: 'Urbanist' };

/* Center Progress Pill */
const progressNavStyle = {
  display: 'flex',
  width: '705px',
  height: '46px',
  padding: '0 4px',
  alignItems: 'center',
  borderRadius: '33554400px',
  border: '1px solid rgba(45, 55, 72, 0.06)',
  background: 'rgba(247, 250, 252, 0.30)',
  boxSizing: 'border-box'
};

const commonSegmentStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  height: '38px',
  padding: '0 16px',
  borderRadius: '36px',
  boxSizing: 'border-box'
};

const activeSegmentStyle = {
  ...commonSegmentStyle,
  background: '#131927',
  boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.10)'
};

const inactiveSegmentStyle = {
  ...commonSegmentStyle,
  backgroundColor: 'transparent'
};

const connectorBarStyle = {
  width: '24px',
  height: '2px',
  borderRadius: '33554400px',
  background: '#E6E6E6',
  margin: '0 4px'
};

const activeLabelStyle = { color: '#FFFFFF', fontFamily: 'Urbanist', fontSize: '14px', fontWeight: '600' };
const inactiveLabelStyle = { color: '#718096', fontFamily: 'Urbanist', fontSize: '14px', fontWeight: '600' };

const rightSectionStyle = { display: 'flex', alignItems: 'center' };
const saveDraftButtonStyle = {
  display: 'flex',
  height: '44px',
  padding: '0 24px',
  justifyContent: 'center',
  alignItems: 'center',
  borderRadius: '12px',
  background: '#4E61F6',
  border: 'none',
  cursor: 'pointer',
  gap: '8px'
};
const saveDraftTextStyle = { color: '#FFF', fontFamily: 'Urbanist', fontSize: '14px', fontWeight: '600' };

/* Blue Progress Line */
const progressBarContainerStyle = {
  width: '100%',
  height: '2px',
  background: '#EDF2F7',
};

const progressFillStyle = {
  height: '100%',
  background: '#4E61F6',
  transition: 'width 0.4s ease-in-out'
};

/* --- THREE DOTS LAYOUT (Exact specs provided) --- */

const dotContainerLayout = {
    display: 'flex',
    height: '27px',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '8px',
    alignSelf: 'stretch',
    borderBottom: '1px solid #F8FAFC',
    background: '#FFF'
};

const activeDotStyle = {
    width: '20px',
    height: '6px',
    borderRadius: '33554400px',
    background: '#4E61F6',
    transition: 'all 0.3s ease-in-out'
};

const inactiveDotStyle = {
    width: '6px',
    height: '6px',
    borderRadius: '33554400px',
    background: '#E6E6E6',
    transition: 'all 0.3s ease-in-out'
};

export default UpperProgressBar;