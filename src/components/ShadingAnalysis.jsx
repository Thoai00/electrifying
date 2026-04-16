import React, { useState, useEffect } from 'react';

// ─── Icon Components ───────────────────────────────────────────────────────────

export const SunIcon = ({ active }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path
      d="M11.3327 8.00033C11.3327 9.84126 9.84028 11.3337 7.99935 11.3337C6.1584 11.3337 4.66602 9.84126 4.66602 8.00033C4.66602 6.15938 6.1584 4.66699 7.99935 4.66699C9.84028 4.66699 11.3327 6.15938 11.3327 8.00033Z"
      stroke={active ? '#FF6900' : '#94a3b8'}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M7.997 2H8.003M7.9974 14H8.0034M12.2392 3.75733H12.2452M3.75606 12.2427H3.76205M3.75606 3.75765H3.76205M12.2388 12.243H12.2448M13.994 8.0004H14M2 8.0004H2.00599"
      stroke={active ? '#FF6900' : '#94a3b8'}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const PoorIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none">
    <g clipPath="url(#clip0_poor)">
      <path d="M2.66086 4.84146C3.8677 2.70599 4.47111 1.63825 5.29915 1.3634C5.75465 1.2122 6.24535 1.2122 6.70085 1.3634C7.5289 1.63825 8.1323 2.70599 9.33915 4.84146C10.546 6.97695 11.1494 8.04465 10.9684 8.91465C10.8688 9.3933 10.6235 9.82745 10.2675 10.1548C9.6205 10.75 8.4137 10.75 6 10.75C3.58633 10.75 2.37949 10.75 1.73248 10.1548C1.37654 9.82745 1.1312 9.3933 1.03161 8.91465C0.850597 8.04465 1.45402 6.97695 2.66086 4.84146Z" stroke="#E7000B" strokeWidth="0.75" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M6.12109 8.5V6.5C6.12109 6.2643 6.12109 6.14645 6.04784 6.0732C5.97464 6 5.85679 6 5.62109 6" stroke="#E7000B" strokeWidth="0.75" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M5.99609 4.5H6.00059" stroke="#E7000B" strokeWidth="0.75" strokeLinecap="round" strokeLinejoin="round"/>
    </g>
    <defs>
      <clipPath id="clip0_poor"><rect width="12" height="12" fill="white"/></clipPath>
    </defs>
  </svg>
);

const TreeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none">
    <path d="M7 12.8333V5.25" stroke="#00A63E" strokeWidth="0.875" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M8.75 10.1984C9.7279 9.78142 10.5 8.86838 10.5 7.01105C10.5 4.43374 8.75 1.17773 7 1.17773C5.25 1.17773 3.5 4.43374 3.5 7.01105C3.5 8.86838 4.27211 9.78142 5.25 10.1984" stroke="#00A63E" strokeWidth="0.875" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M7 8.75033L8.45833 7.29199" stroke="#00A63E" strokeWidth="0.875" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M6.99935 7.58333L5.54102 6.125" stroke="#00A63E" strokeWidth="0.875" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M5.83398 12.833H8.16732" stroke="#00A63E" strokeWidth="0.875" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const ObjectIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none">
    <g clipPath="url(#clip0_obj)">
      <path d="M9.33398 5.83301L10.5878 6.20914C11.3888 6.44947 11.7894 6.56964 12.02 6.87962C12.2507 7.18961 12.2507 7.6078 12.2507 8.44407V12.833" stroke="#45556C" strokeWidth="0.875" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M4.66602 5.25H6.41602M4.66602 7.58333H6.41602" stroke="#45556C" strokeWidth="0.875" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M7.00065 12.8337V11.0837C7.00065 10.5337 7.00065 10.2587 6.82979 10.0879C6.65893 9.91699 6.38395 9.91699 5.83398 9.91699H5.25065C4.70068 9.91699 4.4257 9.91699 4.25484 10.0879C4.08398 10.2587 4.08398 10.5337 4.08398 11.0837V12.8337" stroke="#45556C" strokeWidth="0.875" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M1.16602 12.833H12.8327" stroke="#45556C" strokeWidth="0.875" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M1.75 12.8337V3.91872C1.75 2.45411 1.75 1.72181 2.21152 1.35847C2.67305 0.995126 3.35266 1.1924 4.71189 1.58694L7.62854 2.43354C8.44877 2.67163 8.85891 2.79067 9.09609 3.11512C9.33333 3.43958 9.33333 3.8815 9.33333 4.76533V12.8337" stroke="#45556C" strokeWidth="0.875" strokeLinecap="round" strokeLinejoin="round"/>
    </g>
    <defs>
      <clipPath id="clip0_obj"><rect width="14" height="14" fill="white"/></clipPath>
    </defs>
  </svg>
);

const HeatmapIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none">
    <path d="M12.25 12.25H5.83333C3.90843 12.25 2.94598 12.25 2.34799 11.652C1.75 11.054 1.75 10.0915 1.75 8.16667V1.75" stroke="#4E61F6" strokeWidth="0.875" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M7.58398 5.83301V12.2497" stroke="#4E61F6" strokeWidth="0.875" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M10.5 7.58301V12.2497" stroke="#4E61F6" strokeWidth="0.875" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M4.66602 7.58301V11.6663" stroke="#4E61F6" strokeWidth="0.875" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M12.25 4.65937C11.1767 4.65937 10.0288 4.80846 9.26164 3.78818C8.38822 2.6266 6.77845 2.6266 5.90502 3.78818C5.13789 4.80846 3.99002 4.65937 2.91667 4.65937H1.75" stroke="#4E61F6" strokeWidth="0.875" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const SelfShadingIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none">
    <path d="M9.91732 6.99967C9.91732 8.61049 8.61147 9.91634 7.00065 9.91634C5.38982 9.91634 4.08398 8.61049 4.08398 6.99967C4.08398 5.38885 5.38982 4.08301 7.00065 4.08301C8.61147 4.08301 9.91732 5.38885 9.91732 6.99967Z" stroke="#F54900" strokeWidth="0.875" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M6.99737 1.75H7.00263M6.99773 12.25H7.00297M10.7093 3.28766H10.7145M3.28655 10.7123H3.29179M3.28655 3.28794H3.29179M10.7089 10.7126H10.7142M12.2447 7.00035H12.25M1.75 7.00035H1.75524" stroke="#F54900" strokeWidth="0.875" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

// ─── Toggle Switch (exact SVG spec) ──────────────────────────────────────────

const ToggleSwitch = ({ active, onToggle }) => (
  <div
    onClick={onToggle}
    style={{ cursor: 'pointer', flexShrink: 0, lineHeight: 0 }}
  >
    {active ? (
      // ON state — blue with circle on right
      <svg xmlns="http://www.w3.org/2000/svg" width="44" height="24" viewBox="0 0 44 24" fill="none">
        <path d="M0 12C0 5.37258 5.37258 0 12 0H32C38.6274 0 44 5.37258 44 12C44 18.6274 38.6274 24 32 24H12C5.37258 24 0 18.6274 0 12Z" fill="#4E61F6"/>
        <circle cx="32" cy="12" r="10" fill="white"/>
      </svg>
    ) : (
      // OFF state — grey with circle on left
      <svg xmlns="http://www.w3.org/2000/svg" width="44" height="24" viewBox="0 0 44 24" fill="none">
        <path d="M0 12C0 5.37258 5.37258 0 12 0H32C38.6274 0 44 5.37258 44 12C44 18.6274 38.6274 24 32 24H12C5.37258 24 0 18.6274 0 12Z" fill="#CBD5E0"/>
        <circle cx="12" cy="12" r="10" fill="white"/>
      </svg>
    )}
  </div>
);

// ─── ToggleItem sub-component ─────────────────────────────────────────────────

const ToggleItem = ({ icon, label, defaultChecked }) => {
  const [active, setActive] = useState(defaultChecked || false);
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '8px 0',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {icon}
        <span style={{
          color: '#2D3748',
          fontFamily: 'Urbanist, sans-serif',
          fontSize: '12px',
          fontStyle: 'normal',
          fontWeight: 400,
          lineHeight: '16px',
        }}>
          {label}
        </span>
      </div>
      <ToggleSwitch active={active} onToggle={() => setActive(!active)} />
    </div>
  );
};

// ─── ShadingAnalysis Component ────────────────────────────────────────────────

