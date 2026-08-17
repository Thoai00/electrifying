import React, { useRef, useState, useCallback, useEffect } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export const F = "'Urbanist', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
const fmtNum = n => (n != null ? Math.round(Number(n)).toLocaleString() : '—');
export const fmtKw  = n => (n != null ? Number(n).toFixed(2) : '—');
const fmtMoney = n => '$' + fmtNum(n);

function orientAz(az) {
  const a = ((Number(az) % 360) + 360) % 360;
  if (a <= 22.5 || a > 337.5) return 'N';
  if (a <= 67.5)  return 'NE';
  if (a <= 112.5) return 'E';
  if (a <= 157.5) return 'SE';
  if (a <= 202.5) return 'S';
  if (a <= 247.5) return 'SW';
  if (a <= 292.5) return 'W';
  return 'NW';
}

export function buildData(props) {
  const {
    formData = {}, confirmedLocation, panels = [], panelCount = 0,
    solarMounting = 'flush', solarSlope = 22,
    selectedProduct, roofArea = '0',
    pitch = 22, azimuth = 180, material = 'Tile',
    shadingLossPct, solarInsights,
    energyTariff = 0.32,          // $/kWh used for savings model
    feedInTariff = 0.08,          // $/kWh exported (info only)
    billEscalation = 0.03,        // annual electricity price rise for lifetime savings
    selfConsumptionPct = 55,      // % of generation used onsite
  } = props;

  const panelProduct  = selectedProduct ?? panels[panels.length - 1]?.product ?? null;
  const panelWatts    = panelProduct?.ratingW ?? 440;
  const systemKw      = (panelCount * panelWatts) / 1000;
  const annualKwh     = solarInsights?.yearlyEnergyKwh ?? Math.round(systemKw * 1450);
  const co2Kg         = solarInsights?.yearlyCarbon != null
    ? Math.round(solarInsights.yearlyCarbon * 1000)
    : Math.round(annualKwh * 0.82);
  const installCost   = Math.round(systemKw * 800 + 1800);
  const systemCost    = panelCount * (panelProduct?.price ?? 280) + installCost;
  const annualSavings = Math.round(annualKwh * 0.32);
  const netInvestment = Math.round(systemCost * 0.68);
  const paybackYrs    = annualSavings > 0 ? (netInvestment / annualSavings).toFixed(1) : '—';
  const azNum         = parseFloat(azimuth) || 180;
  const dailyKwh      = +(annualKwh / 365).toFixed(1);
  const monthlyKwh    = Math.round(annualKwh / 12);

  // ── Monthly performance model (Southern-hemisphere shaped) ──────────────────
  const genWeights  = [1.30,1.20,1.06,0.90,0.78,0.70,0.74,0.86,1.00,1.14,1.26,1.36];
  const consWeights = [0.96,0.93,0.95,0.98,1.02,1.10,1.12,1.07,1.00,0.97,0.95,0.95];
  const sumGW = genWeights.reduce((a, b) => a + b, 0);
  const sumCW = consWeights.reduce((a, b) => a + b, 0);
  const annualCons = Math.max(1, Math.round(annualKwh / 1.46)); // ⇒ ≈146% energy from solar
  const monthlyGen  = genWeights.map(w  => Math.round(annualKwh  * w / sumGW));
  const monthlyCons = consWeights.map(w => Math.round(annualCons * w / sumCW));
  const energyFromSolarPct = Math.round((annualKwh / annualCons) * 100);
  const exportPct = Math.max(0, 100 - selfConsumptionPct);

  // ── Bill savings model ──────────────────────────────────────────────────────
  const beforeBill = Math.round(annualCons * energyTariff);
  const afterBill  = Math.max(0, beforeBill - annualSavings);
  const billReductionPct = beforeBill > 0 ? Math.round((1 - afterBill / beforeBill) * 100) : 0;
  let cum = 0;
  const cumYears = [];
  for (let y = 1; y <= 25; y++) {
    cum += annualSavings * Math.pow(1 + billEscalation, y - 1);
    cumYears.push({ year: y, value: Math.round(cum) });
  }
  const lifetimeSavings = cumYears[cumYears.length - 1].value;

  // ── Investment / quotation model ────────────────────────────────────────────
  const stcQty          = Math.round(systemKw * 9.2);           // zone 3 approximation
  const stcPriceEach    = 38;
  const stcDiscount     = stcQty * stcPriceEach;
  const grossSystemPrice = systemCost;
  const purchasePrice   = Math.max(0, grossSystemPrice - stcDiscount);
  const gstOnGross      = Math.round(grossSystemPrice / 11);
  const gstOnPurchase   = Math.round(purchasePrice / 11);
  const deposit         = Math.round(purchasePrice * 0.10);
  const dailySolarValue = +(annualSavings / 365).toFixed(2);
  const dailySystemCost = +(purchasePrice / 25 / 365).toFixed(2);
  const investPayback   = annualSavings > 0 ? (purchasePrice / annualSavings).toFixed(1) : '—';
  const breakEvenYear   = annualSavings > 0 ? Math.ceil(purchasePrice / annualSavings) : '—';

  return {
    customer: {
      name: [formData.firstName, formData.lastName].filter(Boolean).join(' ') || 'Valued Customer',
    },
    address: confirmedLocation?.address ?? '',
    date: new Date().toLocaleDateString('en-AU', { year: 'numeric', month: 'short', day: 'numeric' }),
    system: {
      panelCount, panelWatts, systemKw, annualKwh, dailyKwh, monthlyKwh,
      panelName:     panelProduct?.name ?? (panelProduct ? `${panelProduct.brand} ${panelWatts}W` : 'Trina Vertex S+ 440W'),
      panelBrand:    panelProduct?.brand      ?? 'Trina',
      panelTech:     panelProduct?.technology ?? 'Monocrystalline PERC',
      panelWarrantyProduct:  panelProduct?.productWarrantyYrs  ?? 25,
      panelWarrantyPerf:     panelProduct?.performanceWarrantyYrs ?? 30,
      mounting: { flush:'Flush (Roof-Integrated)', tilt:'Tilt Frame', dual:'East-West A-Frame' }[solarMounting] ?? solarMounting,
      tiltDeg:  solarSlope,
      azimuth:  `${Math.round(azNum)}° (${orientAz(azNum)})`,
      pitchDeg: parseFloat(pitch) || 22,
      material,
      roofAreaSqm: parseFloat(roofArea) || 0,
      shading: shadingLossPct,
    },
    financial: { systemCost, netInvestment, annualSavings, paybackYrs, co2Kg },
    investment: {
      grossSystemPrice, gstOnGross, stcDiscount, stcQty, stcPriceEach,
      purchasePrice, gstOnPurchase, deposit,
      annualSavings, investPayback, breakEvenYear, lifetimeSavings,
      dailySolarValue, dailySystemCost,
    },
    performance: {
      months: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
      gen: monthlyGen, cons: monthlyCons,
      energyFromSolarPct, selfConsumptionPct, exportPct,
      shadingLossPct: shadingLossPct ?? 0,
    },
    savings: {
      beforeBill, afterBill, annualSavings, billReductionPct,
      lifetimeSavings, cumYears, energyTariff, feedInTariff, billEscalation,
    },
    env: (() => {
      const co2TonsPerYear  = +(co2Kg / 1000).toFixed(1);
      const lifetimeCO2Kg   = co2Kg * 25;
      const treesPlanted    = Math.round(lifetimeCO2Kg / 22.3);
      const carKmAvoided    = Math.round(lifetimeCO2Kg / 0.18 / 1000);  // in thousands
      const flightsAvoided  = Math.round(lifetimeCO2Kg / 1400);
      const carsOffRoad     = Math.round(lifetimeCO2Kg / 1000 / 2.7);
      const lifetimeCO2Tonnes = Math.round(lifetimeCO2Kg / 1000);
      return { co2TonsPerYear, energyFromSolarPct, treesPlanted, carKmAvoided, flightsAvoided, carsOffRoad, lifetimeCO2Tonnes };
    })(),
  };
}

// ─── Tiny helpers ──────────────────────────────────────────────────────────────

const BTN = {
  display: 'flex', alignItems: 'center', gap: '6px',
  padding: '8px 14px', borderRadius: '10px',
  fontFamily: F, fontSize: '13px', fontWeight: 600,
  cursor: 'pointer', transition: 'all 0.15s', whiteSpace: 'nowrap',
  border: 'none',
};

// ─── Hero cover (spec: pad 12/20, height ~283px) ───────────────────────────────

