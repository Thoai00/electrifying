import React from 'react';
import { 
  LuCircle,
  LuSquare,
  LuMapPin,
  LuType 
} from "react-icons/lu";

const SubToolsBar = ({ activeMap }) => {
  if (!activeMap) return null;
  const tools = [
    { id: 'marker', icon: <LuMapPin />, label: 'Marker', action: () => activeMap.pm.enableDraw('Marker') },
    { id: 'circle', icon: <LuCircle />, label: 'Circle', action: () => activeMap.pm.enableDraw('Circle') },
    { id: 'rect', icon: <LuSquare />, label: 'Rectangle', action: () => activeMap.pm.enableDraw('Rectangle') },
    { id: 'text', icon: <LuType />, label: 'Text', action: () => activeMap.pm.enableDraw('Text') },
  ];

  return (
    <div style={subBarStyle}>
      {tools.map((tool) => (
        <button 
          key={tool.id} 
          onClick={() => {
            activeMap.pm.disableDraw(); 
            tool.action();
          }} 
          title={tool.label}
          style={subBtnStyle}
        >
          <div style={iconWrapperStyle}>{tool.icon}</div>
          <span style={labelStyle}>{tool.label}</span>
        </button>
      ))}
    </div>
  );
};

const subBarStyle = {
  position: 'absolute',
  bottom: '85px', 
  left: '50%',
  transform: 'translateX(-50%)',
  display: 'flex',
  backgroundColor: '#ffffff',
  padding: '6px 10px',
  borderRadius: '14px',
  boxShadow: '0 10px 30px rgba(0,0,0,0.12)',
  gap: '4px',
  zIndex: 3000,
  border: '1px solid #e2e8f0',
  alignItems: 'center'
};

const subBtnStyle = {
  border: 'none',
  background: 'transparent',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '6px 4px',
  borderRadius: '10px',
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  color: '#64748b',
  minWidth: '55px'
};

const iconWrapperStyle = {
  fontSize: '18px',
  marginBottom: '2px',
  color: '#475569'
};

const labelStyle = {
  fontSize: '9px',
  fontWeight: '700',
  textTransform: 'uppercase',
  color: '#94a3b8'
};

export default SubToolsBar;