const ShadingAnalysis = ({ shadingEnabled, setShadingEnabled }) => {
  const [timeValue, setTimeValue] = useState(50);
  const [maxHeight, setMaxHeight] = useState(600);

  // Compute available height dynamically (same logic as AdvancedOption)
  useEffect(() => {
    const calculateMaxHeight = () => {
      // Header ≈ 73px + progress row ≈ 16px + panel margin 20px + bar 42px + gap 8px = 159px top
      const topOffset = 159;
      // Bottom nav 73px + breathing room 16px
      const bottomOffset = 73 + 16;
      // Subtract the collapsed header row height (77px = 5px padding + 67px inner row)
      const headerRowHeight = 77;
      const available = window.innerHeight - topOffset - bottomOffset - headerRowHeight;
      setMaxHeight(Math.max(100, available));
    };

    calculateMaxHeight();
    window.addEventListener('resize', calculateMaxHeight);
    return () => window.removeEventListener('resize', calculateMaxHeight);
  }, []);

  const computeTimeLabel = (val) => {
    const totalMinutes = Math.round((val / 100) * 720);
    const hours = 6 + Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    const ampm = hours < 12 ? 'AM' : 'PM';
    const displayHour = hours > 12 ? hours - 12 : hours;
    return `${displayHour}:${mins.toString().padStart(2, '0')} ${ampm}`;
  };

  // ── Collapsed state styles ────────────────────────────────────────────────
  const collapsedOuterStyle = {
    position: 'absolute',
    top: '50px',
    left: '0px',
    zIndex: 1200,
    display: 'inline-flex',
    height: '87px',
    padding: '5px',
    flexDirection: 'column',
    alignItems: 'flex-start',
    borderRadius: '12px',
    border: '1px solid #E2E8F0',
    background: 'rgba(255, 255, 255, 0.95)',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
    fontFamily: 'Urbanist, sans-serif',
    boxSizing: 'border-box',
  };

  // ── Expanded state styles ─────────────────────────────────────────────────
  const expandedOuterStyle = {
    position: 'absolute',
    top: '50px',
    left: '0px',
    zIndex: 1200,
    display: 'inline-flex',
    padding: '5px 5px 1px 5px',
    flexDirection: 'column',
    alignItems: 'flex-start',
    borderRadius: '20px',
    border: '1px solid #E2E8F0',
    background: 'rgba(255, 255, 255, 0.95)',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
    fontFamily: 'Urbanist, sans-serif',
    boxSizing: 'border-box',
    width: '268px',
  };

  // ── Header row (always visible inside both states) ────────────────────────
  const headerRowStyle = {
    display: 'flex',
    width: '248px',
    padding: '0 12px',
    justifyContent: 'space-between',
    alignItems: 'center',
    flex: '1 0 0',
    borderRadius: '8px',
    border: '1px solid rgba(45, 55, 72, 0.06)',
    background: '#F8FAFC',
    boxSizing: 'border-box',
    minHeight: '75px',
    flexShrink: 0,
  };

  return (
    <>
      {/* Scrollbar styles matching AdvancedOption ghost scrollbar */}
      <style>{`
        .shading-analysis-scroll::-webkit-scrollbar {
          width: 2px;
        }
        .shading-analysis-scroll::-webkit-scrollbar-track {
          background: transparent;
          margin: 12px 0;
        }
        .shading-analysis-scroll::-webkit-scrollbar-thumb {
          background: rgba(148, 163, 184, 0.25);
          border-radius: 99px;
        }
        .shading-analysis-scroll::-webkit-scrollbar-thumb:hover {
          background: rgba(148, 163, 184, 0.5);
        }
      `}</style>

      <div style={shadingEnabled ? expandedOuterStyle : collapsedOuterStyle}>

        {/* ── Header row — always visible ── */}
        <div style={headerRowStyle}>
          {/* Left: icon + label */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            
            <span style={{
             
              fontFamily: 'Urbanist, sans-serif',
              fontSize: '14px',
              fontStyle: 'normal',
              fontWeight:  400,
              lineHeight: '20px',
            }}>
              Shading Analysis
            </span>
          </div>

          {/* Right: toggle */}
          <ToggleSwitch
            active={shadingEnabled}
            onToggle={(e) => {
              if (e && e.stopPropagation) e.stopPropagation();
              setShadingEnabled(!shadingEnabled);
            }}
          />
        </div>

        {/* ── Expanded scrollable content — only when ON ── */}
        {shadingEnabled && (
          <div
            className="shading-analysis-scroll"
            style={{
              width: '258px',
              maxHeight: `${maxHeight}px`,
              overflowY: 'auto',
              paddingTop: '14px',
              paddingBottom: '8px',
              paddingLeft: '2px',
              paddingRight: '2px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              boxSizing: 'border-box',
              // Firefox
              scrollbarWidth: 'thin',
              scrollbarColor: 'rgba(148, 163, 184, 0.25) transparent',
            }}
          >
            {/* ── Section header: icon + "Shading Analysis" bold ── */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingLeft: '4px' }}>
              <SunIcon active={true} />
              <span style={{
                color: '#2D3748',
                fontFamily: 'Urbanist, sans-serif',
                fontSize: '14px',
                fontStyle: 'normal',
                fontWeight: 700,
                lineHeight: '20px',
              }}>
                Shading Analysis
              </span>
            </div>

            {/* ── Annual Shading Loss ── */}
            <div style={{ paddingLeft: '4px', paddingRight: '4px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{
                  color: '#718096',
                  fontFamily: 'Urbanist, sans-serif',
                  fontSize: '12px',
                  fontStyle: 'normal',
                  fontWeight: 400,
                  lineHeight: '16px',
                }}>
                  Annual Shading Loss
                </span>
                <span style={{
                  color: '#E7000B',
                  fontFamily: 'Urbanist, sans-serif',
                  fontSize: '18px',
                  fontStyle: 'normal',
                  fontWeight: 700,
                  lineHeight: '28px',
                }}>
                  25.0%
                </span>
              </div>
              {/* Progress bar */}
              <div style={{
                width: '100%',
                height: '6px',
                backgroundColor: '#EDF2F7',
                borderRadius: '99px',
                overflow: 'hidden',
              }}>
                <div style={{
                  width: '25%',
                  height: '100%',
                  backgroundColor: '#E7000B',
                  borderRadius: '99px',
                }} />
              </div>
            </div>

            {/* ── Energy Loss + Status cards ── */}
            <div style={{ display: 'flex', gap: '8px', paddingLeft: '4px', paddingRight: '4px' }}>
              {/* Energy Loss */}
              <div style={{
                flex: 1,
                backgroundColor: '#FFF5F5',
                padding: '10px 12px',
                borderRadius: '12px',
              }}>
                <div style={{
                  color: '#718096',
                  fontFamily: 'Urbanist, sans-serif',
                  fontSize: '10px',
                  fontStyle: 'normal',
                  fontWeight: 400,
                  lineHeight: '15px',
                  marginBottom: '4px',
                }}>
                  Energy Loss
                </div>
                <div style={{
                  color: '#1A202C',
                  fontFamily: 'Urbanist, sans-serif',
                  fontSize: '14px',
                  fontWeight: 700,
                  lineHeight: '20px',
                }}>
                  0 kWh/yr
                </div>
              </div>

              {/* Status */}
              <div style={{
                flex: 1,
                backgroundColor: '#FFFBEB',
                padding: '10px 12px',
                borderRadius: '12px',
              }}>
                <div style={{
                  color: '#718096',
                  fontFamily: 'Urbanist, sans-serif',
                  fontSize: '10px',
                  fontStyle: 'normal',
                  fontWeight: 400,
                  lineHeight: '15px',
                  marginBottom: '4px',
                }}>
                  Status
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <PoorIcon />
                  <span style={{
                    color: '#1A202C',
                    fontFamily: 'Urbanist, sans-serif',
                    fontSize: '14px',
                    fontWeight: 700,
                    lineHeight: '20px',
                  }}>
                    Poor
                  </span>
                </div>
              </div>
            </div>

            {/* ── Time of Day slider ── */}
            <div style={{
              backgroundColor: '#EEF2FF',
              padding: '12px 14px',
              borderRadius: '16px',
              marginLeft: '4px',
              marginRight: '4px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{
                  color: '#45556C',
                  fontFamily: 'Urbanist, sans-serif',
                  fontSize: '12px',
                  fontWeight: 600,
                  lineHeight: '16px',
                }}>
                  Time of Day
                </span>
                <span style={{
                  color: '#4E61F6',
                  fontFamily: 'Urbanist, sans-serif',
                  fontWeight: 700,
                  fontSize: '12px',
                  lineHeight: '16px',
                }}>
                  {computeTimeLabel(timeValue)}
                </span>
              </div>
              <input
                type="range"
                value={timeValue}
                onChange={(e) => setTimeValue(parseInt(e.target.value))}
                style={{ width: '100%', accentColor: '#4E61F6', cursor: 'pointer', margin: 0 }}
              />
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginTop: '6px',
                color: '#94a3b8',
                fontFamily: 'Urbanist, sans-serif',
                fontSize: '10px',
                fontWeight: 400,
                lineHeight: '15px',
              }}>
                <span>6:00 AM</span>
                <span>12:00 PM</span>
                <span>6:00 PM</span>
              </div>
            </div>

            {/* ── Divider ── */}
            <div style={{
              height: '1px',
              backgroundColor: '#F1F5F9',
              marginLeft: '4px',
              marginRight: '4px',
            }} />

            {/* ── Toggle items ── */}
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0px',
              paddingLeft: '4px',
              paddingRight: '4px',
            }}>
              <ToggleItem icon={<TreeIcon />} label="Show Trees" defaultChecked />
              <ToggleItem icon={<ObjectIcon />} label="Show Objects" defaultChecked />
              <ToggleItem icon={<HeatmapIcon />} label="Heatmap Overlay" defaultChecked />
              <ToggleItem icon={<SelfShadingIcon />} label="Self-Shading" defaultChecked />
            </div>

            {/* Bottom breathing room */}
            <div style={{ height: '4px', flexShrink: 0 }} />
          </div>
        )}
      </div>
    </>
  );
};

export default ShadingAnalysis;