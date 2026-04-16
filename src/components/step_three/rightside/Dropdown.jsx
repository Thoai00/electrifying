import React, { useState, useRef, useEffect } from 'react';

const Dropdown = ({ options, selected, onSelect, label }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={dropdownRef} style={{ position: 'relative', width: '100%' }}>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        style={{
          backgroundColor: '#FFF',
          border: isOpen ? '1.5px solid #4D55FF' : '1.5px solid #F1F5F9',
          borderRadius: '30px',
          padding: '12px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          color: '#1E293B',
          fontSize: '15px',
          cursor: 'pointer',
          transition: 'all 0.2s ease'
        }}
      >
        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {selected || label}
        </span>
        <svg 
          style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: '0.2s' }}
          xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none"
        >
          <path d="M4 6L8 10L12 6" stroke={isOpen ? "#4D55FF" : "#718096"} strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>

      {isOpen && (
        <div style={{
          position: 'absolute',
          top: '110%',
          left: 0,
          right: 0,
          backgroundColor: '#FFF',
          border: '1.5px solid #F1F5F9',
          borderRadius: '16px',
          boxShadow: '0px 10px 15px -3px rgba(0,0,0,0.1)',
          zIndex: 100,
          maxHeight: '200px',
          overflowY: 'auto'
        }}>
          {options.map((option) => (
            <div
              key={option}
              onClick={() => {
                onSelect(option);
                setIsOpen(false);
              }}
              style={{
                padding: '12px 20px',
                fontSize: '14px',
                color: selected === option ? '#4D55FF' : '#475569',
                backgroundColor: selected === option ? '#F0F2FF' : 'transparent',
                cursor: 'pointer',
                borderBottom: '1px solid #F8FAFC'
              }}
            >
              {option}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dropdown;