function HeroCover({ systemKw, customerName, date, mapHires }) {
  return (
    <div style={{
      position: 'relative', borderRadius: '12px 12px 0 0', overflow: 'hidden',
      minHeight: '283px', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
      padding: '12px 20px',
      background: mapHires
        ? `url(${mapHires}) center/cover no-repeat`
        : 'linear-gradient(160deg,#0f2347 0%,#122b56 40%,#183a6e 70%,#1e4d7b 100%)',
    }}>
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(to bottom, rgba(8,18,40,0.35) 0%, rgba(8,18,40,0.78) 100%)',
      }}/>

      <div style={{ position: 'absolute', top: 12, left: 20, right: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 2 }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: '7px',
          background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255,255,255,0.25)', borderRadius: '8px',
          padding: '6px 12px',
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L2 7l10 5 10-5-10-5z" stroke="white" strokeWidth="1.5" strokeLinejoin="round"/>
            <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="white" strokeWidth="1.5" strokeLinejoin="round"/>
          </svg>
          <span style={{ fontFamily: F, fontSize: '12px', fontWeight: 700, color: 'rgba(255,255,255,0.9)', letterSpacing: '0.03em' }}>electrifying</span>
        </div>
        <div style={{
          background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255,255,255,0.25)', borderRadius: '8px',
          padding: '6px 12px',
        }}>
          <div style={{ fontFamily: F, fontSize: '10px', color: 'rgba(255,255,255,0.6)', marginBottom: '1px' }}>Prepared</div>
          <div style={{ fontFamily: F, fontSize: '12px', fontWeight: 600, color: '#fff' }}>{date}</div>
        </div>
      </div>

      <div style={{ position: 'relative', zIndex: 2 }}>
        <div style={{ fontFamily: F, fontSize: '11px', fontWeight: 600, color: 'rgba(255,255,255,0.6)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '8px' }}>Solar Energy Proposal</div>
        <div style={{ fontFamily: F, fontSize: '40px', fontWeight: 800, color: '#fff', lineHeight: 1.05, letterSpacing: '-0.02em', marginBottom: '8px' }}>
          {fmtKw(systemKw)}kW Solar System
        </div>
        <div style={{ fontFamily: F, fontSize: '14px', color: 'rgba(255,255,255,0.75)' }}>
          Prepared for {customerName}
        </div>
      </div>
    </div>
  );
}

// ─── KPI bar ───────────────────────────────────────────────────────────────────

