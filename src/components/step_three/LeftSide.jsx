import React from 'react';
import SolarDropdown    from './leftside/SolarDropdown';
import BatteryDropdown  from './leftside/BatteryDropdown';
import InverterDropdown from './leftside/InverterDropdown';

const Icons = {
  Dropdown: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none">
      <rect x="24" width="24" height="24" rx="5" transform="rotate(90 24 0)" fill="white"/>
      <path d="M2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12Z" stroke="white" strokeWidth="1.5"/>
      <path d="M16 10.5C16 10.5 13.054 13.5 12 13.5C10.9459 13.5 8 10.5 8 10.5" stroke="#131927" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  Add: () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path d="M12.001 5.00003V19.002" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M19.002 12.002H5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
};

const DropdownWrapper = ({ children, width }) => (
  <div style={{
    position:      'relative',
    width:         width,
    height:        0,
    flexShrink:    0,
    pointerEvents: 'auto',
  }}>
    {children}
  </div>
);

const TAB_DROPDOWN_WIDTHS = {
  solar:   '325px',
  battery: '322px',
  leaf:    '322px',
};

// ─────────────────────────────────────────────────────────────────────────────
// LeftSide
//
// PROPS (all from parent App):
//   setIsModalOpen  – lifts modal trigger up to App so it can hide RightSide
//                     and render the modal at z-index 6000 above everything.
//
// Fix: removed local isModalOpen state and removed inline <ProductSelectorModal>.
// App owns the modal now. Opening "Add New System" calls setIsModalOpen(true)
// which causes App to unmount RightSide and show the modal on top.
// ─────────────────────────────────────────────────────────────────────────────
const LeftSide = ({
  setIsHoveringUI,
  isDropdownOpen,
  setIsDropdownOpen,
  activeTab,
  setIsModalOpen,
  mppts,
  activeMpptId,
  addStringMode,
  visualStringing,
  setVisualStringing,
  onAddMppt,
  onSelectMppt,
  onDeleteMppt,
  onAddString,
  onDoneString,
  solarArrays,
  onSelectArray,
  onArrayAzimuthPitchChange,
  onArraySpacingChange,
}) => {
  if (activeTab === 'menu' || activeTab === 'gift') return null;

  const toggleDropdown = () => {
    if (!activeTab) return;
    setIsDropdownOpen(!isDropdownOpen);
  };

  // key re-seeds the sliders' local state whenever the active array changes
  const activeArrayId = solarArrays?.find(a => a.isActive)?.id || 'defaults';

  const renderDropdownContent = () => {
    switch (activeTab) {
      case 'solar':   return (
        <SolarDropdown
          key={activeArrayId}
          arrays={solarArrays}
          onSelectArray={onSelectArray}
          onAzimuthPitchChange={onArrayAzimuthPitchChange}
          onSpacingChange={onArraySpacingChange}
        />
      );
      case 'battery': return <BatteryDropdown />;
      case 'leaf':    return (
        <InverterDropdown
          mppts={mppts}
          activeMpptId={activeMpptId}
          addStringMode={addStringMode}
          visualStringing={visualStringing}
          setVisualStringing={setVisualStringing}
          onAddMppt={onAddMppt}
          onSelectMppt={onSelectMppt}
          onDeleteMppt={onDeleteMppt}
          onAddString={onAddString}
          onDoneString={onDoneString}
        />
      );
      default:        return (
        <SolarDropdown
          key={activeArrayId}
          arrays={solarArrays}
          onSelectArray={onSelectArray}
          onAzimuthPitchChange={onArrayAzimuthPitchChange}
          onSpacingChange={onArraySpacingChange}
        />
      );
    }
  };

  const activeMppt = mppts?.find(m => m.id === activeMpptId);

  const TAB_LABELS = { solar: 'Solar', battery: 'Battery', leaf: 'Inverter' };
  const tabLabel = activeTab ? (TAB_LABELS[activeTab] ?? activeTab.charAt(0).toUpperCase() + activeTab.slice(1)) : 'System';

  const dropdownWidth = TAB_DROPDOWN_WIDTHS[activeTab] || '325px';

  // Open modal via parent — App will set isModalOpen and unmount RightSide
  const openModal = () => {
    if (typeof setIsModalOpen === 'function') setIsModalOpen(true);
  };

  return (
    <div
      style={S.container}
      onMouseEnter={() => setIsHoveringUI && setIsHoveringUI(true)}
      onMouseLeave={() => setIsHoveringUI && setIsHoveringUI(false)}
    >
      <div style={S.innerColumn}>

        <div style={S.selectorRow}>
          <div style={S.selectorBox} onClick={toggleDropdown}>
            <span style={S.selectorText}>
              {activeTab ? `Viewing ${tabLabel}` : 'Place Panel to see insight'}
            </span>
          </div>

          <div style={S.arrowBtn} onClick={toggleDropdown}>
            <Icons.Dropdown />
          </div>

          <span style={S.seeMore} onClick={toggleDropdown}>
            Click to See more
          </span>
        </div>

        {isDropdownOpen && (
          <DropdownWrapper width={dropdownWidth}>
            {renderDropdownContent()}
          </DropdownWrapper>
        )}

        {addStringMode && activeMppt && (
          <div style={S.assignBanner} onMouseDown={e => e.stopPropagation()}>
            <span style={{ ...S.assignDot, background: activeMppt.color }} />
            <span style={S.assignTxt}>
              Click panels in order to wire this string on <strong>{activeMppt.label}</strong>
            </span>
            <button style={S.assignDoneBtn} onClick={onDoneString}>Done</button>
          </div>
        )}

        <button style={S.addBtn} onClick={openModal}>
          <Icons.Add />
          <span style={S.addBtnTxt}>Add New {tabLabel}</span>
        </button>

      </div>

      {/* No local ProductSelectorModal — App renders it at z-index 6000 */}
    </div>
  );
};

