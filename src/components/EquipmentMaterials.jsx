import React, { useState } from 'react';

const F = 'Urbanist, sans-serif';

// Summary row: label left, value right. Sizes per spec (11px / lh16.5).
const SideRow = ({ label, value, valueColor }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 0' }}>
    <span style={{ fontFamily: F, fontSize: '11px', lineHeight: '16.5px', fontWeight: 400, color: '#90A1B9' }}>{label}</span>
    <span style={{ fontFamily: F, fontSize: '13px', fontWeight: 600, color: valueColor || '#E2E8F0' }}>{value}</span>
  </div>
);

// Row inside the white cost card
const CostRow = ({ label, value, valueColor }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0' }}>
    <span style={{ fontFamily: F, fontSize: '12px', lineHeight: '16.5px', fontWeight: 400, color: '#90A1B9' }}>{label}</span>
    <span style={{ fontFamily: F, fontSize: '13px', fontWeight: 600, color: valueColor || '#222F43' }}>{value}</span>
  </div>
);

// Tag / price-tag icon (14×14, #4E61F6) — for line items & header title
const TagIcon = ({ size = 14, color = '#4E61F6' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx="7" cy="7" r="1.3" fill={color}/>
  </svg>
);

// Calculator icon (14×14, #4E61F6) — for table header
const CalcIcon = ({ size = 14, color = '#4E61F6' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect x="4" y="2" width="16" height="20" rx="2" stroke={color} strokeWidth="1.8"/>
    <path d="M8 6h8" stroke={color} strokeWidth="1.8" strokeLinecap="round"/>
    <path d="M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h.01M16 19h.01" stroke={color} strokeWidth="2" strokeLinecap="round"/>
  </svg>
);

const EquipmentMaterials = () => {
  const [lineItems, setLineItems] = useState([
    { id: 1, name: 'Racking & Mounting System', desc: 'tile roof compatible', qty: 18, unit: 85,  icon: '📎' },
    { id: 2, name: 'Electrical Components & Wiring', desc: 'Cables, connectors, isolators, junction boxes', qty: 1, unit: 1200, icon: '📎' },
  ]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newItem, setNewItem] = useState({ name: '', desc: '', qty: '', unit: '' });

  const equipSubtotal = lineItems.reduce((s, i) => s + i.qty * i.unit, 0);
  const misc          = 850;
  const marginPct     = 25;
  const gstPct        = 10;
  const stcRebate     = 3157;
  const margin        = Math.round(equipSubtotal * marginPct / 100);
  const gst           = Math.round((equipSubtotal + misc + margin) * gstPct / 100);
  const netPayable    = equipSubtotal + misc + margin + gst - stcRebate;
  const costSubtotal  = equipSubtotal + misc + margin + gst;
  const wattCost      = (netPayable / (6600)).toFixed(2);

  const addItem = () => {
    if (!newItem.name) return;
    setLineItems(p => [...p, { id: Date.now(), ...newItem, qty: Number(newItem.qty) || 1, unit: Number(newItem.unit) || 0 }]);
    setNewItem({ name: '', desc: '', qty: '', unit: '' });
    setShowAddForm(false);
  };

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', background: 'transparent', overflowY: 'auto', alignItems: 'flex-start' }}>

      {/* ── Left ── */}
      <div style={{ flex: 1, padding: '28px 28px 60px' }}>

        {/* Page header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '20px' }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <TagIcon size={20} color="#4E61F6"/>
          </div>
          <div>
            <h2 style={{ margin: 0, fontFamily: F, fontSize: '20px', fontWeight: 700, color: '#222F43' }}>Equipment &amp; materials</h2>
            <p style={{ margin: '2px 0 0', fontFamily: F, fontSize: '12px', fontWeight: 400, lineHeight: '19.2px', color: '#90A1B9' }}>Comprehensive cost breakdown with dynamic pricing and rebates</p>
          </div>
        </div>

        {/* Overview bar — bg #4E61F6 5%, border #4E61F6 15%, radius 12, padding 14, gap 12 */}
        <div style={{ background: 'rgba(78,97,246,0.05)', border: '1px solid rgba(78,97,246,0.15)', borderRadius: '12px', padding: '14px', display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="9" stroke="#4E61F6" strokeWidth="1.5"/><path d="M12 8v4M12 16v.5" stroke="#4E61F6" strokeWidth="1.5" strokeLinecap="round"/></svg>
          <span style={{ fontFamily: F, fontSize: '13px', fontWeight: 400, color: '#45556C' }}>
            6.60kW system · 18 panels · Zone 3 · 91 STCs @ $38.5 each
          </span>
        </div>

        {/* Equipment table */}
        <div style={{ background: '#FFF', border: '1px solid #F1F5F9', borderRadius: '12px', overflow: 'hidden', marginBottom: '12px' }}>
          {/* Table header — bg #F5F4F7 60%, border-bottom #F1F5F9, padding 12/16, gap 12 */}
          <div style={{ display: 'flex', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid #F1F5F9', background: 'rgba(245,244,247,0.6)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
              <CalcIcon size={14} color="#4E61F6"/>
              <span style={{ fontFamily: F, fontSize: '14px', fontWeight: 600, color: '#131927' }}>Equipment &amp; Materials</span>
            </div>
            <div style={{ display: 'flex', gap: '0', width: '220px' }}>
              {['Qty', 'Unit', 'Total'].map(h => (
                <div key={h} style={{ flex: 1, textAlign: 'right', fontFamily: F, fontSize: '10px', lineHeight: '16px', fontWeight: 400, color: '#90A1B9' }}>{h}</div>
              ))}
            </div>
          </div>

          {/* Rows */}
          {lineItems.map((item, idx) => {
            const iconBg = idx % 2 === 0 ? '#EEF2FF' : '#FDF1E3';
            return (
            <div key={item.id} style={{ display: 'flex', alignItems: 'center', padding: '12px 16px', gap: '12px', borderBottom: idx < lineItems.length - 1 ? '1px solid #F8FAFC' : 'none' }}>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <TagIcon size={14} color="#4E61F6"/>
                </div>
                <div>
                  <div style={{ fontFamily: F, fontSize: '13px', fontWeight: 500, color: '#131927' }}>{item.name}</div>
                  <div style={{ fontFamily: F, fontSize: '11px', fontWeight: 400, color: '#90A1B9', marginTop: '2px' }}>{item.desc}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0', width: '220px' }}>
                <div style={{ flex: 1, textAlign: 'right', fontFamily: F, fontSize: '13px', color: '#90A1B9' }}>{item.qty}</div>
                <div style={{ flex: 1, textAlign: 'right', fontFamily: F, fontSize: '13px', color: '#90A1B9' }}>${item.unit.toLocaleString()}</div>
                <div style={{ flex: 1, textAlign: 'right', fontFamily: F, fontSize: '13px', fontWeight: 600, color: '#131927' }}>${(item.qty * item.unit).toLocaleString()}</div>
              </div>
            </div>
            );
          })}

          {/* Add form — Custom Items section */}
          {showAddForm && (
            <div style={{ borderTop: '1px solid #F1F5F9' }}>
              {/* Section header */}
              <div style={{ padding: '10px 16px', background: '#F9F9FB', borderBottom: '1px solid #F1F5F9' }}>
                <span style={{ fontFamily: F, fontSize: '11px', fontWeight: 400, color: '#90A1B9' }}>Custom Items</span>
              </div>
              {/* Input row */}
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', padding: '14px 16px', background: '#FFF' }}>
                <input
                  placeholder="Custom Item"
                  value={newItem.name}
                  onChange={e => setNewItem(p => ({ ...p, name: e.target.value }))}
                  style={{ flex: 1, height: 44, borderRadius: 22, border: 'none', background: '#F5F5F7', padding: '0 18px', fontFamily: F, fontSize: '14px', color: '#131927', outline: 'none' }}
                />
                <input
                  placeholder="QTY"
                  value={newItem.qty}
                  onChange={e => setNewItem(p => ({ ...p, qty: e.target.value }))}
                  style={{ width: 70, height: 44, borderRadius: 22, border: 'none', background: '#F5F5F7', padding: '0 16px', fontFamily: F, fontSize: '14px', color: '#131927', outline: 'none', textAlign: 'left' }}
                />
                <input
                  placeholder="0"
                  value={newItem.unit}
                  onChange={e => setNewItem(p => ({ ...p, unit: e.target.value }))}
                  style={{ width: 80, height: 44, borderRadius: 22, border: 'none', background: '#F5F5F7', padding: '0 16px', fontFamily: F, fontSize: '14px', color: '#131927', outline: 'none', textAlign: 'left' }}
                />
                <button
  onClick={addItem}
  title="Add"
  style={{ 
    width: 54, // Increased button size slightly to fit the bigger icon
    height: 54, 
    borderRadius: 21, 
    border: 'none', 
    background: '#4E61F6', 
    display: 'flex', 
    alignItems: 'center', 
    justifyContent: 'center', 
    cursor: 'pointer', 
    flexShrink: 0 
  }}
>
  {/* Added style={{ transform: 'scale(1.3)' }} to the SVG */}
  <svg width="44" height="44" viewBox="0 0 24 24" fill="none" style={{ transform: 'scale(1.3)' }}>
    <circle cx="12" cy="12" r="8.5" stroke="#FFF" strokeWidth="2"/>
    <path d="M8.5 12.2l2.3 2.3 4.4-4.8" stroke="#FFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
</button>
              </div>
            </div>
          )}

          {/* Subtotal row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', borderTop: '1px solid #F1F5F9', background: 'rgba(245,244,247,0.4)' }}>
            <span style={{ fontFamily: F, fontSize: '13px', fontWeight: 500, color: '#45556C' }}>Equipment Subtotal</span>
            <span style={{ fontFamily: F, fontSize: '15px', fontWeight: 700, color: '#131927' }}>${equipSubtotal.toLocaleString()}</span>
          </div>
        </div>

        {/* Add custom line item */}
        <button
          onClick={() => setShowAddForm(true)}
          style={{ width: '100%', height: '42px', borderRadius: '10px', border: '1.5px dashed #CBD5E1', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontFamily: F, fontSize: '13px', fontWeight: 600, color: '#64748B', cursor: 'pointer' }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="#64748B" strokeWidth="2" strokeLinecap="round"/></svg>
          Add Custom Line Item
        </button>
      </div>

      {/* ── Right column — Materials Summery (3 stacked sections) ── */}
      <div style={{ width: 329, flexShrink: 0, padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px', background: 'transparent' }}>

        {/* ── Section 1: dark summary card ── */}
        <div style={{ background: '#131927', borderRadius: '14px', padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: '9px' }}>

          {/* Title — Urbanist 400 10/16, title case */}
          <div style={{ fontFamily: F, fontSize: '10px', lineHeight: '16px', fontWeight: 400, color: '#FFF' }}>Materials Summery</div>

          {/* Net Payable card — radius 16, padding 14, gap 4, bg #1E2432 */}
          <div style={{ background: '#1E2432', borderRadius: '16px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ fontFamily: F, fontSize: '10px', lineHeight: '16px', fontWeight: 400, color: '#FFF' }}>Net Payable</div>
            <div style={{ fontFamily: F, fontSize: '32px', lineHeight: '32px', fontWeight: 400, color: '#05DF72' }}>${netPayable.toLocaleString()}</div>
            <div style={{ fontFamily: F, fontSize: '10px', lineHeight: '16px', fontWeight: 400, color: '#5A6B82' }}>inc. GST · after rebates</div>
          </div>

          {/* Equipment / Miscellaneous group */}
          <div style={{ marginTop: '4px' }}>
            <SideRow label="Equipment" value={`$${equipSubtotal.toLocaleString()}`} valueColor="#FFFFFF"/>
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.07)', margin: '6px 0' }} />
            <SideRow label="Miscellaneous" value={`$${misc.toLocaleString()}`} valueColor="#FFFFFF"/>
          </div>

          {/* Divider */}
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }} />

          {/* Margin / GST / Rebates group */}
          <div>
            <SideRow label={`Margin (${marginPct}%)`} value={`+$${margin.toLocaleString()}`} valueColor="#FFFFFF"/>
            <SideRow label={`GST (${gstPct}%)`} value={`+$${gst.toLocaleString()}`} valueColor="#FFFFFF"/>
            <SideRow label="Rebates" value={`-$${stcRebate.toLocaleString()}`} valueColor="#05DF72"/>
          </div>
        </div>

        {/* ── Section 2: white cost card ── */}
        <div style={{ background: '#FFF', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column' }}>
          <CostRow label="Cost Subtotal" value={`$${costSubtotal.toLocaleString()}`} valueColor="#222F43"/>
          <CostRow label="Total Rebates" value={`$${stcRebate.toLocaleString()}`} valueColor="#05DF72"/>
          <CostRow label="$/Watt" value={`$${wattCost}`} valueColor="#222F43"/>
        </div>

        {/* ── Section 3: callouts ── */}
        <div style={{ background: '#DFFFF1', borderRadius: '10px', padding: '12px 14px' }}>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" style={{ marginTop: 1, flexShrink: 0 }}><circle cx="12" cy="12" r="9" stroke="#22C55E" strokeWidth="1.5"/><path d="M8 12l3 3 5-5" stroke="#22C55E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            <span style={{ fontFamily: F, fontSize: '11px', color: '#15803D', lineHeight: '16px' }}>This ${stcRebate.toLocaleString()} rebate will be deducted from your total in the Pricing step.</span>
          </div>
        </div>

        <div style={{ background: '#EDEDF7', borderRadius: '10px', padding: '12px 14px' }}>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" style={{ marginTop: 1, flexShrink: 0 }}><circle cx="12" cy="12" r="9" stroke="#6366F1" strokeWidth="1.5"/><path d="M12 8v4M12 16v.5" stroke="#6366F1" strokeWidth="1.5" strokeLinecap="round"/></svg>
            <span style={{ fontFamily: F, fontSize: '11px', color: '#64748B', lineHeight: '16px' }}>STC values fluctuate. Current $38.5/cert is an estimate and may change at installation.</span>
          </div>
        </div>

      </div>
    </div>
  );
};

export default EquipmentMaterials;