import React, { useState } from 'react';
import MenuOption from './rightside/MenuOption';
import SolarOption from './rightside/SolarOption';
import BatteryOption from './rightside/BatteryOption';
import InverterOption from './rightside/InverterOption';
import GiftOption from './rightside/GiftOption';

// ─── Each tab has its own Figma-specified panel width ─────────────────────────
const TAB_WIDTHS = {
  menu:    '324px',
  solar:   '324px',
  battery: '325px',
  leaf:    '324px',
  gift:    '497px',
};

const ChevronLeft = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
    <rect x="24" y="24" width="24" height="24" rx="5" transform="rotate(180 24 24)" fill="white"/>
    <path d="M12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2Z" stroke="white" strokeWidth="1.5"/>
    <path d="M13.5 16C13.5 16 10.5 13.054 10.5 12C10.5 10.9459 13.5 8 13.5 8" stroke="#131927" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const RightSide = ({
  setIsHoveringUI, setIsDropdownOpen, activeTab, setActiveTab, roofAzimuth, roofPitch, onSolarSettingsChange,
  recommendedTilt, recommendedDualTilt, recommendedAzimuth,
  defaultMounting, defaultTilt, defaultOrientation, defaultAzimuth,
  editingArrayId, editingMounting, editingTilt, editingOrientation, editingAzimuth,
  product, defaultProduct, onProductChange,
  lat, shadingLossPct, solarInsights,
}) => {
  const [hoveredTab, setHoveredTab] = useState(null);

  const renderContent = () => {
    switch (activeTab) {
      case 'menu':    return <MenuOption type="content" />;
      case 'solar':
        return (
          <SolarOption
            // Remounts whenever the thing being edited changes (a different
            // array gets selected, or the selection is cleared back to
            // "defaults for next placement") so its fields re-seed cleanly.
            key={editingArrayId || 'defaults'}
            type="content" roofAzimuth={roofAzimuth} roofPitch={roofPitch} onSettingsChange={onSolarSettingsChange}
            recommendedTilt={recommendedTilt} recommendedDualTilt={recommendedDualTilt} recommendedAzimuth={recommendedAzimuth}
            defaultMounting={defaultMounting} defaultTilt={defaultTilt} defaultOrientation={defaultOrientation} defaultAzimuth={defaultAzimuth}
            editingArrayId={editingArrayId} editingMounting={editingMounting} editingTilt={editingTilt} editingOrientation={editingOrientation} editingAzimuth={editingAzimuth}
            product={product} defaultProduct={defaultProduct} onProductChange={onProductChange}
            lat={lat} shadingLossPct={shadingLossPct} solarInsights={solarInsights}
          />
        );
      case 'battery': return <BatteryOption type="content" />;
      case 'leaf':    return <InverterOption type="content" />;
      case 'gift':    return <GiftOption type="content" />;
      default:        return null;
    }
  };

  const handleTabClick = (id) => {
    if (activeTab === id) {
      setActiveTab(null);
      if (setIsDropdownOpen) setIsDropdownOpen(false);
    } else {
      setActiveTab(id);
      if (setIsDropdownOpen) setIsDropdownOpen(id !== 'menu' && id !== 'gift');
    }
  };

  const getOptionStyle = (tabName) => {
    const isActive  = activeTab === tabName;
    const isHovered = hoveredTab === tabName;
    return {
      display: 'flex',
      width: '40px',
      height: '40px',
      padding: '8px',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: isActive ? '#EEEFFF' : isHovered ? '#F8FAFC' : 'transparent',
      borderRadius: '12px',
      transition: 'all 0.2s ease-in-out',
      cursor: 'pointer',
      position: 'relative',
      boxSizing: 'border-box',
      flexShrink: 0,
    };
  };

  const ActiveIndicator = ({ isActive }) => (
    <div style={{
      position: 'absolute',
      right: '-10px',
      top: '50%',
      transform: isActive ? 'translateY(-50%) scaleY(1)' : 'translateY(-50%) scaleY(0)',
      width: '4px',
      height: '24px',
      backgroundColor: '#4E61F6',
      borderRadius: '33554400px 0 0 33554400px',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      opacity: isActive ? 1 : 0,
    }} />
  );

  const tabs = [
    { id: 'menu',    Component: MenuOption },
    { id: 'solar',   Component: SolarOption },
    { id: 'battery', Component: BatteryOption },
    { id: 'leaf',    Component: InverterOption },
    { id: 'gift',    Component: GiftOption },
  ];

  const panelWidth = activeTab ? TAB_WIDTHS[activeTab] : '0px';

  return (
    <div
      style={mainWrapper}
      onMouseEnter={() => setIsHoveringUI && setIsHoveringUI(true)}
      onMouseLeave={() => {
        setIsHoveringUI && setIsHoveringUI(false);
        setHoveredTab(null);
      }}
    >
      <div style={controlGroup}>

        {/* Back button */}
        <div
          style={{
            ...backTab,
            opacity: activeTab ? 1 : 0.4,
            cursor: activeTab ? 'pointer' : 'default',
            backgroundColor: hoveredTab === 'back' && activeTab ? '#F8FAFC' : '#fff',
          }}
          onClick={() => {
            setActiveTab(null);
            if (setIsDropdownOpen) setIsDropdownOpen(false);
          }}
          onMouseEnter={() => setHoveredTab('back')}
          onMouseLeave={() => setHoveredTab(null)}
        >
          <div style={{ width: '24px', height: '24px', borderRadius: '5px', transform: 'rotate(-180deg)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <ChevronLeft />
          </div>
        </div>

        {/* Icon bar */}
        <div style={iconBar}>
          {tabs.map(({ id, Component }) => (
            <div key={id} style={getOptionStyle(id)} onClick={() => handleTabClick(id)} onMouseEnter={() => setHoveredTab(id)} onMouseLeave={() => setHoveredTab(null)}>
              <div style={{ width: '20px', height: '20px', marginTop: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Component isActive={activeTab === id} type="icon" />
              </div>
              <ActiveIndicator isActive={activeTab === id} />
            </div>
          ))}
        </div>
      </div>

      {/*
        ── Details panel ──
        Height is capped at calc(100vh - 220px) to ensure it never overlaps
        the MapToolbar at the bottom or the UpperProgressBar at the top.
      */}
      <div style={{
        ...detailsPanel,
        width:      activeTab ? panelWidth : '0px',
        maxHeight:  activeTab ? 'calc(100vh - 220px)' : '0px',
        opacity:    activeTab ? 1          : 0,
        transform:  activeTab ? 'translateX(0)' : 'translateX(-20px)',
        marginLeft: activeTab ? '12px'     : '0px',
        visibility: activeTab ? 'visible'  : 'hidden',
        pointerEvents: activeTab ? 'auto'  : 'none',
      }}>
        <div style={{
          width: panelWidth,
          maxHeight: 'calc(100vh - 220px)',
          overflowY: 'auto',
          overflowX: 'hidden',
          boxSizing: 'border-box',
          scrollbarWidth: 'thin',
          scrollbarColor: '#E2E8F0 transparent',
        }}>
          {renderContent()}
        </div>
      </div>
    </div>
  );
};

// ─── STYLES ───────────────────────────────────────────────────────────────────

const mainWrapper = {
  position: 'absolute',
  right: '24px',
  top: '16px',               // tighter top, matches LeftSide
  // ── FIX: z-index 5500 — above MapToolbar (5000) ──────────────────────────
  zIndex: 5500,
  display: 'flex',
  flexDirection: 'row',
  alignItems: 'flex-start',
  pointerEvents: 'auto',
  fontFamily: 'Urbanist, sans-serif',
};

const controlGroup = {
  display: 'flex',
  flexDirection: 'row',
  alignItems: 'center',
  gap: '12px',
};

const backTab = {
  width: '32px',
  height: '36px',
  backgroundColor: '#fff',
  borderRadius: '8px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  boxShadow: '0 4px 10px rgba(0,0,0,0.05)',
  border: '1px solid #f1f5f9',
  transition: 'all 0.2s ease',
  zIndex: 15,
  flexShrink: 0,
};

const iconBar = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  width: '60px',
  padding: '10px',
  gap: '20px',
  borderRadius: '12px',
  borderRight: '1px solid #F1F5F9',
  background: '#FFF',
  boxShadow: '0 10px 30px rgba(0,0,0,0.08)',
  boxSizing: 'border-box',
  zIndex: 10,
};

const detailsPanel = {
  backgroundColor: '#fff',
  borderRadius: '12px',
  boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
  border: '1px solid #f1f5f9',
  overflow: 'hidden',
  transition: [
    'width 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.1)',
    'max-height 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.1)',
    'opacity 0.3s ease',
    'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.1)',
    'margin-left 0.4s ease',
    'visibility 0s',
  ].join(', '),
};

export default RightSide;