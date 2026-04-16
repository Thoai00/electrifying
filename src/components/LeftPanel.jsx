import React, { useState, useRef, useCallback } from 'react';
import ShadingAnalysis from './ShadingAnalysis';
import AdvancedOption from './AdvancedOption';

const LeftPanel = ({
  onBack, activeMap, nearmapApiKey,
  onRestartDesign, onRecalculate,
  onObstructionAdded, onTreeAdded, onTreeRemoved, onTrimAdded,
  // BottomToolbar needs to call cancelTrimmer — we broker the ref here
  onRegisterCancelTrimmer,
}) => {
  const [advancedOpen, setAdvancedOpen]     = useState(false);
  const [shadingOpen,  setShadingOpen]      = useState(false);
  const [shadingEnabled, setShadingEnabled] = useState(false);

  // Store the cancelTrimmer fn from AdvancedOption so BottomToolbar can use it
  const cancelTrimmerRef = useRef(null);
  const handleRegister = useCallback((fn) => {
    cancelTrimmerRef.current = fn;
    // Also forward up to App if needed
    onRegisterCancelTrimmer?.(fn);
  }, [onRegisterCancelTrimmer]);

  const cs = { position: 'absolute', top: '20px', left: '20px', zIndex: 1100, display: 'flex', gap: '12px', alignItems: 'flex-start', fontFamily: '"Urbanist",sans-serif' };
  const mb = { display: 'flex', width: '272px', height: '42px', padding: '0 4px', alignItems: 'center', gap: '4px', flexShrink: 0, borderRadius: '16px', border: '1px solid rgba(45,55,72,0.06)', background: 'rgba(255,255,255,0.90)', boxShadow: '0 1px 3px 0 rgba(0,0,0,0.10)', boxSizing: 'border-box' };
  const ls = { color: '#45556C', textAlign: 'center', fontFamily: 'Urbanist,sans-serif', fontSize: '12px', fontWeight: 400, lineHeight: '16px', whiteSpace: 'nowrap' };
  const bs = a => ({ display: 'flex', alignItems: 'center', gap: '4px', padding: '0 8px', height: '34px', borderRadius: '12px', cursor: 'pointer', backgroundColor: a ? 'rgba(45,55,72,0.05)' : 'transparent', transition: 'background 0.15s', flex: 1, justifyContent: 'center' });

  return (
    <div style={cs}>
      <div style={{ position: 'relative' }}>
        <div style={mb}>
          <div style={bs(shadingOpen)} onClick={() => { setShadingOpen(!shadingOpen); setAdvancedOpen(false); }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M11.7195 6.47344C11.384 6.38209 11.0309 6.33333 10.6663 6.33333C8.97754 6.33333 7.53314 7.37993 6.94647 8.85987M11.7195 6.47344C13.4177 6.93573 14.6663 8.48873 14.6663 10.3333C14.6663 12.5425 12.8755 14.3333 10.6663 14.3333C9.64187 14.3333 8.70734 13.9482 7.99967 13.3148M11.7195 6.47344C11.9003 6.01745 11.9997 5.52033 11.9997 5C11.9997 2.79086 10.2088 1 7.99967 1C5.79053 1 3.99967 2.79086 3.99967 5C3.99967 5.52033 4.09903 6.01745 4.27979 6.47344M6.94647 8.85987C6.76567 9.31587 6.66634 9.813 6.66634 10.3333C6.66634 11.518 7.18134 12.5824 7.99967 13.3148M6.94647 8.85987C5.72731 8.528 4.73987 7.634 4.27979 6.47344M7.99967 13.3148C7.29201 13.9482 6.35748 14.3333 5.33301 14.3333C3.12387 14.3333 1.33301 12.5425 1.33301 10.3333C1.33301 8.48873 2.58163 6.93573 4.27979 6.47344" stroke="#45556C" strokeLinecap="round"/>
            </svg>
            <span style={ls}>Shading Analysis</span>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none"
              style={{ transform: shadingOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
              <path d="M12 6.00003C12 6.00003 9.05407 10 8 10C6.94587 10 4 6 4 6" stroke="#45556C" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div style={bs(advancedOpen)} onClick={() => { setAdvancedOpen(!advancedOpen); setShadingOpen(false); }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 4.66699H4" stroke="#45556C" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2 11.333H6" stroke="#45556C" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M12 11.333H14" stroke="#45556C" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M10 4.66699H14" stroke="#45556C" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M4 4.66699C4 4.04574 4 3.73511 4.10149 3.49008C4.23682 3.16338 4.49639 2.90381 4.82309 2.76849C5.06812 2.66699 5.37875 2.66699 6 2.66699C6.62125 2.66699 6.93187 2.66699 7.17693 2.76849C7.5036 2.90381 7.7632 3.16338 7.89853 3.49008C8 3.73511 8 4.04574 8 4.66699C8 5.28825 8 5.59887 7.89853 5.84391C7.7632 6.17061 7.5036 6.43017 7.17693 6.5655C6.93187 6.66699 6.62125 6.66699 6 6.66699C5.37875 6.66699 5.06812 6.66699 4.82309 6.5655C4.49639 6.43017 4.23682 6.17061 4.10149 5.84391C4 5.59887 4 5.28825 4 4.66699Z" stroke="#45556C"/>
              <path d="M8 11.333C8 10.7117 8 10.4011 8.10147 10.1561C8.2368 9.82941 8.4964 9.56981 8.82307 9.43447C9.06813 9.33301 9.37873 9.33301 10 9.33301C10.6213 9.33301 10.9319 9.33301 11.1769 9.43447C11.5036 9.56981 11.7632 9.82941 11.8985 10.1561C12 10.4011 12 10.7117 12 11.333C12 11.9543 12 12.2649 11.8985 12.5099C11.7632 12.8366 11.5036 13.0962 11.1769 13.2315C10.9319 13.333 10.6213 13.333 10 13.333C9.37873 13.333 9.06813 13.333 8.82307 13.2315C8.4964 13.0962 8.2368 12.8366 8.10147 12.5099C8 12.2649 8 11.9543 8 11.333Z" stroke="#45556C"/>
            </svg>
            <span style={ls}>Advanced</span>
          </div>
        </div>

        {shadingOpen && <ShadingAnalysis shadingEnabled={shadingEnabled} setShadingEnabled={setShadingEnabled} />}

        <AdvancedOption
          advancedOpen={advancedOpen}
          activeMap={activeMap}
          nearmapApiKey={nearmapApiKey}
          onAnnotationClick={() => {
            if (activeMap?.pm) { activeMap.pm.disableDraw(); activeMap.pm.enableDraw('Text'); setAdvancedOpen(false); }
          }}
          onRestartDesign={() => onRestartDesign?.()}
          onRecalculate={() => onRecalculate?.()}
          onObstructionAdded={onObstructionAdded}
          onTreeAdded={onTreeAdded}
          onTreeRemoved={onTreeRemoved}
          onTrimAdded={onTrimAdded}
          onRegisterCancelTrimmer={handleRegister}
        />
      </div>

      <button onClick={onBack}
        style={{ display: 'flex', height: '40px', padding: '12px', justifyContent: 'center', alignItems: 'center', borderRadius: '12px', background: '#4E61F6', border: 'none', cursor: 'pointer', color: '#FFF', fontFamily: 'Urbanist,sans-serif', fontSize: '14px', fontWeight: 500, lineHeight: '20px', boxShadow: '0 4px 10px rgba(78,97,246,0.3)', transition: 'transform 0.1s', whiteSpace: 'nowrap' }}
        onMouseDown={e => e.currentTarget.style.transform = 'scale(0.96)'}
        onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
      >Done</button>
    </div>
  );
};

export default LeftPanel;