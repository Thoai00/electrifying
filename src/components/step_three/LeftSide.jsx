import React, { useState } from 'react';
import SolarDropdown from './leftside/SolarDropdown';
import BatteryDropdown from './leftside/BatteryDropdown';
import MenuDropdown from './leftside/MenuDropdown';
import InverterDropdown from './leftside/InverterDropdown';
import GiftDropdown from './leftside/GiftDropdown';
import ProductSelectorModal from './leftside/ProductSelectorModal';

const Icons = {
  Dropdown: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
      <rect x="24" width="24" height="24" rx="5" transform="rotate(90 24 0)" fill="white"/>
      <path
        d="M2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12Z"
        stroke="white"
        strokeWidth="1.5"
      />
      <path
        d="M16 10.5C16 10.5 13.054 13.5 12 13.5C10.9459 13.5 8 10.5 8 10.5"
        stroke="#131927"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  Add: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path d="M12.001 5.00003V19.002" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M19.002 12.002H5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
};

const LeftSide = ({ setIsHoveringUI, isDropdownOpen, setIsDropdownOpen, activeTab }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (isModalOpen) {
    return (
      <ProductSelectorModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        activeTab={activeTab}
      />
    );
  }

  if (activeTab === 'menu' || activeTab === 'gift') {
    return null;
  }

  const toggleDropdown = () => {
    if (!activeTab) return;
    setIsDropdownOpen(!isDropdownOpen);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'menu':    return <MenuDropdown />;
      case 'solar':   return <SolarDropdown />;
      case 'battery': return <BatteryDropdown />;
      case 'leaf':    return <InverterDropdown />;
      case 'gift':    return <GiftDropdown />;
      default:        return <SolarDropdown />;
    }
  };

  return (
    <div
      style={sidePanelContainer}
      onMouseEnter={() => setIsHoveringUI(true)}
      onMouseLeave={() => setIsHoveringUI(false)}
    >
      <div style={innerColumn}>

        {/* Row: Selector Box (325px) + Arrow icon + "Click to See more" */}
        <div style={dropdownRowStyle}>

          {/* Selector container: W 325px, H 39px, padding 10px top/bottom, gap 46px */}
          <div style={selectorBoxStyle} onClick={toggleDropdown}>
            <span style={selectorTextStyle}>
              {activeTab ? `Viewing ${activeTab}` : 'Place Panel to see insight'}
            </span>
          </div>

          {/* Arrow icon: 24×24, rotated 90deg */}
          <div style={dropdownIconButtonStyle} onClick={toggleDropdown}>
            <Icons.Dropdown />
          </div>

          {/* "Click to See more" */}
          <span style={seeMoreTextStyle} onClick={toggleDropdown}>
            Click to See more
          </span>
        </div>

        {/* Dropdown panel */}
        {isDropdownOpen && (
          <div style={dropdownWrapper}>
            {renderContent()}
          </div>
        )}

        {/* Add New System button: W 325px, H 40px — same width as selector */}
        <button
          style={addNewSystemButtonStyle}
          onClick={() => setIsModalOpen(true)}
        >
          <Icons.Add />
          <span style={addButtonTextStyle}>
            Add New {activeTab ? activeTab : 'System'}
          </span>
        </button>

      </div>

      <ProductSelectorModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        activeTab={activeTab}
      />
    </div>
  );
};

// --- STYLES ---

const sidePanelContainer = {
  position: 'absolute',
  left: '20px',
  top: '20px',
  zIndex: 4000,
  display: 'flex',
  flexDirection: 'column',
  pointerEvents: 'none',
};

const innerColumn = {
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
};

const dropdownRowStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  pointerEvents: 'auto',
};

/* Selector box: W 325px, H 39px, padding 10px (top/bottom), gap 46px, radius 12px, white bg */
const selectorBoxStyle = {
  display: 'inline-flex',
  width: '325px',
  height: '39px',
  paddingTop: '10px',
  paddingBottom: '10px',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '46px',
  borderRadius: '12px',
  background: '#FFF',
  boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
  cursor: 'pointer',
  boxSizing: 'border-box',
  flexShrink: 0,
};

/* Placeholder text: Urbanist 10px 500 #B0B0B0 center */
const selectorTextStyle = {
  color: '#B0B0B0',
  textAlign: 'center',
  fontFamily: 'Urbanist, sans-serif',
  fontSize: '10px',
  fontStyle: 'normal',
  fontWeight: 500,
  lineHeight: 'normal',
  textTransform: 'capitalize',
  whiteSpace: 'nowrap',
};

/* Arrow: 24×24, rotate 90deg, aspect-ratio 1/1 */
const dropdownIconButtonStyle = {
  width: '24px',
  height: '24px',
  transform: 'rotate(90deg)',
  aspectRatio: '1 / 1',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  flexShrink: 0,
};

/* "Click to See more": Urbanist 10px 500 #FFF center */
const seeMoreTextStyle = {
  color: '#FFF',
  textAlign: 'center',
  fontFamily: 'Urbanist, sans-serif',
  fontSize: '10px',
  fontStyle: 'normal',
  fontWeight: 500,
  lineHeight: 'normal',
  marginLeft: '5px',
  cursor: 'pointer',
  pointerEvents: 'auto',
  whiteSpace: 'nowrap',
};

/* Add button: W 325px (matches selector), H 40px, padding 12px, radius 12px, bg #4E61F6 */
const addNewSystemButtonStyle = {
  display: 'flex',
  width: '325px',
  height: '40px',
  padding: '12px',
  justifyContent: 'center',
  alignItems: 'center',
  gap: '8px',
  borderRadius: '12px',
  background: '#4E61F6',
  border: 'none',
  cursor: 'pointer',
  pointerEvents: 'auto',
  boxShadow: '0 4px 15px rgba(78, 97, 246, 0.3)',
  boxSizing: 'border-box',
  flexShrink: 0,
};

/* Add button text: Urbanist 14px 500 line-height 20px #FFF center */
const addButtonTextStyle = {
  color: '#FFF',
  textAlign: 'center',
  fontFamily: 'Urbanist, sans-serif',
  fontSize: '14px',
  fontStyle: 'normal',
  fontWeight: 500,
  lineHeight: '20px',
};

const dropdownWrapper = {
  backgroundColor: '#fff',
  borderRadius: '12px',
  width: '380px',
  height: '580px',
  position: 'absolute',
  top: '60px',
  left: '0px',
  zIndex: 5000,
  pointerEvents: 'auto',
  border: '1px solid #f1f5f9',
  boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
  overflowY: 'auto',
};

export default LeftSide;