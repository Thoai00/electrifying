import React, { useState } from 'react';

const F = 'Urbanist, sans-serif';

/* ─── Reusable Sidebar pieces ─── */
const SideRow = ({ label, value, valueColor }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
    <span style={{ fontFamily: F, fontSize: '13px', color: '#90A1B9' }}>{label}</span>
    <span style={{ fontFamily: F, fontSize: '13px', fontWeight: 600, color: valueColor || '#E2E8F0' }}>{value}</span>
  </div>
);

/* ─── Toggle switch ─── */
const Toggle = ({ on, onClick }) => (
  <div
    onClick={onClick}
    style={{
      width: 42, height: 24, borderRadius: 20, flexShrink: 0, cursor: 'pointer',
      background: on ? '#4E61F6' : '#CBD5E1',
      display: 'flex', alignItems: 'center',
      padding: '0 3px', transition: 'background .2s',
      justifyContent: on ? 'flex-end' : 'flex-start',
    }}
  >
    <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#FFF', boxShadow: '0 1px 2px rgba(0,0,0,0.2)' }} />
  </div>
);

/* ─── Lightning icon for section headers ─── */
const BoltIcon = () => (
  <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path d="M13 2L4.5 13h6l-1.5 9L18 11h-6l1-9z" fill="#4E61F6" />
    </svg>
  </div>
);