function KpiBar({ annualKwh, netInvestment, paybackYrs, systemCost }) {
  const items = [
    { label: 'Annual Output', value: fmtNum(annualKwh), unit: 'kWh', valueColor: '#F59E0B', circleBg: '#FEF3E2',
      icon: (<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M13 2L4.093 12.688H11L10 22l8.5-10.688H12.5L13 2Z" stroke="#F59E0B" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>) },
    { label: 'Net Investment', value: `$${fmtNum(netInvestment)}`, unit: '', valueColor: '#1E293B', circleBg: '#EEF1FF',
      icon: (<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" stroke="#6366F1" strokeWidth="1.7" strokeLinecap="round"/></svg>) },
    { label: 'Payback Period', value: paybackYrs, unit: 'years', valueColor: '#16A34A', circleBg: '#E7F9EE',
      icon: (<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M3 17l6-6 4 4 7-7M21 8v5M21 8h-5" stroke="#16A34A" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>) },
    { label: 'Net System Price', value: `$${fmtNum(systemCost)}`, unit: '', valueColor: '#2563EB', circleBg: '#E6F0FB',
      icon: (<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M3 17l6-6 4 4 7-7M21 8v5M21 8h-5" stroke="#2563EB" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>) },
  ];

  return (
    <div style={{ display: 'flex', background: '#fff', borderBottom: '1px solid #F1F5F9' }}>
      {items.map(({ label, value, unit, valueColor, circleBg, icon }, i) => (
        <div key={label} style={{
          flex: 1, display: 'flex', alignItems: 'center', gap: '12px',
          padding: '18px 20px',
          borderRight: i < items.length - 1 ? '1px solid #F1F5F9' : 'none',
        }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', background: circleBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{icon}</div>
          <div>
            <div style={{ fontFamily: F, fontSize: '11px', color: '#94A3B8', marginBottom: '3px' }}>{label}</div>
            <div style={{ fontFamily: F, fontSize: '18px', fontWeight: 700, color: valueColor, lineHeight: 1 }}>
              {value}{unit && <span style={{ fontSize: '12px', fontWeight: 500, color: '#94A3B8', marginLeft: '4px' }}>{unit}</span>}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Spec pill / action link ────────────────────────────────────────────────────

const SpecPill = ({ label, value }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', borderRadius: '8px', background: '#fff', border: '1px solid #E8ECF4' }}>
    <span style={{ fontFamily: F, fontSize: '11px', color: '#94A3B8' }}>{label}</span>
    <span style={{ fontFamily: F, fontSize: '12px', fontWeight: 700, color: '#4E61F6' }}>{value}</span>
  </div>
);

const ActionLink = ({ children }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 11px', borderRadius: '8px', border: '1px solid #E2E8F0', background: '#fff', fontFamily: F, fontSize: '12px', fontWeight: 600, color: '#4E61F6', cursor: 'pointer' }}>
    {children}
  </div>
);

// ─── Equipment card ─────────────────────────────────────────────────────────────

function EquipmentCard({ typeIcon, typeLabel, typeBg = '#EEF2FF', typeColor = '#4E61F6',
  productName, quantity, specs, description, brandName, productImage }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #E8ECF4', borderRadius: '12px', padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: 38, height: 38, borderRadius: '50%', background: typeBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{typeIcon}</div>
          <span style={{ fontFamily: F, fontSize: '14px', fontWeight: 700, color: '#334155' }}>{typeLabel}</span>
        </div>
        <div style={{ width: 109, height: 109, borderRadius: '8px', background: productImage ? `url(${productImage}) center/contain no-repeat #fff` : '#F8FAFC', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {!productImage && (
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
              <rect x="2" y="4" width="20" height="16" rx="2" stroke="#CBD5E1" strokeWidth="1.3"/>
              <path d="M6 8h12M6 12h8M6 16h6" stroke="#CBD5E1" strokeWidth="1.3" strokeLinecap="round"/>
            </svg>
          )}
        </div>
      </div>

      <div style={{ fontFamily: F, fontSize: '18px', fontWeight: 700, color: '#1E293B' }}>
        {quantity && <span style={{ color: typeColor }}>{quantity}× </span>}{productName}
      </div>

      {specs && specs.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {specs.map(([label, value]) => <SpecPill key={label} label={label} value={value} />)}
        </div>
      )}

      {description && (
        <div style={{ fontFamily: F, fontSize: '12px', color: '#64748B', lineHeight: '1.8', whiteSpace: 'pre-line' }}>{description}</div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '2px', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <ActionLink>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="#4E61F6" strokeWidth="1.8"/><circle cx="12" cy="12" r="3" stroke="#4E61F6" strokeWidth="1.8"/></svg>
            View Specs
          </ActionLink>
          <ActionLink>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" stroke="#4E61F6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" stroke="#4E61F6" strokeWidth="1.8" strokeLinecap="round"/></svg>
            Details
          </ActionLink>
          <ActionLink>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" stroke="#4E61F6" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
            Manufacturer
          </ActionLink>
        </div>
        {brandName && (
          <div style={{ fontFamily: F, fontSize: '15px', fontWeight: 800, color: '#94A3B8', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{brandName}</div>
        )}
      </div>
    </div>
  );
}

// ─── Energy stats footer ─────────────────────────────────────────────────────────

function EnergyStats({ dailyKwh, monthlyKwh, annualKwh }) {
  const stats = [
    { label: 'Daily Average',   value: `${dailyKwh} kWh` },
    { label: 'Monthly Average', value: `${fmtNum(monthlyKwh)} kWh` },
    { label: 'Annual Total',    value: `${fmtNum(annualKwh)} kWh` },
  ];
  return (
    <div style={{ padding: '0 20px 20px', background: '#fff', borderRadius: '0 0 12px 12px' }}>
      <div style={{ display: 'flex', background: '#F8FAFC', border: '1px solid #F1F5F9', borderRadius: '12px', overflow: 'hidden' }}>
        {stats.map(({ label, value }, i) => (
          <div key={label} style={{ flex: 1, padding: '16px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '4px', borderRight: i < stats.length - 1 ? '1px solid #E8ECF4' : 'none' }}>
            <div style={{ fontFamily: F, fontSize: '11px', color: '#94A3B8' }}>{label}</div>
            <div style={{ fontFamily: F, fontSize: '20px', fontWeight: 700, color: '#4E61F6', letterSpacing: '-0.02em' }}>{value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════════
   NEW SECTIONS
   ════════════════════════════════════════════════════════════════════════════ */

// Reusable section card (eyebrow + divider + big title + content) ─────────────────
function SectionCard({ eyebrow, eyebrowIcon, eyebrowBg = '#EEF2FF', title, children }) {
  return (
    <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #E8ECF4', boxShadow: '0 2px 12px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '9px', padding: '16px 20px' }}>
        <div style={{ width: 28, height: 28, borderRadius: '8px', background: eyebrowBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{eyebrowIcon}</div>
        <span style={{ fontFamily: F, fontSize: '13px', fontWeight: 600, color: '#64748B' }}>{eyebrow}</span>
      </div>
      <div style={{ height: 1, background: '#F1F5F9' }}/>
      <div style={{ padding: '20px' }}>
        {title && <div style={{ fontFamily: F, fontSize: '22px', fontWeight: 800, color: '#1E293B', marginBottom: '18px' }}>{title}</div>}
        {children}
      </div>
    </div>
  );
}

// ── How Your System Works ─────────────────────────────────────────────────────

const FLOW_TABS  = ['Generating Excess Solar', 'Partially Offset Usage', 'Night'];
const FLOW_NODES = {
  home:    { x: 300, y: 64,  label: 'HOME' },
  solar:   { x: 176, y: 150, label: 'SOLAR' },
  grid:    { x: 424, y: 150, label: 'GRID' },
  battery: { x: 300, y: 232, label: 'BATTERY' },
};
const FLOW_EDGES = [
  { id: 'sh', a: 'solar', b: 'home' },
  { id: 'gh', a: 'grid',  b: 'home' },
  { id: 'sb', a: 'solar', b: 'battery' },
  { id: 'hb', a: 'home',  b: 'battery' },
];
const FLOW_STATES = [
  { active: ['sh', 'sb', 'gh'], nodes: ['home', 'solar', 'grid', 'battery'],
    text: 'Your solar panels are producing more energy than your home needs. Excess power charges your battery and any surplus is exported to the grid for a feed-in tariff credit.' },
  { active: ['sh', 'gh'], nodes: ['home', 'solar', 'grid'],
    text: 'Your solar is covering part of your home\u2019s demand. The shortfall is drawn from the grid, while your battery stays on standby.' },
  { active: ['hb', 'gh'], nodes: ['home', 'grid', 'battery'],
    text: 'At night your panels aren\u2019t generating. Your home runs on stored battery power first, then tops up from the grid once the battery is depleted.' },
];
const NODE_ICON = {
  home:    (<><path d="M-6 0 L0 -6 L6 0" /><path d="M-4 0 V6 H4 V0" /></>),
  solar:   (<path d="M1 -7 L-5 1 H0 L-1 7 L5 -1 H0 Z" fill="#fff" stroke="none" />),
  grid:    (<path d="M-1 -7 L5 1 H0 L1 7 L-5 -1 H0 Z" fill="#fff" stroke="none" />),
  battery: (<><rect x="-6" y="-6" width="12" height="13" rx="2" /><path d="M-2 -8 H2" /><path d="M0 -3 V3" /></>),
};

function SystemFlowDiagram({ tab }) {
  const st = FLOW_STATES[tab];
  return (
    <svg viewBox="0 0 600 280" width="100%" style={{ display: 'block' }}>
      <style>{`@keyframes flowDash{to{stroke-dashoffset:-16}}.flow-line{animation:flowDash .7s linear infinite}`}</style>

      {FLOW_EDGES.map(e => {
        const a = FLOW_NODES[e.a], b = FLOW_NODES[e.b];
        const on = st.active.includes(e.id);
        return (
          <line key={e.id} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={on ? '#4E61F6' : '#CBD5E1'} strokeWidth={on ? 2 : 1.4}
            strokeDasharray="5 5" className={on ? 'flow-line' : ''} opacity={on ? 1 : 0.55} />
        );
      })}

      {Object.keys(FLOW_NODES).map(key => {
        const n = FLOW_NODES[key];
        const active = st.nodes.includes(key);
        return (
          <g key={key}>
            <rect x={n.x - 23} y={n.y - 23} width={46} height={46} rx={13} fill={active ? '#4E61F6' : '#C7CEF7'} />
            <g transform={`translate(${n.x},${n.y})`} stroke="#fff" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" fill="none">
              {NODE_ICON[key]}
            </g>
            <text x={n.x} y={n.y + 39} textAnchor="middle" fontFamily={F} fontSize="11" fontWeight="700"
              fill={active ? '#475569' : '#94A3B8'} letterSpacing="0.08em">{n.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

function SystemWorksSection() {
  const [tab, setTab] = useState(1);
  return (
    <SectionCard
      eyebrow="System Visualisation"
      eyebrowBg="#E6F0FB"
      eyebrowIcon={
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9" stroke="#2563EB" strokeWidth="1.7"/>
          <path d="M3 12h18M12 3c2.5 2.5 2.5 15 0 18M12 3c-2.5 2.5-2.5 15 0 18" stroke="#2563EB" strokeWidth="1.5"/>
        </svg>
      }
      title="How Your System Works"
    >
      {/* tab pill */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
        <div style={{ display: 'inline-flex', background: '#F1F4F9', borderRadius: '999px', padding: '4px' }}>
          {FLOW_TABS.map((label, i) => (
            <button key={label} onClick={() => setTab(i)}
              style={{
                ...BTN, padding: '7px 16px', borderRadius: '999px',
                fontSize: '12.5px',
                background: tab === i ? '#fff' : 'transparent',
                color: tab === i ? '#4E61F6' : '#64748B',
                boxShadow: tab === i ? '0 1px 4px rgba(78,97,246,0.18)' : 'none',
              }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* diagram */}
      <div style={{ background: '#F6F8FC', border: '1px solid #EEF1F7', borderRadius: '14px', padding: '14px 10px' }}>
        <SystemFlowDiagram tab={tab} />
      </div>

      {/* description */}
      <div style={{ marginTop: '14px', background: '#F8FAFC', border: '1px solid #F1F5F9', borderRadius: '12px', padding: '14px 18px' }}>
        <div style={{ fontFamily: F, fontSize: '13px', color: '#475569', lineHeight: 1.7 }}>{FLOW_STATES[tab].text}</div>
      </div>
    </SectionCard>
  );
}

// ── System Performance ────────────────────────────────────────────────────────

function GenConsChart({ months, gen, cons }) {
  const niceMax = 800; // fixed Y-axis ceiling
  const ticks = [0, 200, 400, 600, 800];

  // Proportionally scale data so the tallest bar always fits within 800
  // and bars always show visible height differences
  const dataMax = Math.max(...gen, ...cons, 1);
  const scale   = dataMax > niceMax * 0.88 ? (niceMax * 0.88) / dataMax : 1;

  const W = 760, H = 240;
  const padL = 52, padR = 16, padT = 14, padB = 44;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const base  = padT + plotH;

  const groupW = plotW / months.length;
  const barW   = 24;
  const barGap = 4;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block' }}>
      {/* ── Horizontal grid lines + Y-axis labels ── */}
      {ticks.map(v => {
        const y = base - (v / niceMax) * plotH;
        return (
          <g key={v}>
            <line x1={padL} y1={y} x2={W - padR} y2={y}
              stroke={v === 0 ? '#CBD5E1' : '#E8ECF4'} strokeWidth={v === 0 ? 1.5 : 1}/>
            <text x={padL - 10} y={y + 4} textAnchor="end"
              fontFamily={F} fontSize="12" fontWeight="500" fill="#94A3B8">{v}</text>
          </g>
        );
      })}

      {/* ── Bars ── */}
      {months.map((m, i) => {
        const cx    = padL + groupW * (i + 0.5);
        const gh    = (gen[i]  * scale / niceMax) * plotH;
        const ch    = (cons[i] * scale / niceMax) * plotH;
        const genX  = cx - barW - barGap / 2;
        const consX = cx + barGap / 2;

        return (
          <g key={m}>
            {/* Generation bar — solid blue */}
            <rect x={genX}  y={base - gh} width={barW} height={gh} rx="4" fill="#4E61F6"/>
            {/* Consumption bar — solid light gray */}
            <rect x={consX} y={base - ch} width={barW} height={ch} rx="4" fill="#CBD5E1"/>
            {/* Month label */}
            <text x={cx} y={base + 22} textAnchor="middle"
              fontFamily={F} fontSize="12" fill="#94A3B8">{m}</text>
          </g>
        );
      })}
    </svg>
  );
}

function PerformanceSection({ performance, system }) {
  const p = performance;
  return (
    <SectionCard
      eyebrow="System Performance"
      eyebrowBg="#FEF3E2"
      eyebrowIcon={
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
          <path d="M3 3v18h18" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round"/>
          <rect x="7" y="11" width="3" height="6" rx="1" fill="#F59E0B"/>
          <rect x="12" y="7" width="3" height="10" rx="1" fill="#F59E0B"/>
          <rect x="17" y="9" width="3" height="8" rx="1" fill="#F59E0B"/>
        </svg>
      }
      title="System Performance"
    >
      {/* ── Top stat row ── */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '22px' }}>
        {[
          { label: 'Energy From Solar',  value: `${p.energyFromSolarPct}%`,         color: '#4E61F6', bg: '#EEF2FF', border: '#C7D2FE' },
          { label: 'Self Consumption',   value: `${p.selfConsumptionPct}%`,          color: '#16A34A', bg: '#F0FDF4', border: '#BBF7D0' },
          { label: 'Export to Grid',     value: `${p.exportPct}%`,                  color: '#F59E0B', bg: '#FEF3E2', border: '#FDBA74' },
          { label: 'Shading Loss',       value: `${p.shadingLossPct || 0}%`,        color: '#7C3AED', bg: '#F5F3FF', border: '#DDD6FE' },
        ].map(({ label, value, color, bg, border }) => (
          <div key={label} style={{ flex: 1, background: bg, border: `1px solid ${border}`, borderRadius: '12px', padding: '16px 14px', textAlign: 'center' }}>
            <div style={{ fontFamily: F, fontSize: '26px', fontWeight: 800, color, lineHeight: 1, letterSpacing: '-0.02em' }}>{value}</div>
            <div style={{ fontFamily: F, fontSize: '11px', color: '#64748B', marginTop: '6px' }}>{label}</div>
          </div>
        ))}
      </div>

      {/* ── Chart area ── */}
      <div style={{ padding: '8px 4px 0' }}>
        {/* Chart title */}
        <div style={{ fontFamily: F, fontSize: '11px', fontWeight: 700, color: '#94A3B8', letterSpacing: '0.09em', textTransform: 'uppercase', marginLeft: '8px', marginBottom: '4px' }}>
          Generation vs Consumption (kWh/month)
        </div>

        <GenConsChart months={p.months} gen={p.gen} cons={p.cons} />

        {/* Legend */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '28px', marginTop: '6px', paddingBottom: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#4E61F6', display: 'inline-block', flexShrink: 0 }}/>
            <span style={{ fontFamily: F, fontSize: '12px', color: '#64748B' }}>Generation (kWh/month)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#CBD5E1', display: 'inline-block', flexShrink: 0 }}/>
            <span style={{ fontFamily: F, fontSize: '12px', color: '#64748B' }}>Consumption (kWh/month)</span>
          </div>
        </div>
      </div>

      {/* ── Assumptions footer ── */}
      <div style={{ marginTop: '16px', fontFamily: F, fontSize: '10.5px', color: '#94A3B8', lineHeight: 1.7 }}>
        System Performance Assumptions: System Total losses 15.3%, Inverter losses 2.5%, Optimiser losses 0%,
        Shading losses {p.shadingLossPct}%, Performance Adjustment 0%. Panel Orientations: {system.panelCount} panels with
        Azimuth {system.azimuth} and Slope {system.tiltDeg}. Output Calculator: System Advisor Model 2020.02.29 r2.
      </div>
    </SectionCard>
  );
}

// ── Electricity Bill Savings ──────────────────────────────────────────────────

function BillCompareChart({ before, after }) {
  const max = Math.max(before, after, 1);
  const W = 280, H = 210, base = 150, barW = 64, plotH = 120;
  const bars = [
    { x: 56,  label: 'Without Solar', val: before, fill: '#CBD5E1', tColor: '#475569' },
    { x: 160, label: 'With Solar',    val: after,  fill: '#4E61F6', tColor: '#4E61F6' },
  ];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block' }}>
      <line x1={20} y1={base} x2={W - 12} y2={base} stroke="#E8ECF4" strokeWidth="1" />
      {bars.map(b => {
        const h = (b.val / max) * plotH;
        return (
          <g key={b.label}>
            <text x={b.x + barW / 2} y={base - h - 8} textAnchor="middle" fontFamily={F} fontSize="14" fontWeight="800" fill={b.tColor}>{fmtMoney(b.val)}</text>
            <rect x={b.x} y={base - h} width={barW} height={h} rx="6" fill={b.fill} />
            <text x={b.x + barW / 2} y={base + 18} textAnchor="middle" fontFamily={F} fontSize="11.5" fill="#64748B">{b.label}</text>
            <text x={b.x + barW / 2} y={base + 32} textAnchor="middle" fontFamily={F} fontSize="10" fill="#94A3B8">per year</text>
          </g>
        );
      })}
    </svg>
  );
}

function CumulativeChart({ cumYears, lifetimeSavings }) {
  const sample = [1, 5, 10, 15, 20, 25].map(y => cumYears.find(c => c.year === y)).filter(Boolean);
  const max = lifetimeSavings || 1;
  const W = 420, H = 210, padL = 8, padB = 40, base = H - padB, plotH = 132, plotW = W - padL - 12;
  const slot = plotW / sample.length;
  const barW = Math.min(34, slot * 0.55);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block' }}>
      <defs>
        <linearGradient id="cumGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6C7DFF" />
          <stop offset="100%" stopColor="#4E61F6" />
        </linearGradient>
      </defs>
      <line x1={padL} y1={base} x2={W - 12} y2={base} stroke="#E8ECF4" strokeWidth="1" />
      {sample.map((c, i) => {
        const h = (c.value / max) * plotH;
        const cx = padL + slot * (i + 0.5);
        const isLast = i === sample.length - 1;
        return (
          <g key={c.year}>
            {isLast && (
              <text x={cx} y={base - h - 8} textAnchor="middle" fontFamily={F} fontSize="13" fontWeight="800" fill="#16A34A">{fmtMoney(c.value)}</text>
            )}
            <rect x={cx - barW / 2} y={base - h} width={barW} height={h} rx="5"
              fill={isLast ? '#16A34A' : 'url(#cumGrad)'} />
            <text x={cx} y={base + 16} textAnchor="middle" fontFamily={F} fontSize="11" fill="#64748B">Yr {c.year}</text>
          </g>
        );
      })}
    </svg>
  );
}

function SavingsStat({ value, label, color = '#1E293B' }) {
  return (
    <div style={{ flex: 1, background: '#F8FAFC', border: '1px solid #F1F5F9', borderRadius: '12px', padding: '16px', textAlign: 'center' }}>
      <div style={{ fontFamily: F, fontSize: '22px', fontWeight: 800, color, lineHeight: 1 }}>{value}</div>
      <div style={{ fontFamily: F, fontSize: '11.5px', color: '#64748B', marginTop: '6px' }}>{label}</div>
    </div>
  );
}

function SavingsSection({ savings }) {
  const s = savings;
  return (
    <SectionCard
      eyebrow="Financial Outlook"
      eyebrowBg="#E7F9EE"
      eyebrowIcon={
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
          <rect x="2" y="6" width="20" height="13" rx="2.5" stroke="#16A34A" strokeWidth="1.7"/>
          <path d="M2 10h20" stroke="#16A34A" strokeWidth="1.7"/>
          <circle cx="17.5" cy="14.5" r="1.6" fill="#16A34A"/>
        </svg>
      }
      title="Electricity Bill Savings"
    >
      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        {/* annual comparison */}
        <div style={{ flex: 1, minWidth: '260px', background: '#fff', border: '1px solid #E8ECF4', borderRadius: '14px', padding: '18px' }}>
          <div style={{ fontFamily: F, fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '12px' }}>Annual Bill Comparison</div>
          <BillCompareChart before={s.beforeBill} after={s.afterBill} />
          <div style={{ display: 'flex', gap: '12px', marginTop: '14px' }}>
            <SavingsStat value={fmtMoney(s.annualSavings)} label="Saved per year" color="#16A34A" />
            <SavingsStat value={`${s.billReductionPct}%`} label="Bill reduction" color="#4E61F6" />
          </div>
        </div>

        {/* cumulative savings */}
        <div style={{ flex: 1, minWidth: '300px', background: '#fff', border: '1px solid #E8ECF4', borderRadius: '14px', padding: '18px' }}>
          <div style={{ fontFamily: F, fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '12px' }}>Cumulative Savings Over 25 Years</div>
          <CumulativeChart cumYears={s.cumYears} lifetimeSavings={s.lifetimeSavings} />
          <div style={{ display: 'flex', gap: '12px', marginTop: '14px' }}>
            <SavingsStat value={fmtMoney(s.lifetimeSavings)} label="25-year total savings" color="#16A34A" />
            <SavingsStat value={`$${(s.energyTariff).toFixed(2)}/kWh`} label="Electricity rate" color="#1E293B" />
          </div>
        </div>
      </div>

      <div style={{ marginTop: '16px', fontFamily: F, fontSize: '10.5px', color: '#94A3B8', lineHeight: 1.7 }}>
        Savings estimate assumes an electricity rate of ${s.energyTariff.toFixed(2)}/kWh rising {Math.round(s.billEscalation * 100)}% per year,
        a feed-in tariff of ${s.feedInTariff.toFixed(2)}/kWh, and stable consumption. Figures are indicative only and not a guarantee of future savings.
      </div>
    </SectionCard>
  );
}

// ─── Investment / Quotation ────────────────────────────────────────────────────

function InvestmentSection({ investment, system }) {
  const iv = investment;
  const items = [
    `${system.panelCount} × ${system.panelName}`,
    `1 × Sungrow 5kW Inverter`,
    `2 × Essential-Circuit Backup`,
  ];

  return (
    <SectionCard
      eyebrow="Investment"
      eyebrowBg="#EEF2FF"
      eyebrowIcon={
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
          <path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" stroke="#4E61F6" strokeWidth="1.8" strokeLinecap="round"/>
        </svg>
      }
      title="Quotation: Upfront Payment (EFT)"
    >
      {/* ── Items list ── */}
      <div style={{ background: '#F5F6FA', borderRadius: '12px', padding: '20px 22px', marginBottom: '8px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {items.map((item, i) => (
          <div key={i} style={{ fontFamily: F, fontSize: '13.5px', color: '#475569', lineHeight: 1.5 }}>{item}</div>
        ))}
      </div>

      {/* ── Row 1: Total System Price ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '22px 0', borderBottom: '1px solid #F1F5F9' }}>
        <div>
          <div style={{ fontFamily: F, fontSize: '15px', fontWeight: 600, color: '#1E293B', marginBottom: '8px' }}>Total System Price</div>
          {/* Bordered chip — matching the screenshot exactly */}
          <div style={{
            display: 'inline-flex', alignItems: 'center',
            padding: '4px 10px', borderRadius: '6px',
            border: '1px solid #C7D2FE', background: '#fff',
            fontFamily: F, fontSize: '11.5px', fontWeight: 500, color: '#4E61F6',
          }}>
            Before government rebates &amp; incentives
          </div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0, paddingLeft: '24px' }}>
          <div style={{ fontFamily: F, fontSize: '16px', fontWeight: 700, color: '#1E293B' }}>${fmtNum(iv.grossSystemPrice)}.00</div>
          <div style={{ fontFamily: F, fontSize: '11px', color: '#94A3B8', marginTop: '4px' }}>Including ${fmtNum(iv.gstOnGross)} GST</div>
        </div>
      </div>

      {/* ── Row 2: STC Point of Sale Discount ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '22px 0', borderBottom: '1px solid #F1F5F9' }}>
        <div>
          {/* Title + GOVERNMENT REBATE badge inline */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '7px', flexWrap: 'wrap' }}>
            <span style={{ fontFamily: F, fontSize: '15px', fontWeight: 600, color: '#1E293B' }}>STC Point of Sale Discount</span>
            <span style={{
              display: 'inline-flex', alignItems: 'center',
              padding: '3px 10px', borderRadius: '20px',
              background: '#DCFCE7', border: '1px solid #86EFAC',
              fontFamily: F, fontSize: '10px', fontWeight: 700, color: '#16A34A', letterSpacing: '0.06em',
            }}>
              GOVERNMENT REBATE
            </span>
          </div>
          <div style={{ fontFamily: F, fontSize: '12px', color: '#94A3B8' }}>
            STC Qty: {iv.stcQty} STCs @ ${iv.stcPriceEach}/STC · GST free
          </div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0, paddingLeft: '24px' }}>
          <div style={{ fontFamily: F, fontSize: '16px', fontWeight: 700, color: '#16A34A' }}>−${fmtNum(iv.stcDiscount)}.00</div>
          <div style={{ fontFamily: F, fontSize: '11px', color: '#16A34A', marginTop: '4px' }}>Deducted at point of sale</div>
        </div>
      </div>

      {/* ── Row 3: Purchase Price — large blue amount, no bottom border ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px 0', marginBottom: '16px' }}>
        <div>
          <div style={{ fontFamily: F, fontSize: '15px', fontWeight: 600, color: '#1E293B', marginBottom: '6px' }}>Purchase Price</div>
          <div style={{ fontFamily: F, fontSize: '12px', color: '#94A3B8' }}>
            Including ${fmtNum(iv.gstOnPurchase)} GST · secure with 10% deposit
          </div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0, paddingLeft: '24px' }}>
          <div style={{ fontFamily: F, fontSize: '38px', fontWeight: 900, color: '#4E61F6', lineHeight: 1, letterSpacing: '-0.03em' }}>
            ${fmtNum(iv.purchasePrice)}.00
          </div>
          <div style={{ fontFamily: F, fontSize: '11.5px', color: '#94A3B8', marginTop: '6px' }}>
            10% deposit = ${fmtNum(iv.deposit)}
          </div>
        </div>
      </div>

      {/* ── Three stat cards ── */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '14px' }}>
        {/* Annual Savings — green */}
        <div style={{ flex: 1, background: '#F0FDF4', border: '1px solid #D1FAE5', borderRadius: '12px', padding: '22px 18px' }}>
          <div style={{ fontFamily: F, fontSize: '12px', color: '#64748B', marginBottom: '12px' }}>Annual Savings</div>
          <div style={{ fontFamily: F, fontSize: '30px', fontWeight: 800, color: '#16A34A', lineHeight: 1, letterSpacing: '-0.02em' }}>
            ${fmtNum(iv.annualSavings)}
          </div>
          <div style={{ fontFamily: F, fontSize: '11px', color: '#94A3B8', marginTop: '10px' }}>Est. bill reduction/yr</div>
        </div>
        {/* Payback Period — indigo */}
        <div style={{ flex: 1, background: '#EEF2FF', border: '1px solid #C7D2FE', borderRadius: '12px', padding: '22px 18px' }}>
          <div style={{ fontFamily: F, fontSize: '12px', color: '#64748B', marginBottom: '12px' }}>Payback Period</div>
          <div style={{ fontFamily: F, fontSize: '30px', fontWeight: 800, color: '#4E61F6', lineHeight: 1, letterSpacing: '-0.02em' }}>
            {iv.investPayback}<span style={{ fontSize: '17px', fontWeight: 600, marginLeft: '2px' }}>yrs</span>
          </div>
          <div style={{ fontFamily: F, fontSize: '11px', color: '#94A3B8', marginTop: '10px' }}>Break-even ~Year {iv.breakEvenYear}</div>
        </div>
        {/* 25-Year Return — purple */}
        <div style={{ flex: 1, background: '#F5F3FF', border: '1px solid #DDD6FE', borderRadius: '12px', padding: '22px 18px' }}>
          <div style={{ fontFamily: F, fontSize: '12px', color: '#64748B', marginBottom: '12px' }}>25-Year Return</div>
          <div style={{ fontFamily: F, fontSize: '30px', fontWeight: 800, color: '#7C3AED', lineHeight: 1, letterSpacing: '-0.02em' }}>
            ${fmtNum(iv.lifetimeSavings)}
          </div>
          <div style={{ fontFamily: F, fontSize: '11px', color: '#94A3B8', marginTop: '10px' }}>Lifetime bill savings</div>
        </div>
      </div>

      {/* ── Daily value — ONE combined card with a center divider ── */}
      <div style={{ display: 'flex', border: '1px solid #E8ECF4', borderRadius: '14px', overflow: 'hidden', marginBottom: '4px' }}>
        {/* Left half: Daily Solar Value */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '16px', padding: '24px 22px' }}>
          <div style={{ width: 46, height: 46, borderRadius: '50%', background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="4" stroke="#4E61F6" strokeWidth="1.7"/>
              <path d="M12 2v2M12 20v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M2 12h2M20 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" stroke="#4E61F6" strokeWidth="1.6" strokeLinecap="round"/>
            </svg>
          </div>
          <div>
            <div style={{ fontFamily: F, fontSize: '12.5px', color: '#64748B', marginBottom: '6px' }}>Daily Solar Value</div>
            <div style={{ fontFamily: F, fontSize: '34px', fontWeight: 900, color: '#4E61F6', lineHeight: 1, letterSpacing: '-0.03em' }}>
              ${iv.dailySolarValue.toFixed(2)}
            </div>
            <div style={{ fontFamily: F, fontSize: '11.5px', color: '#94A3B8', marginTop: '6px' }}>generated &amp; saved every day</div>
          </div>
        </div>

        {/* Vertical divider */}
        <div style={{ width: '1px', background: '#E8ECF4', flexShrink: 0 }}/>

        {/* Right half: Daily System Cost */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '16px', padding: '24px 22px' }}>
          <div style={{ width: 46, height: 46, borderRadius: '50%', background: '#FEF3E2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round"/>
            </svg>
          </div>
          <div>
            <div style={{ fontFamily: F, fontSize: '12.5px', color: '#64748B', marginBottom: '6px' }}>Daily System Cost</div>
            <div style={{ fontFamily: F, fontSize: '34px', fontWeight: 900, color: '#F59E0B', lineHeight: 1, letterSpacing: '-0.03em' }}>
              ${iv.dailySystemCost.toFixed(2)}
            </div>
            <div style={{ fontFamily: F, fontSize: '11.5px', color: '#94A3B8', marginTop: '6px' }}>amortised over 25 years</div>
          </div>
        </div>
      </div>

      {/* ── Disclaimer ── */}
      <div style={{ marginTop: '16px', fontFamily: F, fontSize: '10.5px', color: '#94A3B8', lineHeight: 1.75 }}>
        Prices include GST. STC discount applied at point of sale and is subject to change based on market conditions at time of installation. Federal Battery Rebate eligibility subject to state government program availability. All figures are estimates only.
      </div>
    </SectionCard>
  );
}

// ─── Environmental Benefits ────────────────────────────────────────────────────

function EnvStatCard({ value, suffix, label, bg, color }) {
  return (
    <div style={{ flex: 1, background: bg, borderRadius: '16px', padding: '28px 20px', textAlign: 'center' }}>
      <div style={{ fontFamily: F, fontSize: '38px', fontWeight: 800, color, lineHeight: 1, letterSpacing: '-0.02em' }}>
        {value}<span style={{ fontSize: '18px', fontWeight: 700 }}>{suffix}</span>
      </div>
      <div style={{ fontFamily: F, fontSize: '12px', color: '#64748B', marginTop: '10px', lineHeight: 1.5 }}>{label}</div>
    </div>
  );
}

function EnvironmentalSection({ env }) {
  const e = env;
  return (
    <SectionCard
      eyebrow="Environmental Benefits"
      eyebrowBg="#E7F9EE"
      eyebrowIcon={
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
          <path d="M12 22V12M12 12C12 7 7 3 2 3c0 5 4 9 10 9zM12 12c0-5 5-9 10-9-0 5-4 9-10 9z" stroke="#16A34A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      }
      title="Environmental Benefits"
    >
      {/* Subtitle */}
      <div style={{ fontFamily: F, fontSize: '13px', color: '#64748B', textAlign: 'center', marginBottom: '18px' }}>
        Solar Has No Emissions. It Just Silently Generates Pure, Clean Energy.
      </div>

      {/* Nature image */}
      <div style={{
        borderRadius: '14px', overflow: 'hidden', marginBottom: '22px',
        height: '200px',
        background: 'url(/treeee.png) center/cover no-repeat, linear-gradient(135deg,#166534 0%,#14532d 40%,#15803d 70%,#16a34a 100%)',
      }}/>

      {/* Each Year label */}
      <div style={{ fontFamily: F, fontSize: '12px', fontWeight: 700, color: '#94A3B8', letterSpacing: '0.08em', textAlign: 'center', marginBottom: '12px', textTransform: 'uppercase' }}>
        Each Year
      </div>

      {/* Each Year cards */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '22px' }}>
        <EnvStatCard
          value={e.energyFromSolarPct}
          suffix="%"
          label={<>Of CO₂, SO₂ &amp; NO₂<br/>per year</>}
          bg="#EEF2FF"
          color="#4E61F6"
        />
        <EnvStatCard
          value={e.co2TonsPerYear}
          suffix="tons"
          label={<>of CO₂ reduced<br/>per year</>}
          bg="#ECFDF5"
          color="#16A34A"
        />
      </div>

      {/* Lifetime label */}
      <div style={{ fontFamily: F, fontSize: '12px', fontWeight: 700, color: '#94A3B8', letterSpacing: '0.08em', textAlign: 'center', marginBottom: '12px', textTransform: 'uppercase' }}>
        Over System Lifetime (25 Years)
      </div>

      {/* Lifetime cards */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
        <EnvStatCard
          value={`${e.carKmAvoided}k`}
          suffix=" km"
          label="Car distance avoided (lifetime)"
          bg="#EEF2FF"
          color="#4E61F6"
        />
        <EnvStatCard
          value={e.treesPlanted.toLocaleString()}
          suffix=""
          label="Trees planted"
          bg="#ECFDF5"
          color="#16A34A"
        />
        <EnvStatCard
          value={e.flightsAvoided}
          suffix=""
          label="Long haul flights avoided"
          bg="#F5F3FF"
          color="#7C3AED"
        />
      </div>

      {/* Footer banner */}
      <div style={{
        display: 'flex', alignItems: 'flex-start', gap: '12px',
        background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '12px', padding: '14px 18px',
      }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, marginTop: '1px' }}>
          <path d="M12 22V12M12 12C12 7 7 3 2 3c0 5 4 9 10 9zM12 12c0-5 5-9 10-9-0 5-4 9-10 9z" stroke="#16A34A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <div style={{ fontFamily: F, fontSize: '13px', color: '#166534', lineHeight: 1.7 }}>
          Over 25 years your system will offset{' '}
          <strong style={{ color: '#4E61F6' }}>{e.lifetimeCO2Tonnes} tonnes of CO₂</strong>
          {' '}— equivalent to planting{' '}
          <strong style={{ color: '#16A34A' }}>{e.treesPlanted.toLocaleString()} trees</strong>
          {' '}and keeping{' '}
          <strong style={{ color: '#4E61F6' }}>{e.carsOffRoad} cars off the road</strong>.
        </div>
      </div>
    </SectionCard>
  );
}

// ─── Page header (title/status + action buttons, replaces the old modal toolbar) ─

function HeaderBtn({ onClick, active, primary, disabled, children }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      ...BTN,
      background: primary ? '#4E61F6' : active ? '#DCFCE7' : '#fff',
      color:      primary ? '#fff'    : active ? '#16A34A' : '#475569',
      border:     primary ? 'none' : active ? '1.5px solid #86EFAC' : '1px solid #E2E8F0',
      opacity: disabled ? 0.7 : 1,
    }}>
      {children}
    </button>
  );
}

function PageHeader({ customerName, sent, onCustomerView, onCopyLink, linkCopied, onDownloadPDF, exporting, onEdit, onSendToClient }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '12px 24px', background: '#fff', borderBottom: '1px solid #E2E8F0',
      flexShrink: 0, gap: '16px', flexWrap: 'wrap',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{ width: 32, height: 32, borderRadius: '8px', background: 'linear-gradient(135deg,#4E61F6,#6C7DFF)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L2 7l10 5 10-5-10-5z" stroke="white" strokeWidth="1.5" strokeLinejoin="round"/>
            <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="white" strokeWidth="1.5" strokeLinejoin="round"/>
          </svg>
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontFamily: F, fontSize: '15px', fontWeight: 700, color: '#1E293B' }}>Solar Proposal</span>
            <span style={{
              fontFamily: F, fontSize: '10px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase',
              borderRadius: '999px', padding: '2px 9px',
              color:       sent ? '#2563EB' : '#D97706',
              background: sent ? '#EFF6FF' : '#FEF3C7',
              border:      sent ? '1px solid #BFDBFE' : '1px solid #FDE68A',
            }}>{sent ? 'Sent' : 'Draft'}</span>
          </div>
          <div style={{ fontFamily: F, fontSize: '12px', color: '#94A3B8', marginTop: '1px' }}>{customerName}</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <HeaderBtn onClick={onCustomerView}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="1.8"/><circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8"/></svg>
          Customer View
        </HeaderBtn>
        <HeaderBtn onClick={onCopyLink} active={linkCopied}>
          {linkCopied
            ? <svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M2.5 8.5L6 12L13.5 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
            : <svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M9.33 2H13.33V6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/><path d="M8 8L13.33 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/><path d="M6.67 3.33H4C3.26 3.33 2.67 3.93 2.67 4.67v8C2.67 13.4 3.26 14 4 14h8c.73 0 1.33-.6 1.33-1.33V10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>}
          {linkCopied ? 'Link Copied!' : 'Copy Link'}
        </HeaderBtn>
        <HeaderBtn onClick={onDownloadPDF} disabled={exporting}>
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M4 5.33V2h8v3.33M4 11.33H2.67C1.93 11.33 1.33 10.73 1.33 10V7.33c0-.73.6-1.33 1.34-1.33H13.33c.74 0 1.34.6 1.34 1.33V10c0 .73-.6 1.33-1.34 1.33H12M4 9.33h8V14H4z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
          {exporting ? 'Generating…' : 'PDF'}
        </HeaderBtn>
        <HeaderBtn onClick={onEdit}>
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M11.333 2L14 4.667L5.333 13.333H2.667V10.667L11.333 2Z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
          Edit
        </HeaderBtn>
        <HeaderBtn onClick={onSendToClient} primary>
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M14.667 1.333L7.333 8.667M14.667 1.333L10 14.667L7.333 8.667M14.667 1.333L1.333 6L7.333 8.667" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
          {sent ? 'Sent!' : 'Send to Client'}
        </HeaderBtn>
      </div>
    </div>
  );
}

// ─── Right sidebar (status / systems / quick actions / client / numbers / activity) ─

function SideSection({ title, children }) {
  return (
    <div style={{ padding: '18px 20px', borderBottom: '1px solid #F1F5F9' }}>
      <div style={{ fontFamily: F, fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '12px' }}>{title}</div>
      {children}
    </div>
  );
}

function KeyRow({ label, value, color = '#1E293B' }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontFamily: F, fontSize: '12.5px', color: '#64748B' }}>{label}</span>
      <span style={{ fontFamily: F, fontSize: '13px', fontWeight: 700, color }}>{value}</span>
    </div>
  );
}

function ClientRow({ icon, text }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <span style={{ flexShrink: 0, display: 'flex' }}>{icon}</span>
      <span style={{ fontFamily: F, fontSize: '12px', color: '#64748B', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{text}</span>
    </div>
  );
}

const MAIL_ICON  = (<svg width="13" height="13" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="3" width="13" height="10" rx="1.5" stroke="#94A3B8" strokeWidth="1.3"/><path d="M2 4l6 5 6-5" stroke="#94A3B8" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>);
const PHONE_ICON = (<svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M3.5 1.5h2l1 3-1.5 1c.6 1.4 1.6 2.4 3 3l1-1.5 3 1v2c0 .8-.7 1.5-1.5 1.5C6.4 12 4 9.6 4 6c0-.8.5-1.5 1.3-1.5L3.5 1.5Z" stroke="#94A3B8" strokeWidth="1.2" strokeLinejoin="round"/></svg>);
const TAG_ICON   = (<svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M1.5 7.6V3a1.5 1.5 0 0 1 1.5-1.5h4.6c.4 0 .8.16 1.06.44l6 6a1.5 1.5 0 0 1 0 2.12l-4.6 4.6a1.5 1.5 0 0 1-2.12 0l-6-6A1.5 1.5 0 0 1 1.5 7.6Z" stroke="#94A3B8" strokeWidth="1.2" strokeLinejoin="round"/><circle cx="5" cy="5" r="1" fill="#94A3B8"/></svg>);

function ProposalSidebar({ data, formData, sent, createdAtLabel, onSendToClient, onDownloadPDF, exporting, onCopyLink, linkCopied, onEdit, designName }) {
  const { customer, system, financial, savings, investment } = data;
  return (
    <aside style={{ width: '300px', flexShrink: 0, borderLeft: '1px solid #E2E8F0', background: '#fff', overflowY: 'auto' }}>

      <SideSection title="Proposal Status">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: sent ? '#2563EB' : '#F59E0B', display: 'inline-block', flexShrink: 0 }}/>
          <span style={{ fontFamily: F, fontSize: '13px', fontWeight: 700, color: '#1E293B' }}>{sent ? 'Sent to client' : 'Draft'}</span>
        </div>
        <div style={{ height: 5, borderRadius: '999px', background: '#F1F5F9', overflow: 'hidden', marginBottom: '8px' }}>
          <div style={{ width: sent ? '100%' : '45%', height: '100%', background: sent ? '#2563EB' : '#F59E0B' }}/>
        </div>
        <div style={{ fontFamily: F, fontSize: '11px', color: '#94A3B8' }}>{sent ? 'Awaiting client response' : '14 days left to respond'}</div>
      </SideSection>

      <SideSection title="Systems">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 12px', borderRadius: '10px', background: '#4E61F6' }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#fff', display: 'inline-block', flexShrink: 0 }}/>
          <span style={{ fontFamily: F, fontSize: '12.5px', fontWeight: 600, color: '#fff' }}>
            {designName || 'System 1'} · {system.panelBrand} · {fmtKw(system.systemKw)}kW · ${fmtNum(financial.systemCost)}
          </span>
        </div>
      </SideSection>

      <SideSection title="Quick Actions">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button onClick={onSendToClient} style={{ ...BTN, width: '100%', justifyContent: 'flex-start', background: '#4E61F6', color: '#fff', border: 'none' }}>
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M14.667 1.333L7.333 8.667M14.667 1.333L10 14.667L7.333 8.667M14.667 1.333L1.333 6L7.333 8.667" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
            {sent ? 'Sent!' : 'Send to Client'}
          </button>
          <button onClick={onDownloadPDF} disabled={exporting} style={{ ...BTN, width: '100%', justifyContent: 'flex-start', background: '#F8FAFC', color: '#334155', border: '1px solid #E2E8F0', opacity: exporting ? 0.7 : 1 }}>
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M4 5.33V2h8v3.33M4 11.33H2.67C1.93 11.33 1.33 10.73 1.33 10V7.33c0-.73.6-1.33 1.34-1.33H13.33c.74 0 1.34.6 1.34 1.33V10c0 .73-.6 1.33-1.34 1.33H12M4 9.33h8V14H4z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
            {exporting ? 'Generating…' : 'Download PDF'}
          </button>
          <button onClick={onCopyLink} style={{ ...BTN, width: '100%', justifyContent: 'flex-start', background: linkCopied ? '#DCFCE7' : '#F8FAFC', color: linkCopied ? '#16A34A' : '#334155', border: linkCopied ? '1.5px solid #86EFAC' : '1px solid #E2E8F0' }}>
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M9.33 2H13.33V6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/><path d="M8 8L13.33 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/><path d="M6.67 3.33H4C3.26 3.33 2.67 3.93 2.67 4.67v8C2.67 13.4 3.26 14 4 14h8c.73 0 1.33-.6 1.33-1.33V10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
            {linkCopied ? 'Link Copied!' : 'Copy Share Link'}
          </button>
          <button onClick={onEdit} style={{ ...BTN, width: '100%', justifyContent: 'flex-start', background: '#F8FAFC', color: '#334155', border: '1px solid #E2E8F0' }}>
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M11.333 2L14 4.667L5.333 13.333H2.667V10.667L11.333 2Z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
            Edit Proposal
          </button>
        </div>
      </SideSection>

      <SideSection title="Client">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
          <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <span style={{ fontFamily: F, fontSize: '13px', fontWeight: 700, color: '#4E61F6' }}>{customer.name.charAt(0).toUpperCase()}</span>
          </div>
          <span style={{ fontFamily: F, fontSize: '13.5px', fontWeight: 700, color: '#1E293B' }}>{customer.name}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <ClientRow icon={MAIL_ICON}  text={formData.email || '—'} />
          <ClientRow icon={PHONE_ICON} text={formData.phone || '—'} />
          <ClientRow icon={TAG_ICON}   text={formData.leadSource || '—'} />
        </div>
      </SideSection>

      <SideSection title="Key Numbers">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <KeyRow label="System Size"    value={`${fmtKw(system.systemKw)} kW`} />
          <KeyRow label="Investment"     value={`$${fmtNum(financial.netInvestment)}`} />
          <KeyRow label="Annual Saving"  value={`$${fmtNum(savings.annualSavings)}`} color="#16A34A" />
          <KeyRow label="Payback"        value={`${financial.paybackYrs} yrs`} />
          <KeyRow label="STC Rebate"     value={`-$${fmtNum(investment.stcDiscount)}`} color="#16A34A" />
        </div>
      </SideSection>

      <SideSection title="Activity">
        <div style={{ display: 'flex', gap: '10px' }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#4E61F6', marginTop: '5px', flexShrink: 0 }}/>
          <div>
            <div style={{ fontFamily: F, fontSize: '12.5px', fontWeight: 600, color: '#1E293B' }}>Proposal created</div>
            <div style={{ fontFamily: F, fontSize: '11px', color: '#94A3B8', marginTop: '2px' }}>Today at {createdAtLabel}</div>
          </div>
        </div>
        {sent && (
          <div style={{ display: 'flex', gap: '10px', marginTop: '14px' }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#2563EB', marginTop: '5px', flexShrink: 0 }}/>
            <div>
              <div style={{ fontFamily: F, fontSize: '12.5px', fontWeight: 600, color: '#1E293B' }}>Sent to client</div>
              <div style={{ fontFamily: F, fontSize: '11px', color: '#94A3B8', marginTop: '2px' }}>Today at {createdAtLabel}</div>
            </div>
          </div>
        )}
      </SideSection>
    </aside>
  );
}

// ─── Design tabs (one per client design — see App.jsx's `designs` state) ───────
// Only rendered when there's more than one design to choose between, so the
// common single-design case looks exactly as it always has.

function DesignTabs({ designs, activeId, onSelect }) {
  if (!designs || designs.length < 2) return null;
  return (
    <div style={{
      display: 'flex', gap: '8px', padding: '10px 24px', background: '#fff',
      borderBottom: '1px solid #F1F5F9', flexShrink: 0, overflowX: 'auto',
    }}>
      {designs.map(d => {
        const active = d.id === activeId;
        return (
          <button key={d.id} onClick={() => onSelect(d.id)} style={{
            ...BTN, borderRadius: '999px', flexShrink: 0,
            background: active ? '#4E61F6' : '#F8FAFC',
            color:      active ? '#fff'    : '#475569',
            border:     active ? 'none'    : '1px solid #E2E8F0',
          }}>
            {d.name}
          </button>
        );
      })}
    </div>
  );
}

// ─── Main export ───────────────────────────────────────────────────────────────

export default function ProposalDocument({ isOpen, onClose, mapHires, mapThumb, designs = [], ...sharedProps }) {
  const [exporting, setExporting] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [sent, setSent] = useState(false);
  const [activeDesignId, setActiveDesignId] = useState(designs[0]?.id ?? null);
  const docRef = useRef(null);
  const createdAtLabel = useRef(new Date().toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' })).current;

  // Reset to the first design tab each time the document is (re)opened, so a
  // previous session's tab selection doesn't linger into a freshly generated
  // proposal for a different address/customer.
  useEffect(() => {
    if (isOpen) setActiveDesignId(designs[0]?.id ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const activeDesign = designs.find(d => d.id === activeDesignId) || designs[0] || null;

  const proposalProps = {
    ...sharedProps,
    panels:           activeDesign?.panels ?? [],
    panelCount:       (activeDesign?.panels ?? []).length,
    solarMounting:    activeDesign?.solarMounting,
    solarSlope:       activeDesign?.solarSlope,
    solarOrientation: activeDesign?.solarOrientation,
    selectedProduct:  activeDesign?.selectedProduct,
  };

  const data = isOpen && activeDesign ? buildData(proposalProps) : null;
  const formData = proposalProps.formData || {};

  const handleDownloadPDF = useCallback(async () => {
    if (!docRef.current || exporting) return;
    setExporting(true);
    try {
      const el = docRef.current;
      const canvas = await html2canvas(el, {
        scale: 2, useCORS: true, allowTaint: true,
        logging: false, backgroundColor: '#F5F6FA',
        windowWidth: el.scrollWidth, windowHeight: el.scrollHeight,
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ unit: 'px', format: 'a4', orientation: 'portrait' });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const ratio = pageW / canvas.width;
      const imgH  = canvas.height * ratio;
      let yPos = 0;
      while (yPos < imgH) {
        if (yPos > 0) pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, -yPos, pageW, imgH);
        yPos += pageH;
      }
      const safeName = (data?.customer?.name || 'proposal').replace(/[^a-z0-9]/gi, '_');
      const safeDesign = designs.length > 1 ? `_${(activeDesign?.name || 'design').replace(/[^a-z0-9]/gi, '_')}` : '';
      pdf.save(`Solar_Proposal_${safeName}${safeDesign}.pdf`);
    } finally {
      setExporting(false);
    }
  }, [data, exporting, designs, activeDesign]);

  const buildShareUrl = useCallback(() => {
    if (!data) return null;
    const payload = {
      n:  data.customer.name,
      a:  data.address,
      d:  data.date,
      pc: data.system.panelCount,
      pn: data.system.panelName,
      pw: data.system.panelWatts,
      sk: +fmtKw(data.system.systemKw),
      ak: data.system.annualKwh,
      sc: data.financial.systemCost,
      as: data.financial.annualSavings,
      py: data.financial.paybackYrs,
      co: data.financial.co2Kg,
      ...(mapThumb ? { i: mapThumb } : {}),
    };
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
    return `${window.location.origin}${window.location.pathname}#proposal=${encoded}`;
  }, [data, mapThumb]);

  const handleCopyLink = useCallback(() => {
    const url = buildShareUrl();
    if (!url) return;
    navigator.clipboard.writeText(url)
      .then(() => { setLinkCopied(true); setTimeout(() => setLinkCopied(false), 2500); })
      .catch(() => window.prompt('Copy this proposal link:', url));
  }, [buildShareUrl]);

  const handleSendToClient = useCallback(() => {
    const url = buildShareUrl();
    if (!url) return;
    navigator.clipboard.writeText(url)
      .then(() => { setSent(true); })
      .catch(() => window.prompt('Copy this proposal link to send to your client:', url));
  }, [buildShareUrl]);

  const handleCustomerView = useCallback(() => {
    const url = buildShareUrl();
    if (url) window.open(url, '_blank', 'noopener');
  }, [buildShareUrl]);

  if (!isOpen || !data) return null;
  const { customer, date, system, financial, performance, savings, investment, env } = data;

  const capacityStr = `${fmtKw(system.systemKw)} kW DC`;
  const outputStr   = `${fmtNum(system.annualKwh)} kWh/yr`;

  const solarDesc = `${system.panelCount} × ${system.panelWatts}W ${system.panelBrand} solar panels\n${fmtKw(system.systemKw)}kW of Solar Power\n${system.panelTech} · ${system.mounting} mounting at ${system.tiltDeg}° tilt\n${fmtNum(system.annualKwh)} kWh per year${system.shading != null ? `\nShading loss: ${system.shading}%` : ''}\n25 Years Product Warranty & 30 Years Linear Performance Warranty`;

  const inverterDesc = `${system.systemKw.toFixed(1)}kW of Solar Power\n${system.panelCount} × ${system.panelWatts}W panels\n${Math.round(system.annualKwh / 365)} kWh per day · ${fmtNum(system.annualKwh)} kWh per year\n20 Years Product Warranty & 30 Years Linear Performance Warranty`;

  const solarSpecs = [
    ['Capacity', capacityStr],
    ['Output', outputStr],
    ['Wattage', `${system.panelWatts}W/panel`],
    ['Product Wty', `${system.panelWarrantyProduct} Years`],
    ['Performance', `${system.panelWarrantyPerf} Years`],
  ];
  const inverterSpecs = [
    ['Capacity', capacityStr],
    ['Output', outputStr],
    ['Wattage', '5kW'],
    ['Product Wty', '10 Years'],
    ['Performance', '25 Years'],
  ];
  const batterySpecs = [
    ['Capacity', capacityStr],
    ['Output', outputStr],
    ['Wattage', '5kW'],
    ['Product Wty', '10 Years'],
    ['Performance', '25 Years'],
  ];

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 8500, background: '#F8FAFC', display: 'flex', flexDirection: 'column' }}>

      <PageHeader
        customerName={customer.name}
        sent={sent}
        onCustomerView={handleCustomerView}
        onCopyLink={handleCopyLink}
        linkCopied={linkCopied}
        onDownloadPDF={handleDownloadPDF}
        exporting={exporting}
        onEdit={onClose}
        onSendToClient={handleSendToClient}
      />

      <DesignTabs designs={designs} activeId={activeDesignId} onSelect={setActiveDesignId} />

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

        {/* ── Scrollable document (main column) ── */}
        <div style={{ flex: 1, overflowY: 'auto', background: '#F5F6FA' }}>
          <div ref={docRef} style={{ background: '#F5F6FA', padding: '20px', maxWidth: '900px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* ── Card 1: System Overview ── */}
            <div style={{ background: '#fff', borderRadius: '12px', overflow: 'hidden', border: '1px solid #E8ECF4', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>

              <HeroCover
                systemKw={system.systemKw}
                customerName={customer.name}
                date={date}
                mapHires={mapHires}
              />

              <KpiBar
                annualKwh={system.annualKwh}
                netInvestment={financial.netInvestment}
                paybackYrs={financial.paybackYrs}
                systemCost={financial.systemCost}
              />

              <div style={{
                display: 'flex', alignItems: 'center', gap: '12px',
                height: '69px', boxSizing: 'border-box',
                padding: '20px 28px', background: '#fff',
                borderBottom: '1px solid #F1F5F9',
              }}>
                <div style={{ width: 26, height: 26, borderRadius: '50%', background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                    <path d="M13 2L4.093 12.688H11L10 22l8.5-10.688H12.5L13 2Z" stroke="#4E61F6" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <span style={{ fontFamily: F, fontSize: '14px', fontWeight: 700, color: '#334155' }}>System Overview</span>
              </div>

              <div style={{ padding: '20px 20px 8px', background: '#fff' }}>
                <div style={{ fontFamily: F, fontSize: '22px', fontWeight: 800, color: '#1E293B' }}>
                  Your {fmtKw(system.systemKw)}kW Solar System
                </div>
              </div>

              <div style={{ padding: '12px 20px 20px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <EquipmentCard
                  typeLabel="Solar Panels" typeColor="#4E61F6" typeBg="#EEF2FF"
                  typeIcon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M13 2L4.093 12.688H11L10 22l8.5-10.688H12.5L13 2Z" stroke="#4E61F6" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                  productName={system.panelName} quantity={system.panelCount}
                  specs={solarSpecs} description={solarDesc} brandName={system.panelBrand}
                />
                <EquipmentCard
                  typeLabel="Inverter" typeColor="#22C55E" typeBg="#F0FDF4"
                  typeIcon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="3" stroke="#22C55E" strokeWidth="1.6"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" stroke="#22C55E" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                  productName="Sungrow 5kW" quantity={1}
                  specs={inverterSpecs} description={inverterDesc} brandName="Sungrow"
                />
                <EquipmentCard
                  typeLabel="Battery" typeColor="#22C55E" typeBg="#F0FDF4"
                  typeIcon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="3" stroke="#22C55E" strokeWidth="1.6"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" stroke="#22C55E" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                  productName="Sungrow 5kW" quantity={1}
                  specs={batterySpecs} description={inverterDesc} brandName="Sungrow"
                />
              </div>

              <EnergyStats
                dailyKwh={system.dailyKwh}
                monthlyKwh={system.monthlyKwh}
                annualKwh={system.annualKwh}
              />
            </div>

            {/* ── Card 2: How Your System Works ── */}
            <SystemWorksSection />

            {/* ── Card 3: System Performance ── */}
            <PerformanceSection performance={performance} system={system} />

            {/* ── Card 4: Electricity Bill Savings ── */}
            <SavingsSection savings={savings} />

            {/* ── Card 5: Environmental Benefits ── */}
            <EnvironmentalSection env={env} />

            {/* ── Card 6: Investment / Quotation ── */}
            <InvestmentSection investment={investment} system={system} />

            {/* Warranties footer */}
            <div style={{ padding: '4px 4px', fontFamily: F, fontSize: '10px', color: '#94A3B8', lineHeight: '1.6' }}>
              Warranties: 25 Year Product Warranty · 30 Year Panel Performance Warranty · 10 Year Inverter Product Warranty. All warranties subject to manufacturer terms and conditions. Installation workmanship warranty: 10 years.
            </div>

          </div>
        </div>

        {/* ── Right sidebar ── */}
        <ProposalSidebar
          data={data}
          formData={formData}
          sent={sent}
          createdAtLabel={createdAtLabel}
          onSendToClient={handleSendToClient}
          onDownloadPDF={handleDownloadPDF}
          exporting={exporting}
          onCopyLink={handleCopyLink}
          linkCopied={linkCopied}
          onEdit={onClose}
          designName={designs.length > 1 ? activeDesign?.name : null}
        />
      </div>
    </div>
  );
}