const S = {
  container: {
    position:      'absolute',
    left:          '20px',
    top:           '78px', // clears the Shading Analysis / Advanced tab bar (LeftPanel) rendered above it in Step 5
    zIndex:        5500,
    display:       'flex',
    flexDirection: 'column',
    pointerEvents: 'none',
  },

  innerColumn: {
    position:      'relative',
    display:       'flex',
    flexDirection: 'column',
    gap:           '8px',
    alignItems:    'flex-start',
  },

  selectorRow: {
    display:       'flex',
    alignItems:    'center',
    gap:           '8px',
    pointerEvents: 'auto',
  },

  selectorBox: {
    display:         'inline-flex',
    width:           '280px',
    height:          '32px',
    flexDirection:   'column',
    alignItems:      'center',
    justifyContent:  'center',
    borderRadius:    '10px',
    background:      '#FFF',
    boxShadow:       '0 2px 10px rgba(0,0,0,0.08)',
    cursor:          'pointer',
    boxSizing:       'border-box',
    flexShrink:      0,
    border:          '1px solid #F1F5F9',
  },

  selectorText: {
    color:          '#B0B0B0',
    textAlign:      'center',
    fontFamily:     'Urbanist, sans-serif',
    fontSize:       '10px',
    fontWeight:     500,
    lineHeight:     'normal',
    textTransform:  'capitalize',
    whiteSpace:     'nowrap',
  },

  arrowBtn: {
    width:          '20px',
    height:         '20px',
    transform:      'rotate(90deg)',
    aspectRatio:    '1 / 1',
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'center',
    cursor:         'pointer',
    flexShrink:     0,
    pointerEvents:  'auto',
  },

  seeMore: {
    color:         '#FFF',
    textAlign:     'center',
    fontFamily:    'Urbanist, sans-serif',
    fontSize:      '10px',
    fontWeight:    500,
    lineHeight:    'normal',
    cursor:        'pointer',
    pointerEvents: 'auto',
    whiteSpace:    'nowrap',
    userSelect:    'none',
  },

  assignBanner: {
    display:         'flex',
    width:           '280px',
    alignItems:      'center',
    gap:             '8px',
    padding:         '8px 12px',
    borderRadius:    '10px',
    background:      '#1E293B',
    boxShadow:       '0 4px 14px rgba(0,0,0,0.25)',
    pointerEvents:   'auto',
    boxSizing:       'border-box',
  },

  assignDot: {
    width:        '10px',
    height:       '10px',
    borderRadius: '50%',
    flexShrink:   0,
    boxShadow:    '0 0 0 2px rgba(255,255,255,0.25)',
  },

  assignTxt: {
    flex:       1,
    color:      '#E2E8F0',
    fontFamily: 'Urbanist, sans-serif',
    fontSize:   '11px',
    fontWeight: 500,
    lineHeight: '14px',
  },

  assignDoneBtn: {
    flexShrink:      0,
    padding:         '4px 10px',
    borderRadius:    '20px',
    border:          'none',
    background:      '#4E61F6',
    color:           '#fff',
    fontFamily:      'Urbanist, sans-serif',
    fontSize:        '11px',
    fontWeight:      600,
    cursor:          'pointer',
  },

  addBtn: {
    display:         'flex',
    width:           '280px',
    height:          '34px',
    padding:         '0 10px',
    justifyContent:  'center',
    alignItems:      'center',
    gap:             '6px',
    borderRadius:    '10px',
    background:      '#4E61F6',
    border:          'none',
    cursor:          'pointer',
    pointerEvents:   'auto',
    boxShadow:       '0 4px 15px rgba(78,97,246,0.3)',
    boxSizing:       'border-box',
    flexShrink:      0,
  },

  addBtnTxt: {
    color:       '#FFF',
    textAlign:   'center',
    fontFamily:  'Urbanist, sans-serif',
    fontSize:    '13px',
    fontWeight:  500,
    lineHeight:  '18px',
  },
};

export default LeftSide;