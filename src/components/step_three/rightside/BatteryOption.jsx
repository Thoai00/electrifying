import React, { useState } from 'react';

const BatteryOption = ({ isActive, onClick, type = "icon" }) => {
  const [connection, setConnection] = useState('ac');
  const [schemeEnabled, setSchemeEnabled] = useState(true);

  if (type === "icon") {
    return (
      <div
        style={{
          width: '44px', height: '44px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          borderRadius: '12px', cursor: 'pointer', transition: 'all 0.2s ease',
          backgroundColor: isActive ? '#EEEFFF' : 'transparent',
        }}
        onClick={onClick}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M13.3337 4.58301H6.66699C4.30997 4.58301 3.13146 4.58301 2.39923 5.31524C1.66699 6.04747 1.66699 7.22598 1.66699 9.58301V12.4997C1.66699 14.8567 1.66699 16.0352 2.39923 16.7674C3.13146 17.4997 4.30997 17.4997 6.66699 17.4997H13.3337C15.6907 17.4997 16.8692 17.4997 17.6014 16.7674C18.3337 16.0352 18.3337 14.8567 18.3337 12.4997V9.58301C18.3337 7.22598 18.3337 6.04747 17.6014 5.31524C16.8692 4.58301 15.6907 4.58301 13.3337 4.58301Z" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25"/>
          <path d="M10.4163 7.5L8.33301 10.8333H11.6663L9.58301 14.1667" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M7.49967 4.58333V3.95833C7.49967 3.37314 7.49967 3.08054 7.35923 2.87036C7.29843 2.77937 7.22031 2.70124 7.12932 2.64044C6.91913 2.5 6.62653 2.5 6.04134 2.5C5.45615 2.5 5.16355 2.5 4.95337 2.64044C4.86237 2.70124 4.78425 2.77937 4.72345 2.87036C4.58301 3.08054 4.58301 3.37314 4.58301 3.95833V4.58333" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M15.4167 4.58333V3.95833C15.4167 3.37314 15.4167 3.08054 15.2762 2.87036C15.2154 2.77937 15.1373 2.70124 15.0463 2.64044C14.8361 2.5 14.5435 2.5 13.9583 2.5C13.3732 2.5 13.0806 2.5 12.8703 2.64044C12.7793 2.70124 12.7012 2.77937 12.6404 2.87036C12.5 3.08054 12.5 3.37314 12.5 3.95833V4.58333" stroke={isActive ? '#4D55FF' : '#90A1B9'} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
    );
  }

  return (
    /*
      Panel:
      Width:   Hug (325px)
      Height:  Hug (355px)
      Radius:  12px
      Padding: Top 18px | Right 10px | Bottom 18px | Left 10px
      Gap:     8px
    */
    <div style={panelContainer}>

      {/* Header: settings icon 20×20 + title Urbanist 700 18px */}
      <div style={headerStyle}>
        <div style={{ width: '20px', height: '20px', position: 'relative', top: '4px', flexShrink: 0 }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M17.7643 5.95083L17.3529 5.237C17.0418 4.69714 16.8863 4.42722 16.6217 4.31958C16.357 4.21194 16.0577 4.29688 15.4591 4.46674L14.4423 4.75316C14.0601 4.84129 13.6591 4.79129 13.3102 4.612L13.0294 4.45003C12.7302 4.25837 12.5 3.97578 12.3726 3.64363L12.0943 2.81248C11.9113 2.26246 11.8198 1.98745 11.602 1.83015C11.3843 1.67285 11.0949 1.67285 10.5163 1.67285H9.58726C9.00867 1.67285 8.71934 1.67285 8.50151 1.83015C8.28371 1.98745 8.19222 2.26246 8.00925 2.81248L7.73095 3.64363C7.60355 3.97578 7.37338 4.25837 7.07415 4.45003L6.79341 4.612C6.44446 4.79129 6.0435 4.84129 5.66132 4.75316L4.64446 4.46674C4.04585 4.29688 3.74655 4.21194 3.4819 4.31958C3.21725 4.42722 3.06172 4.69714 2.75063 5.237L2.33932 5.95083C2.04772 6.45688 1.90192 6.7099 1.93022 6.97925C1.95851 7.2486 2.1537 7.46566 2.54406 7.89978L3.40326 8.86034C3.61326 9.12618 3.76235 9.58951 3.76235 10.0061C3.76235 10.4228 3.61331 10.886 3.40328 11.1519L2.54406 12.1125C2.1537 12.5467 1.95852 12.7637 1.93022 13.0331C1.90192 13.3024 2.04772 13.5554 2.33932 14.0614L2.75062 14.7753C3.0617 15.3151 3.21725 15.5851 3.4819 15.6927C3.74655 15.8003 4.04586 15.7154 4.64448 15.5455L5.66129 15.2591C6.04353 15.1709 6.44456 15.221 6.79356 15.4003L7.07426 15.5623C7.37343 15.754 7.60354 16.0365 7.73092 16.3687L8.00925 17.1999C8.19222 17.7499 8.28371 18.0249 8.50151 18.1823C8.71934 18.3395 9.00867 18.3395 9.58726 18.3395H10.5163C11.0949 18.3395 11.3843 18.3395 11.602 18.1823C11.8198 18.0249 11.9113 17.7499 12.0943 17.1999L12.3727 16.3687C12.5 16.0365 12.7301 15.754 13.0293 15.5623L13.31 15.4003C13.659 15.221 14.06 15.1709 14.4423 15.2591L15.4591 15.5455C16.0577 15.7154 16.357 15.8003 16.6217 15.6927C16.8863 15.5851 17.0418 15.3151 17.3529 14.7753L17.7643 14.0614C18.0558 13.5554 18.2016 13.3024 18.1733 13.0331C18.145 12.7637 17.9498 12.5467 17.5595 12.1125L16.7003 11.1519C16.4903 10.886 16.3412 10.4228 16.3412 10.0061C16.3412 9.58951 16.4903 9.12618 16.7003 8.86034L17.5595 7.89978C17.9498 7.46566 18.145 7.2486 18.1733 6.97925C18.2016 6.7099 18.0558 6.45688 17.7643 5.95083Z" stroke="#314158" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M12.9329 9.99967C12.9329 11.6105 11.6271 12.9163 10.0163 12.9163C8.40542 12.9163 7.09961 11.6105 7.09961 9.99967C7.09961 8.38884 8.40542 7.08301 10.0163 7.08301C11.6271 7.08301 12.9329 8.38884 12.9329 9.99967Z" stroke="#314158" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <span style={titleStyle}>Battery</span>
      </div>

      {/* Battery Model card */}
      <div style={selectionCard}>
        <div style={labelStyle}>Battery Model</div>
        {/*
          Dropdown:
          Fill width (100% of card content)
          Radius: pill / 40px
          Padding: 12px 20px
          Border: 1px #E2E8F0
        */}
        <div style={dropdownStyle}>
          <span style={singleLineText}>SolarEdge home battery- DSH</span>
          <svg xmlns="http://www.w3.org/2000/svg" width="10" height="6" viewBox="0 0 10 6" fill="none">
            <path d="M0.666504 0.666626L4.6665 4.66663L8.6665 0.666626" stroke="#718096" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      </div>

      {/* Connection Type */}
      <div>
        <div style={labelStyle}>Connection Type</div>
        <div style={radioGroup}>
          <div style={radioItem} onClick={() => setConnection('ac')}>
            <span style={{ color: connection === 'ac' ? '#4D55FF' : '#94a3b8', fontSize: '15px', fontFamily: 'Urbanist, sans-serif' }}>AC connect</span>
            <div style={connection === 'ac' ? radioOuterActive : radioOuter}>
              {connection === 'ac' && <div style={radioInner}/>}
            </div>
          </div>
          <div style={radioItem} onClick={() => setConnection('dc')}>
            <span style={{ color: connection === 'dc' ? '#4D55FF' : '#94a3b8', fontSize: '15px', fontFamily: 'Urbanist, sans-serif' }}>DC Connect</span>
            <div style={connection === 'dc' ? radioOuterActive : radioOuter}>
              {connection === 'dc' && <div style={radioInner}/>}
            </div>
          </div>
        </div>
      </div>

      {/* Battery Scheme toggle row */}
      <div style={schemeHeader}>
        <span style={{ fontSize: '16px', fontWeight: '500', color: '#1e293b', fontFamily: 'Urbanist, sans-serif' }}>Battery Scheme</span>
        <div
          onClick={() => setSchemeEnabled(!schemeEnabled)}
          style={{ ...toggleContainer, backgroundColor: schemeEnabled ? '#4D55FF' : '#E2E8F0' }}
        >
          <div style={{ ...toggleCircle, transform: schemeEnabled ? 'translateX(18px)' : 'translateX(0px)' }}/>
        </div>
      </div>

      {/*
        Scheme 01 dropdown (Primitive.button):
        Fill width
        Padding left/right: 12px
        Radius: pill (40px)
        Border: 1px #E2E8F0
      */}
      <div style={{
        ...dropdownStyle,
        opacity: schemeEnabled ? 1 : 0.6,
        cursor: schemeEnabled ? 'pointer' : 'not-allowed',
      }}>
        <span style={{ fontFamily: 'Urbanist, sans-serif' }}>Scheme 01</span>
        <svg xmlns="http://www.w3.org/2000/svg" width="10" height="6" viewBox="0 0 10 6" fill="none">
          <path d="M0.666504 0.666626L4.6665 4.66663L8.6665 0.666626" stroke="#718096" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>

    </div>
  );
};

// ─── STYLES ───────────────────────────────────────────────────────────────────

const panelContainer = {
  // Width: Hug 325px | Height: Hug 355px
  // Padding: 18px top/bottom, 10px left/right
  // Gap: 8px | Radius: 12px
  padding: '18px 10px',
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
  boxSizing: 'border-box',
  fontFamily: 'Urbanist, sans-serif',
};

const headerStyle = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: '8px',
  marginBottom: '0px',
};

