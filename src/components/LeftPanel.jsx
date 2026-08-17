import React, { useState, useRef, useCallback } from 'react';
import ShadingAnalysis from './ShadingAnalysis';
import AdvancedOption  from './AdvancedOption';
import DesignsPanel    from './DesignsPanel';

/**
 * LeftPanel — Step 3 overlay (top-left of the map)
 *
 * All shading state is owned by App.jsx and flows down as controlled props.
 * shadingLossPct / energyLossKwh MUST flow as null when no API data exists —
 * never apply defaults here, it breaks the "real data vs estimate" distinction.
 */
const LeftPanel = ({
  onBack,
  activeMap,
  nearmapApiKey,
  googleSolarApiKey,
  onRestartDesign,
  onRecalculate,
  onObstructionAdded,
  onTreeAdded,
  onTreeRemoved,
  onTrimAdded,
  onRegisterCancelTrimmer,
  onPushUndoHistory,
  // ── Controlled shading state (all owned by App.jsx) ──
  shadingEnabled,
  setShadingEnabled,
  shadingToggles,
  setShadingToggles,
  shadingTimeValue,
  setShadingTimeValue,
  // CRITICAL: DO NOT add default values — null = no data yet
  shadingLossPct,
  energyLossKwh,
  shadingSource,
  solarInsights,
  // ── Real per-pixel shading (Google Solar API dataLayers) ──
  realShadeGrid,
  realFluxMap,
  dataLayersStatus,
  onSunRaySelect,
  // ── Location / roof (for ShadingAnalysis sun-path only) ──
  confirmedLat  = null,
  confirmedLng  = null,
  pitchDeg      = 20,
  azimuthDeg    = 180,
  roofAreaSqm   = 80,
  treeCount     = 0,
  obstCount     = 0,
  treeHeightM   = 8,
  setTreeHeightM,
  // Which wizard step this panel is rendered in — controls which
  // Advanced-panel actions are shown (e.g. Duplicate Project is step-5 only).
  step,
  onDuplicateProject,
  // ── Designs tab (step 5 only) — multiple layout/equipment variants ──
  designs         = [],
  activeDesignId  = null,
  onSwitchDesign,
  panels          = [],
  mppts           = [],
  onChangeSolarModel,
}) => {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [shadingOpen,  setShadingOpen]  = useState(false);
  const [designsOpen,  setDesignsOpen]  = useState(false);
  const showDesignsTab = step === 5;

  const cancelTrimmerRef = useRef(null);
  const handleRegister = useCallback((fn) => {
    cancelTrimmerRef.current = fn;
    onRegisterCancelTrimmer?.(fn);
  }, [onRegisterCancelTrimmer]);

  const resolvedLat = confirmedLat != null ? confirmedLat : -33.8688;
  const resolvedLng = confirmedLng != null ? confirmedLng : 151.2093;

  const containerStyle = {
    position:   'absolute',
    top:        '20px',
    left:       '20px',
    // Above LeftSide (5500, rendered below this in Step 5) so an open
    // Shading Analysis / Advanced dropdown always draws over it instead of
    // being clipped underneath.
    zIndex:     5600,
    display:    'flex',
    gap:        '12px',
    alignItems: 'flex-start',
    fontFamily: '"Urbanist", sans-serif',
  };

  const tabBarStyle = {
    display:        'flex',
    width:          showDesignsTab ? '392px' : '272px',
    height:         '42px',
    padding:        '0 4px',
    alignItems:     'center',
    gap:            '4px',
    flexShrink:     0,
    borderRadius:   '16px',
    border:         '1px solid rgba(45,55,72,0.06)',
    background:     'rgba(255,255,255,0.92)',
    boxShadow:      '0 1px 3px rgba(0,0,0,0.10)',
    boxSizing:      'border-box',
    backdropFilter: 'blur(8px)',
  };

  const labelStyle = {
    color:      '#45556C',
    fontFamily: 'Urbanist,sans-serif',
    fontSize:   '12px',
    fontWeight: 400,
    lineHeight: '16px',
    whiteSpace: 'nowrap',
  };

  const tabBtnStyle = (active) => ({
    display:         'flex',
    alignItems:      'center',
    gap:             '4px',
    padding:         '0 8px',
    height:          '34px',
    borderRadius:    '12px',
    cursor:          'pointer',
    backgroundColor: active ? 'rgba(45,55,72,0.07)' : 'transparent',
    transition:      'background 0.15s',
    flex:             1,
    justifyContent:  'center',
    userSelect:      'none',
  });

  const chevronStyle = (open) => ({
    transform:  open ? 'rotate(180deg)' : 'none',
    transition: 'transform 0.2s',
    flexShrink:  0,
  });

  return (
    <div style={containerStyle}>
      <div style={{ position: 'relative' }}>

        {/* ── Tab bar ── */}
        <div style={tabBarStyle}>

          {/* Shading Analysis tab */}
          <div
            style={tabBtnStyle(shadingOpen)}
            onClick={() => { setShadingOpen(v => !v); setAdvancedOpen(false); setDesignsOpen(false); }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M11.7195 6.47344C11.384 6.38209 11.0309 6.33333 10.6663 6.33333C8.97754 6.33333 7.53314 7.37993 6.94647 8.85987M11.7195 6.47344C13.4177 6.93573 14.6663 8.48873 14.6663 10.3333C14.6663 12.5425 12.8755 14.3333 10.6663 14.3333C9.64187 14.3333 8.70734 13.9482 7.99967 13.3148M11.7195 6.47344C11.9003 6.01745 11.9997 5.52033 11.9997 5C11.9997 2.79086 10.2088 1 7.99967 1C5.79053 1 3.99967 2.79086 3.99967 5C3.99967 5.52033 4.09903 6.01745 4.27979 6.47344M6.94647 8.85987C6.76567 9.31587 6.66634 9.813 6.66634 10.3333C6.66634 11.518 7.18134 12.5824 7.99967 13.3148M6.94647 8.85987C5.72731 8.528 4.73987 7.634 4.27979 6.47344M7.99967 13.3148C7.29201 13.9482 6.35748 14.3333 5.33301 14.3333C3.12387 14.3333 1.33301 12.5425 1.33301 10.3333C1.33301 8.48873 2.58163 6.93573 4.27979 6.47344"
                stroke="#45556C" strokeLinecap="round"/>
            </svg>
            <span style={labelStyle}>Shading Analysis</span>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none" style={chevronStyle(shadingOpen)}>
              <path d="M12 6C12 6 9.054 10 8 10C6.946 10 4 6 4 6" stroke="#45556C" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>

          {/* Advanced tab */}
          <div
            style={tabBtnStyle(advancedOpen)}
            onClick={() => { setAdvancedOpen(v => !v); setShadingOpen(false); setDesignsOpen(false); }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 4.667H4" stroke="#45556C" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2 11.333H6" stroke="#45556C" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M12 11.333H14" stroke="#45556C" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M10 4.667H14" stroke="#45556C" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M4 4.667C4 4.046 4 3.735 4.101 3.49C4.237 3.163 4.496 2.904 4.823 2.768C5.068 2.667 5.379 2.667 6 2.667C6.621 2.667 6.932 2.667 7.177 2.768C7.504 2.904 7.763 3.163 7.899 3.49C8 3.735 8 4.046 8 4.667C8 5.288 8 5.599 7.899 5.844C7.763 6.171 7.504 6.43 7.177 6.565C6.932 6.667 6.621 6.667 6 6.667C5.379 6.667 5.068 6.667 4.823 6.565C4.496 6.43 4.237 6.171 4.101 5.844C4 5.599 4 5.288 4 4.667Z" stroke="#45556C"/>
              <path d="M8 11.333C8 10.712 8 10.401 8.101 10.156C8.237 9.829 8.496 9.57 8.823 9.435C9.068 9.333 9.379 9.333 10 9.333C10.621 9.333 10.932 9.333 11.177 9.435C11.504 9.57 11.763 9.829 11.899 10.156C12 10.401 12 10.712 12 11.333C12 11.954 12 12.265 11.899 12.51C11.763 12.837 11.504 13.096 11.177 13.232C10.932 13.333 10.621 13.333 10 13.333C9.379 13.333 9.068 13.333 8.823 13.232C8.496 13.096 8.237 12.837 8.101 12.51C8 12.265 8 11.954 8 11.333Z" stroke="#45556C"/>
            </svg>
            <span style={labelStyle}>Advanced</span>
          </div>

          {/* Designs tab — step 5 only */}
          {showDesignsTab && (
            <div
              style={tabBtnStyle(designsOpen)}
              onClick={() => { setDesignsOpen(v => !v); setShadingOpen(false); setAdvancedOpen(false); }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="1.5" y="1.5" width="6" height="6" rx="1.3" stroke="#45556C" strokeLinecap="round" strokeLinejoin="round"/>
                <rect x="8.5" y="8.5" width="6" height="6" rx="1.3" stroke="#45556C" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M8.5 4.5H11.5C12.6046 4.5 13.5 5.39543 13.5 6.5V8.5M7.5 11.5H4.5C3.39543 11.5 2.5 10.6046 2.5 9.5V7.5" stroke="#45556C" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span style={labelStyle}>Designs</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none" style={chevronStyle(designsOpen)}>
                <path d="M12 6C12 6 9.054 10 8 10C6.946 10 4 6 4 6" stroke="#45556C" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          )}
        </div>

        {/* ── Shading Analysis dropdown ── */}
        {shadingOpen && (
          <div style={{ position: 'absolute', top: '50px', left: '0px', zIndex: 1200 }}>
            <ShadingAnalysis
              shadingEnabled={shadingEnabled}
              setShadingEnabled={setShadingEnabled}
              shadingToggles={shadingToggles}
              setShadingToggles={setShadingToggles}
              shadingTimeValue={shadingTimeValue}
              setShadingTimeValue={setShadingTimeValue}
              shadingLossPct={shadingLossPct}
              energyLossKwh={energyLossKwh}
              shadingSource={shadingSource}
              solarInsights={solarInsights}
              realShadeGrid={realShadeGrid}
              realFluxMap={realFluxMap}
              dataLayersStatus={dataLayersStatus}
              onSunRaySelect={onSunRaySelect}
              lat={resolvedLat}
              lng={resolvedLng}
              pitchDeg={pitchDeg}
              azimuthDeg={azimuthDeg}
              roofAreaSqm={roofAreaSqm}
              treeCount={treeCount}
              obstCount={obstCount}
              treeHeightM={treeHeightM}
              setTreeHeightM={setTreeHeightM}
            />
          </div>
        )}

        {/* ── Designs dropdown ── */}
        {showDesignsTab && (
          <DesignsPanel
            designsOpen={designsOpen}
            designs={designs}
            activeDesignId={activeDesignId}
            panels={panels}
            mppts={mppts}
            onSwitchDesign={onSwitchDesign}
            onChangeSolarModel={onChangeSolarModel}
          />
        )}

        {/* ── Advanced dropdown ── */}
        <AdvancedOption
          advancedOpen={advancedOpen}
          activeMap={activeMap}
          nearmapApiKey={nearmapApiKey}
          googleSolarApiKey={googleSolarApiKey}
          confirmedLat={confirmedLat}
          confirmedLng={confirmedLng}
          onAnnotationClick={() => {
            if (activeMap?.pm) {
              activeMap.pm.disableDraw();
              activeMap.pm.enableDraw('Text');
              setAdvancedOpen(false);
            }
          }}
          onRestartDesign={() => onRestartDesign?.()}
          onRecalculate={() => onRecalculate?.()}
          onObstructionAdded={onObstructionAdded}
          onTreeAdded={onTreeAdded}
          onTreeRemoved={onTreeRemoved}
          onTrimAdded={onTrimAdded}
          onRegisterCancelTrimmer={handleRegister}
          onPushUndoHistory={onPushUndoHistory}
          setShadingEnabled={setShadingEnabled}
          setShadingToggles={setShadingToggles}
          showDuplicateProject={step===5}
          onDuplicateProject={onDuplicateProject}
        />
      </div>

      {/* ── Done button ── */}
      <button
        onClick={onBack}
        style={{
          display:        'flex',
          height:         '42px',
          padding:        '0 16px',
          justifyContent: 'center',
          alignItems:     'center',
          borderRadius:   '14px',
          background:     '#4E61F6',
          border:         'none',
          cursor:         'pointer',
          color:          '#FFF',
          fontFamily:     'Urbanist,sans-serif',
          fontSize:       '14px',
          fontWeight:     600,
          lineHeight:     '20px',
          boxShadow:      '0 4px 14px rgba(78,97,246,0.35)',
          transition:     'transform 0.1s, box-shadow 0.1s',
          whiteSpace:     'nowrap',
          flexShrink:      0,
        }}
        onMouseDown={e  => { e.currentTarget.style.transform = 'scale(0.96)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(78,97,246,0.25)'; }}
        onMouseUp={e    => { e.currentTarget.style.transform = 'scale(1)';    e.currentTarget.style.boxShadow = '0 4px 14px rgba(78,97,246,0.35)'; }}
        onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)';    e.currentTarget.style.boxShadow = '0 4px 14px rgba(78,97,246,0.35)'; }}
      >
        Done
      </button>
    </div>
  );
};

export default LeftPanel;