const GovernmentIncentives = () => {
  const [stcPrice, setStcPrice] = useState('38.5');
  const [stcCount, setStcCount] = useState('82');

  /* Installer / Customer incentive toggles + line items */
  const [installerOn, setInstallerOn] = useState(true);
  const [customerOn, setCustomerOn] = useState(false);

  const [installerItems, setInstallerItems] = useState([
    { title: 'Federal Battery Rebate', value: '55000', size: '7.92' },
  ]);
  const [customerItems, setCustomerItems] = useState([
    { title: '', value: '', size: '' },
  ]);

  const systemKw = 6.60;
  const zone = 3;
  const multiplier = 1.382;
  const deemingYears = 10;
  const stcVal = parseInt(stcCount) * parseFloat(stcPrice) || 3157;
  const systemCost = 9900;
  const afterRebate = systemCost - stcVal;

  /* helpers to update a line item */
  const updateItem = (setter, items, idx, field, val) => {
    const copy = [...items];
    copy[idx] = { ...copy[idx], [field]: val };
    setter(copy);
  };
  const addItem = (setter, items) =>
    setter([...items, { title: '', value: '', size: '' }]);

  /* ─── A custom-line-item card (used in both Installer & Customer) ─── */
  const LineItemCard = ({ on, title, subtitle, items, setter }) => (
    <div style={{ background: '#FFF', border: '1px solid #E2E8F0', borderRadius: '14px', padding: '0', marginBottom: '16px', overflow: 'hidden' }}>
      {/* card header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px 20px' }}>
        <BoltIcon />
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: F, fontSize: '15px', fontWeight: 700, color: '#222F43' }}>{title}</div>
          <div style={{ fontFamily: F, fontSize: '12px', color: '#90A1B9' }}>{subtitle}</div>
        </div>
        <Toggle on={on.value} onClick={() => on.set(!on.value)} />
      </div>

      {on.value && (
        <div style={{ borderTop: '1px solid #F0F2F5', padding: '18px 20px' }}>
          {items.map((it, idx) => (
            <div key={idx} style={{ display: 'flex', gap: '14px', marginBottom: '14px' }}>
              {/* Title */}
              <div style={{ flex: 1.3 }}>
                <div style={{ fontFamily: F, fontSize: '12px', color: '#718096', marginBottom: '6px' }}>Title</div>
                <div style={{ background: '#F1F5F9', borderRadius: '10px', padding: '11px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <input
                    value={it.title}
                    placeholder="Incentive name"
                    onChange={e => updateItem(setter, items, idx, 'title', e.target.value)}
                    style={{ width: '100%', border: 'none', background: 'transparent', fontFamily: F, fontSize: '14px', fontWeight: 500, color: '#222F43', outline: 'none' }}
                  />
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}><path d="M6 9l6 6 6-6" stroke="#90A1B9" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </div>
              </div>
              {/* Value */}
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: F, fontSize: '12px', color: '#718096', marginBottom: '6px' }}>Value</div>
                <div style={{ background: '#F1F5F9', borderRadius: '10px', padding: '11px 14px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ fontFamily: F, fontSize: '14px', fontWeight: 600, color: '#222F43' }}>$</span>
                  <input
                    value={it.value}
                    placeholder="0"
                    onChange={e => updateItem(setter, items, idx, 'value', e.target.value)}
                    style={{ width: '100%', border: 'none', background: 'transparent', fontFamily: F, fontSize: '14px', fontWeight: 600, color: '#222F43', outline: 'none' }}
                  />
                </div>
              </div>
              {/* System Size */}
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: F, fontSize: '12px', color: '#718096', marginBottom: '6px' }}>System Size</div>
                <div style={{ background: '#EEF2FF', border: '1px solid #C7D2FE', borderRadius: '10px', padding: '11px 14px' }}>
                  <input
                    value={it.size ? `${it.size} kW` : ''}
                    placeholder="0 kW"
                    onChange={e => updateItem(setter, items, idx, 'size', e.target.value.replace(/[^\d.]/g, ''))}
                    style={{ width: '100%', border: 'none', background: 'transparent', fontFamily: F, fontSize: '14px', fontWeight: 600, color: '#4E61F6', outline: 'none' }}
                  />
                </div>
              </div>
            </div>
          ))}

          {/* Add custom line item */}
          <div
            onClick={() => addItem(setter, items)}
            style={{ border: '1px dashed #C7D2FE', borderRadius: '10px', padding: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer', background: '#FAFBFF' }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="#4E61F6" strokeWidth="1.8" strokeLinecap="round" /></svg>
            <span style={{ fontFamily: F, fontSize: '13px', fontWeight: 600, color: '#4E61F6' }}>Add Custom Line Item</span>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', background: 'transparent', overflowY: 'auto', alignItems: 'flex-start' }}>

      {/* ══════════ Left content (scrolls with the whole page) ══════════ */}
      <div style={{ flex: 1, padding: '28px 28px 60px' }}>

        {/* Page header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" stroke="#4E61F6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <h2 style={{ margin: 0, fontFamily: F, fontSize: '18px', fontWeight: 700, color: '#222F43' }}>Government Incentives</h2>
            <p style={{ margin: 0, fontFamily: F, fontSize: '13px', color: '#90A1B9' }}>STC rebates calculated from your system design and location</p>
          </div>
        </div>

        {/* Overview bar */}
        <div style={{ background: '#F0F4FF', border: '1px solid #C7D2FE', borderRadius: '10px', padding: '10px 16px', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="#4E61F6" strokeWidth="1.5" /><path d="M12 8v4M12 16v.5" stroke="#4E61F6" strokeWidth="1.5" strokeLinecap="round" /></svg>
          <span style={{ fontFamily: F, fontSize: '13px', color: '#4E61F6' }}>
            <strong>{systemKw}kW system</strong> · {18} panels · Zone {zone} · {stcCount} STCs @ ${stcPrice} each
          </span>
        </div>

        {/* 3 stat cards */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
          {/* Zone card */}
          <div style={{ flex: 1, background: '#FFF', border: '1px solid #E2E8F0', borderRadius: '14px', padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z" stroke="#4E61F6" strokeWidth="1.3" fill="none" /></svg>
            </div>
            <div style={{ fontFamily: F, fontSize: '22px', fontWeight: 700, color: '#222F43' }}>Zone {zone}</div>
            <div style={{ fontFamily: F, fontSize: '12px', color: '#90A1B9' }}>Postcode 2000</div>
            <div style={{ display: 'inline-flex', alignItems: 'center', height: '22px', padding: '0 10px', borderRadius: '20px', background: '#FFF7ED', border: '1px solid #FED7AA', fontFamily: F, fontSize: '11px', fontWeight: 600, color: '#F97316' }}>
              +{multiplier} multiplier
            </div>
          </div>

          {/* Certificates card */}
          <div style={{ flex: 1, background: '#FFF', border: '1px solid #E2E8F0', borderRadius: '14px', padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z" stroke="#4E61F6" strokeWidth="1.3" /><line x1="7" y1="7" x2="7.01" y2="7" stroke="#4E61F6" strokeWidth="2" strokeLinecap="round" /></svg>
            </div>
            <div style={{ fontFamily: F, fontSize: '22px', fontWeight: 700, color: '#222F43' }}>{stcCount}</div>
            <div style={{ fontFamily: F, fontSize: '13px', fontWeight: 600, color: '#64748B' }}>Certificates</div>
            <div style={{ display: 'inline-flex', alignItems: 'center', height: '22px', padding: '0 10px', borderRadius: '20px', background: '#F0F4FF', border: '1px solid #C7D2FE', fontFamily: F, fontSize: '11px', fontWeight: 600, color: '#4E61F6' }}>
              {deemingYears}-year deeming period
            </div>
          </div>

          {/* Total Rebate card (selected / blue) */}
          <div style={{ flex: 1, background: '#4E61F6', borderRadius: '14px', padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="white" strokeWidth="1.3" /><path d="M12 6v2M12 16v2M8.5 9.5C8.5 8.12 10.12 7 12 7s3.5 1.12 3.5 2.5-1.56 2.5-3.5 2.5-3.5 1.12-3.5 2.5S9.88 17 12 17s3.5-1.12 3.5-2.5" stroke="white" strokeWidth="1.3" strokeLinecap="round" /></svg>
            </div>
            <div style={{ fontFamily: F, fontSize: '22px', fontWeight: 700, color: '#FFF' }}>${stcVal.toLocaleString()}</div>
            <div style={{ fontFamily: F, fontSize: '13px', fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>Total Rebate Value</div>
            <div style={{ display: 'inline-flex', alignItems: 'center', height: '22px', padding: '0 10px', borderRadius: '20px', background: 'rgba(255,255,255,0.18)', fontFamily: F, fontSize: '11px', fontWeight: 600, color: '#FFF' }}>
              ~{Math.round((stcVal / systemCost) * 100)}% of system cost
            </div>
          </div>
        </div>

        {/* STC Configuration */}
        <div style={{ background: '#FFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '20px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="18" height="18" rx="2" stroke="#4E61F6" strokeWidth="1.5" /><path d="M3 9h18M9 3v18" stroke="#4E61F6" strokeWidth="1.5" /></svg>
            <span style={{ fontFamily: F, fontSize: '15px', fontWeight: 700, color: '#222F43' }}>STC Configuration</span>
          </div>
          <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: F, fontSize: '12px', fontWeight: 500, color: '#718096', marginBottom: '6px' }}>STC Market Price</div>
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '10px 14px' }}>
                <input
                  value={stcPrice}
                  onChange={e => setStcPrice(e.target.value)}
                  style={{ width: '100%', border: 'none', background: 'transparent', fontFamily: F, fontSize: '15px', fontWeight: 600, color: '#222F43', outline: 'none' }}
                />
              </div>
              <div style={{ fontFamily: F, fontSize: '11px', color: '#90A1B9', marginTop: '4px' }}>Market range: $35–$40 per STC</div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontFamily: F, fontSize: '12px', fontWeight: 500, color: '#718096' }}>Certificate Quantity</span>
                <span style={{ fontFamily: F, fontSize: '11px', color: '#4E61F6', fontWeight: 600 }}>Auto-calculated</span>
              </div>
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '10px 14px' }}>
                <input
                  value={stcCount}
                  onChange={e => setStcCount(e.target.value)}
                  style={{ width: '100%', border: 'none', background: 'transparent', fontFamily: F, fontSize: '15px', fontWeight: 600, color: '#222F43', outline: 'none' }}
                />
              </div>
              <div style={{ fontFamily: F, fontSize: '11px', color: '#90A1B9', marginTop: '4px' }}>Based on {systemKw}kW in Zone {zone}</div>
            </div>
          </div>

          {/* Calculation breakdown */}
          <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '14px 16px' }}>
            <div style={{ fontFamily: F, fontSize: '13px', fontWeight: 600, color: '#222F43', marginBottom: '12px' }}>Calculation Breakdown</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 24px' }}>
              {[
                ['System Size', `${systemKw} kW`],
                ['Zone Multiplier', multiplier],
                ['Deeming Period', `${deemingYears} years`],
                ['STC Count', `${stcCount} cents`],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontFamily: F, fontSize: '13px', color: '#64748B' }}>{k}</span>
                  <span style={{ fontFamily: F, fontSize: '13px', fontWeight: 600, color: '#222F43' }}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{ borderTop: '1px solid #E2E8F0', marginTop: '12px', paddingTop: '10px', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontFamily: F, fontSize: '14px', fontWeight: 700, color: '#222F43' }}>Total Rebate</span>
              <span style={{ fontFamily: F, fontSize: '14px', fontWeight: 700, color: '#4E61F6' }}>${stcVal.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Info boxes */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
          <div style={{ flex: 1, background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="#64748B" strokeWidth="1.5" /><path d="M12 8v4M12 16v.5" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" /></svg>
              <span style={{ fontFamily: F, fontSize: '12px', fontWeight: 700, color: '#64748B' }}>About STC Rebates</span>
            </div>
            <p style={{ margin: 0, fontFamily: F, fontSize: '12px', color: '#90A1B9', lineHeight: '18px' }}>STCs are government incentives under the Renewable Energy Target. The rebate is deducted from system cost at point of sale.</p>
          </div>
          <div style={{ flex: 1, background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '12px', padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="#16A34A" strokeWidth="1.5" /><path d="M8 12l3 3 5-5" stroke="#16A34A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
              <span style={{ fontFamily: F, fontSize: '12px', fontWeight: 700, color: '#16A34A' }}>Automatic Calculation</span>
            </div>
            <p style={{ margin: 0, fontFamily: F, fontSize: '12px', color: '#4B8B5A', lineHeight: '18px' }}>STC count updates automatically when you modify panel design. Manual override is available above.</p>
          </div>
        </div>

        {/* ══════════ NEW: Claimed By Installers ══════════ */}
        <LineItemCard
          title="Claimed By Installers"
          subtitle="Other Incentives that is offered by installer"
          on={{ value: installerOn, set: setInstallerOn }}
          items={installerItems}
          setter={setInstallerItems}
        />

        {/* ══════════ NEW: Claimed By Customer ══════════ */}
        <LineItemCard
          title="Claimed By Customer"
          subtitle="Other Incentives that is Claimed by Customer"
          on={{ value: customerOn, set: setCustomerOn }}
          items={customerItems}
          setter={setCustomerItems}
        />
      </div>

      {/* ══════════ Right dark sidebar (scrolls with the whole page) ══════════ */}
      <div style={{ width: 300, background: '', padding: '20px', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '16px', alignSelf: 'stretch' }}>

        {/* Rebate Summary dark card */}
        <div style={{ background: '#1E293B', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '14px', padding: '18px' }}>
          <div style={{ fontFamily: F, fontSize: '13px', fontWeight: 600, color: '#E2E8F0', marginBottom: '14px' }}>Rebate Summary</div>

          <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '10px', padding: '14px 16px', marginBottom: '8px' }}>
            <div style={{ fontFamily: F, fontSize: '12px', color: '#90A1B9', marginBottom: '6px' }}>Total STC Value</div>
            <div style={{ fontFamily: F, fontSize: '34px', fontWeight: 800, color: '#22C55E', lineHeight: 1 }}>${stcVal.toLocaleString()}</div>
          </div>

          <div style={{ marginTop: '6px' }}>
            <SideRow label="STCs Generated" value={stcCount} />
            <SideRow label="Market Price" value={`$${stcPrice}/cert`} />
            <SideRow label="Climate Zone" value={`Zone ${zone}`} />
            <SideRow label="System Size" value={`${systemKw} kW`} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0' }}>
              <span style={{ fontFamily: F, fontSize: '13px', color: '#90A1B9' }}>Deeming Period</span>
              <span style={{ fontFamily: F, fontSize: '13px', fontWeight: 600, color: '#E2E8F0' }}>{deemingYears} years</span>
            </div>
          </div>
        </div>

        {/* Impact On Total Cost light card */}
        <div style={{ background: '#FFF', borderRadius: '14px', padding: '18px' }}>
          <div style={{ fontFamily: F, fontSize: '13px', fontWeight: 600, color: '#222F43', marginBottom: '14px' }}>Impact On Total Cost</div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0' }}>
            <span style={{ fontFamily: F, fontSize: '13px', color: '#64748B' }}>Est. System Cost</span>
            <span style={{ fontFamily: F, fontSize: '13px', fontWeight: 600, color: '#222F43' }}>${systemCost.toLocaleString()}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #EEF1F5' }}>
            <span style={{ fontFamily: F, fontSize: '13px', color: '#64748B' }}>STC Rebate</span>
            <span style={{ fontFamily: F, fontSize: '13px', fontWeight: 600, color: '#22C55E' }}>-${stcVal.toLocaleString()}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px' }}>
            <span style={{ fontFamily: F, fontSize: '15px', fontWeight: 700, color: '#222F43' }}>After Rebate</span>
            <span style={{ fontFamily: F, fontSize: '18px', fontWeight: 800, color: '#4E61F6' }}>${Math.max(0, afterRebate).toLocaleString()}</span>
          </div>
        </div>

        {/* Green note */}
        <div style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: '10px', padding: '12px 14px' }}>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" style={{ marginTop: 1, flexShrink: 0 }}><circle cx="12" cy="12" r="9" stroke="#22C55E" strokeWidth="1.5" /><path d="M8 12l3 3 5-5" stroke="#22C55E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <span style={{ fontFamily: F, fontSize: '12px', color: '#86EFAC', lineHeight: '17px' }}>This ${stcVal.toLocaleString()} rebate will be deducted from your total in the Pricing step.</span>
          </div>
        </div>

        {/* Blue note */}
        <div style={{ background: 'rgba(78,97,246,0.08)', border: '1px solid rgba(78,97,246,0.2)', borderRadius: '10px', padding: '12px 14px' }}>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" style={{ marginTop: 1, flexShrink: 0 }}><circle cx="12" cy="12" r="9" stroke="#818CF8" strokeWidth="1.5" /><path d="M12 8v4M12 16v.5" stroke="#818CF8" strokeWidth="1.5" strokeLinecap="round" /></svg>
            <span style={{ fontFamily: F, fontSize: '12px', color: '#A5B4FC', lineHeight: '17px' }}>STC values fluctuate. Current ${stcPrice}/cert is an estimate and may change at installation.</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GovernmentIncentives;