const titleStyle = {
  fontSize: '18px',
  fontWeight: '700',
  lineHeight: '28px',
  letterSpacing: '0px',
  color: '#1e293b',
  fontFamily: 'Urbanist, sans-serif',
  position: 'relative',
  top: '-1px',
};

// Selection card: fill, radius 12px, padding 10px, gap 12px
const selectionCard = {
  width: '100%',
  backgroundColor: '#F8FAFC',
  padding: '10px',
  borderRadius: '12px',
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  boxSizing: 'border-box',
};

const labelStyle = {
  fontSize: '16px',
  color: '#475569',
  fontWeight: '400',
  fontFamily: 'Urbanist, sans-serif',
};

// Dropdown pill: radius 40px, padding 12px 20px, border 1px #E2E8F0
const dropdownStyle = {
  backgroundColor: '#fff',
  border: '1px solid #E2E8F0',
  borderRadius: '40px',
  padding: '12px 20px',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  color: '#334155',
  fontSize: '14px',
  minWidth: 0,
  cursor: 'pointer',
  boxSizing: 'border-box',
};

const singleLineText = {
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  marginRight: '8px',
  fontFamily: 'Urbanist, sans-serif',
};

const radioGroup = {
  display: 'flex',
  gap: '40px',
  alignItems: 'center',
  marginTop: '6px',
};

const radioItem = {
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  cursor: 'pointer',
};

const radioOuter = {
  width: '22px', height: '22px', borderRadius: '50%',
  border: '2px solid #CBD5E1',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
};

const radioOuterActive = {
  ...radioOuter,
  border: '2.5px solid #4D55FF',
};

const radioInner = {
  width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#4D55FF',
};

const schemeHeader = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
};

const toggleContainer = {
  width: '42px', height: '24px', borderRadius: '20px',
  padding: '3px', cursor: 'pointer', transition: 'background-color 0.3s ease',
  boxSizing: 'border-box',
};

const toggleCircle = {
  width: '18px', height: '18px', backgroundColor: 'white',
  borderRadius: '50%', transition: 'transform 0.3s ease',
  boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
};

export default BatteryOption;