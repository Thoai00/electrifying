import React, { useState } from 'react';
import GiftOption from './step_three/rightside/GiftOption';

// ── Shared ─────────────────────────────────────────────────────────────────
const F = 'Urbanist, sans-serif';

const SideRow = ({ label, value, valueColor }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 0' }}>
    <span style={{ fontFamily: F, fontSize: '12px', color: '#90A1B9' }}>{label}</span>
    <span style={{ fontFamily: F, fontSize: '12px', fontWeight: 600, color: valueColor || '#E2E8F0' }}>{value}</span>
  </div>
);

const SideSection = ({ title, children }) => (
  <div style={{ borderTop: '1px solid rgba(255,255,255,0.07)', paddingTop: '14px', marginTop: '14px' }}>
    <div style={{ fontFamily: F, fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', color: '#90A1B9', textTransform: 'uppercase', marginBottom: '10px' }}>{title}</div>
    {children}
  </div>
);

// Field box — Fixed 40px, radius 16px, padding 0/12
const FieldBox = ({ label, value, sub, valueColor, highlight }) => (
  <div style={{ flex: 1 }}>
    <div style={{ fontFamily: F, fontSize: '12px', fontWeight: 500, color: '#718096', marginBottom: '6px' }}>{label}</div>
    <div style={{
      background: highlight ? '#FFFBEB' : '#F5F4F7',
      border: highlight ? '1px solid #FEF3C6' : '1px solid rgba(0,0,0,0)',
      borderRadius: '16px', height: '40px', padding: '0 12px',
      display: 'flex', alignItems: 'center', boxSizing: 'border-box',
    }}>
      <span style={{ fontFamily: F, fontSize: '14px', fontWeight: 500, color: valueColor || (highlight ? '#B45309' : '#222F43') }}>{value}</span>
    </div>
    {sub && <div style={{ fontFamily: F, fontSize: '11px', color: '#90A1B9', marginTop: '4px' }}>{sub}</div>}
  </div>
);

const SelectBox = ({ label, value, sub, flex = 1 }) => (
  <div style={{ flex }}>
    <div style={{ fontFamily: F, fontSize: '12px', fontWeight: 500, color: '#718096', marginBottom: '6px' }}>{label}</div>
    <div style={{
      background: '#F5F4F7', border: '1px solid rgba(0,0,0,0)', borderRadius: '16px',
      height: '40px', padding: '0 12px', display: 'flex', justifyContent: 'space-between',
      alignItems: 'center', boxSizing: 'border-box', cursor: 'pointer',
    }}>
      <span style={{ fontFamily: F, fontSize: '14px', color: value ? '#222F43' : '#90A1B9' }}>{value || ''}</span>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M6 9l6 6 6-6" stroke="#90A1B9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </div>
    {sub && <div style={{ fontFamily: F, fontSize: '11px', color: '#90A1B9', marginTop: '4px' }}>{sub}</div>}
  </div>
);

const Toggle = ({ on, onToggle }) => (
  <div onClick={onToggle} style={{ width: 44, height: 24, borderRadius: 12, background: on ? '#4E61F6' : '#CBD5E1', cursor: 'pointer', position: 'relative', transition: 'background 0.2s', flexShrink: 0 }}>
    <div style={{ position: 'absolute', top: 2, left: on ? 22 : 2, width: 20, height: 20, borderRadius: '50%', background: '#FFF', transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }}/>
  </div>
);

const CardHeader = ({ icon, title, subtitle, right }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      <div style={{ width: 36, height: 36, borderRadius: 10, background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{icon}</div>
      <div>
        <div style={{ fontFamily: F, fontSize: '15px', fontWeight: 700, color: '#222F43' }}>{title}</div>
        <div style={{ fontFamily: F, fontSize: '12px', color: '#90A1B9', marginTop: '2px' }}>{subtitle}</div>
      </div>
    </div>
    {right}
  </div>
);

// ── Icons ──────────────────────────────────────────────────────────────────
const SolarIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 3v2M12 19v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M3 12h2M19 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" stroke="#4E61F6" strokeWidth="1.5" strokeLinecap="round"/>
    <circle cx="12" cy="12" r="4" stroke="#4E61F6" strokeWidth="1.5"/>
  </svg>
);
const InverterIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <rect x="3" y="6" width="18" height="12" rx="2" stroke="#4E61F6" strokeWidth="1.5"/>
    <path d="M8 12h3l2-3 2 6 2-3" stroke="#4E61F6" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);
const BatteryIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <rect x="2" y="7" width="18" height="10" rx="2" stroke="#22C55E" strokeWidth="1.5"/>
    <path d="M20 10v4" stroke="#22C55E" strokeWidth="2" strokeLinecap="round"/>
    <path d="M6 12h4M12 10v4" stroke="#22C55E" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
);
const GiftIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <rect x="3" y="8" width="18" height="13" rx="2" stroke="#4E61F6" strokeWidth="1.5"/>
    <path d="M3 12h18M12 8v13" stroke="#4E61F6" strokeWidth="1.5"/>
    <path d="M12 8S10 3 7.5 3 5 7 12 8zM12 8s2-5 4.5-5S19 7 12 8z" stroke="#4E61F6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

// ── Main Component ─────────────────────────────────────────────────────────
const SystemComponents = () => {
  const [inverterModel] = useState('');
  const [batteryOn, setBatteryOn] = useState(false);

  const panelCount = 18, panelW = 440;
  const systemKw   = ((panelCount * panelW) / 1000).toFixed(2);
  const annualKwh  = 9592;
  const annualProd = annualKwh.toLocaleString();
  const effPct     = 79;

  return (
    // ── SINGLE SCROLL: one outer scroll container holds BOTH columns. ──
    // The whole page scrolls together as one surface → one scrollbar only.
    <div style={{ width: '100%', height: '100%', overflowY: 'auto', background: 'transparent', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', padding: '28px', boxSizing: 'border-box' }}>

        {/* ── Left column ── */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>

          {/* Page header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px' }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M12 15a3 3 0 100-6 3 3 0 000 6z" stroke="#4E61F6" strokeWidth="1.5"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" stroke="#4E61F6" strokeWidth="1.5"/></svg>
            </div>
            <div>
              <h2 style={{ margin: 0, fontFamily: F, fontSize: '18px', fontWeight: 700, color: '#222F43' }}>System Components</h2>
              <p style={{ margin: 0, fontFamily: F, fontSize: '13px', color: '#90A1B9' }}>Configure hardware and apply available incentives</p>
            </div>
          </div>

          {/* Overview info bar */}
          <div style={{ background: '#F0F4FF', border: '1px solid #C7D2FE', borderRadius: '12px', height: '49px', padding: '0 15px', display: 'flex', alignItems: 'center', gap: '8px', boxSizing: 'border-box' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="9" stroke="#4E61F6" strokeWidth="1.5"/><path d="M12 8v4M12 16v.5" stroke="#4E61F6" strokeWidth="1.5" strokeLinecap="round"/></svg>
            <span style={{ fontFamily: F, fontSize: '13px', color: '#4E61F6' }}>
              System Overview: <strong>{panelCount} panels × {panelW}W = {systemKw} kW</strong> · Est. annual production <strong style={{ color: '#4E61F6' }}>{annualProd} kWh/yr</strong>
            </span>
          </div>

          {/* Solar Array card */}
          <div style={{ background: '#FFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '20px' }}>
            <CardHeader
              icon={<SolarIcon/>}
              title="Solar Array"
              subtitle="Pre-filled from panel layout design"
              right={<div style={{ display: 'flex', alignItems: 'center', gap: '6px', height: '26px', padding: '0 12px', borderRadius: '20px', border: '1px solid #BBF7D0', background: '#F0FDF4', fontFamily: F, fontSize: '12px', fontWeight: 600, color: '#16A34A' }}>● {panelCount} units</div>}
            />
            <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
              <SelectBox label="Panel Model" value="Trina Vertex S+ 440W" sub="Trina · 21.1% eff" flex={1.4}/>
              <FieldBox label="Quantity" value={`${panelCount} Panels`} sub="From panel placement"/>
              <FieldBox label="System Size" value={`${systemKw} kW`} sub={`${panelCount} × ${panelW}W`} valueColor="#4E61F6"/>
            </div>
          </div>

          {/* Inverter card */}
          <div style={{ background: '#FFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '20px' }}>
            <CardHeader
              icon={<InverterIcon/>}
              title="Inverter"
              subtitle="DC to AC power conversion"
              right={
                <button style={{ display: 'flex', alignItems: 'center', gap: '5px', height: '28px', padding: '0 12px', borderRadius: '8px', border: '1px solid #FED7AA', background: '#FFF7ED', fontFamily: F, fontSize: '12px', fontWeight: 600, color: '#F97316', cursor: 'pointer' }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M12 8v4M12 16v.5" stroke="#F97316" strokeWidth="2" strokeLinecap="round"/><circle cx="12" cy="12" r="10" stroke="#F97316" strokeWidth="1.5"/></svg>
                  Check sizing
                </button>
              }
            />
            <div style={{ display: 'flex', gap: '12px', marginBottom: '14px', alignItems: 'flex-start' }}>
              <SelectBox label="Inverter Model" value={inverterModel} sub="5kW · Hybrid" flex={1.4}/>
              <FieldBox label="Phase Config" value="Single Phase" sub="Based on property"/>
              <FieldBox label="Capacity" value="5kW" sub="63% of system" highlight/>
            </div>
            <div style={{ background: '#FFFBEB', border: '1px solid #FEF3C6', borderRadius: '16px', minHeight: '49px', padding: '0 15px', display: 'flex', alignItems: 'center', gap: '8px', boxSizing: 'border-box' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}><path d="M12 9v4M12 17v.5" stroke="#E17100" strokeWidth="2" strokeLinecap="round"/><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" stroke="#E17100" strokeWidth="1.5"/></svg>
              <span style={{ fontFamily: F, fontSize: '13px', color: '#92400E' }}>
                <strong>Undersized Inverter:</strong> 5kW may not handle the full 7.9kW system.
              </span>
            </div>
          </div>

          {/* Battery Storage card */}
          <div style={{ background: '#FFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '20px' }}>
            <CardHeader
              icon={<BatteryIcon/>}
              title="Battery Storage"
              subtitle="Optional energy storage system"
              right={<Toggle on={batteryOn} onToggle={() => setBatteryOn(p => !p)}/>}
            />
            {!batteryOn && (
              <div style={{ fontFamily: F, fontSize: '13px', color: '#90A1B9' }}>
                Toggle on to add battery storage to this system.
              </div>
            )}
            {batteryOn && (
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <SelectBox label="Battery Model" value="Tesla Powerwall 2" sub="Li-ion" flex={1.4}/>
                <FieldBox label="Quantity" value="1 Unit"/>
                <FieldBox label="Capacity" value="13.5 kWh" valueColor="#4E61F6"/>
              </div>
            )}
          </div>

          {/* Incentives & Rebates — full GiftOption panel */}
          <GiftOption type="panel" />

          {/* Indicative note */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', background: '#F0F4FF', border: '1px solid #E0E7FF', borderRadius: '12px', padding: '14px 16px' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, marginTop: '1px' }}><circle cx="12" cy="12" r="9" stroke="#4E61F6" strokeWidth="1.5"/><path d="M12 8v4M12 16v.5" stroke="#4E61F6" strokeWidth="1.5" strokeLinecap="round"/></svg>
            <span style={{ fontFamily: F, fontSize: '12px', color: '#64748B', lineHeight: '18px' }}>
              Incentive values are indicative. Final amounts subject to eligibility verification and program availability at time of installation.
            </span>
          </div>
        </div>

        {/* ── Right column (sibling, NO own scroll → shares the page's single scroll) ── */}
        <div style={{ width: 329, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}>

          {/* System Summary — dark card, radius 12, pad T20/R16/B20/L16 */}
          <div style={{ background: '#131927', borderRadius: '12px', padding: '20px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="4" fill="#FFB900"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" stroke="#FFB900" strokeWidth="2" strokeLinecap="round"/></svg>
              <span style={{ fontFamily: F, fontSize: '14px', fontWeight: 700, color: '#FFF' }}>System Summary</span>
            </div>

            <div style={{ marginBottom: '4px' }}>
              <div style={{ fontFamily: F, fontSize: '11px', color: '#90A1B9', marginBottom: '4px' }}>Installed Capacity</div>
              <div style={{ fontFamily: F, fontSize: '32px', fontWeight: 800, color: '#FFB900', lineHeight: 1 }}>{systemKw} <span style={{ fontSize: '16px' }}>kW</span></div>
              <div style={{ fontFamily: F, fontSize: '12px', color: '#64748B', marginTop: '4px' }}>{panelCount} × {panelW}W Trina</div>
            </div>

            <SideSection title="Performance">
              <SideRow label="Annual Production" value={`${annualProd} kWh/yr`}/>
              <SideRow label="Daily Average" value="26.3 kWh/day"/>
              <SideRow label="Specific Yield" value="1.211 kWh/kWp"/>
              <SideRow label="Performance Ratio" value={`${effPct}%`} valueColor="#22C55E"/>
            </SideSection>

            <SideSection title="Equipment">
              <SideRow label="Inverter" value="5kW Hybrid"/>
              <SideRow label="Phase" value="Single phase"/>
              <SideRow label="Efficiency" value="21.1%"/>
            </SideSection>

            <SideSection title="Environmental">
              <SideRow label="CO₂ Offset" value="7.87 t/yr" valueColor="#22C55E"/>
              <SideRow label="Trees Equivalent" value="375 trees/yr"/>
            </SideSection>
          </div>

          {/* Financial Snapshot — separate white card, radius 12, padding 17, gap 11 */}
          <div style={{ background: '#FFF', border: '1px solid #F1F5F9', borderRadius: '12px', padding: '17px', display: 'flex', flexDirection: 'column', gap: '11px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" stroke="#16A34A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              <span style={{ fontFamily: F, fontSize: '15px', fontWeight: 700, color: '#222F43' }}>Financial Snapshot</span>
            </div>

            {[['Equipment', '$9,090'], ['Installation', '$3,500'], ['Gross Cost', '$12,590']].map(([l, v]) => (
              <div key={l} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #F1F5F9', paddingBottom: '11px' }}>
                <span style={{ fontFamily: F, fontSize: '13px', color: '#718096' }}>{l}</span>
                <span style={{ fontFamily: F, fontSize: '14px', fontWeight: 600, color: '#222F43' }}>{v}</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #F1F5F9', paddingBottom: '11px' }}>
              <span style={{ fontFamily: F, fontSize: '13px', color: '#718096', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M3 17l6-6 4 4 8-8" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                Incentives
              </span>
              <span style={{ fontFamily: F, fontSize: '14px', fontWeight: 600, color: '#16A34A' }}>-$6,232</span>
            </div>

            {/* Net System Cost highlight */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F0F4FF', borderRadius: '12px', padding: '14px 16px' }}>
              <span style={{ fontFamily: F, fontSize: '14px', fontWeight: 600, color: '#222F43' }}>Net System Cost</span>
              <span style={{ fontFamily: F, fontSize: '22px', fontWeight: 800, color: '#4E61F6' }}>$6,358</span>
            </div>

            {/* Payback + Annual Saving */}
            <div style={{ display: 'flex', gap: '11px' }}>
              <div style={{ flex: 1, background: '#F8FAFC', borderRadius: '12px', padding: '14px 12px', textAlign: 'center' }}>
                <div style={{ fontFamily: F, fontSize: '11px', color: '#90A1B9', marginBottom: '4px' }}>Est. Payback</div>
                <div style={{ fontFamily: F, fontSize: '20px', fontWeight: 800, color: '#222F43' }}>2.1 <span style={{ fontSize: '12px', fontWeight: 500, color: '#90A1B9' }}>yrs</span></div>
              </div>
              <div style={{ flex: 1, background: '#F0FDF4', borderRadius: '12px', padding: '14px 12px', textAlign: 'center' }}>
                <div style={{ fontFamily: F, fontSize: '11px', color: '#90A1B9', marginBottom: '4px' }}>Annual Saving</div>
                <div style={{ fontFamily: F, fontSize: '20px', fontWeight: 800, color: '#16A34A' }}>$3,069</div>
              </div>
            </div>
            <div style={{ fontFamily: F, fontSize: '11px', color: '#90A1B9', textAlign: 'center' }}>
              Based on $0.32/kWh tariff · {annualProd} kWh/yr
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

export default SystemComponents;