import React, { useState, useCallback, useRef } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const F = "'Urbanist', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

const fmtNum = n => (n != null ? Math.round(n).toLocaleString() : '—');
const fmtKw  = n => (n != null ? n.toFixed(2) : '—');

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

function buildData(props) {
  const {
    formData = {}, confirmedLocation, panels = [], panelCount = 0,
    solarMounting = 'flush', solarSlope = 22, solarOrientation = 'landscape',
    selectedProduct, roofArea = '0', roofAreaFt = '0', projectedArea = '0',
    pitch = 22, azimuth = 180, material = 'Tile',
    shadingLossPct, energyLossKwh, solarInsights,
  } = props;

  const panelProduct = selectedProduct ?? panels[panels.length - 1]?.product ?? null;
  const panelWatts   = panelProduct?.ratingW ?? 400;
  const systemKw     = (panelCount * panelWatts) / 1000;
  const annualKwh    = solarInsights?.yearlyEnergyKwh ?? Math.round(systemKw * 1400);
  const co2Kg        = solarInsights?.yearlyCarbon != null
    ? Math.round(solarInsights.yearlyCarbon * 1000)
    : Math.round(annualKwh * 0.82);
  const installCost  = Math.round(systemKw * 800 + 1800);
  const systemCost   = panelCount * (panelProduct?.price ?? 280) + installCost;
  const annualSavings = Math.round(annualKwh * 0.28);
  const paybackYrs   = annualSavings > 0 ? (systemCost / annualSavings).toFixed(1) : null;
  const mountLabel   = { flush:'Flush (Roof-Integrated)', tilt:'Tilt Frame', dual:'East-West A-Frame' }[solarMounting] ?? solarMounting;
  const azNum        = parseFloat(azimuth) || 180;

  return {
    customer: {
      name:  [formData.firstName, formData.lastName].filter(Boolean).join(' ') || 'Customer',
      email: formData.email ?? '', phone: formData.phone ?? '',
    },
    address: confirmedLocation?.address ?? 'Property Address',
    date: new Date().toLocaleDateString('en-AU', { year:'numeric', month:'long', day:'numeric' }),
    system: {
      panelCount, panelWatts, systemKw, annualKwh,
      panelName:     panelProduct?.name       ?? (panelProduct ? `${panelProduct.brand} ${panelWatts}W` : '—'),
      panelBrand:    panelProduct?.brand      ?? '—',
      panelTech:     panelProduct?.technology ?? '—',
      panelWarranty: panelProduct?.productWarrantyYrs ? `${panelProduct.productWarrantyYrs} years` : '—',
      mounting:      mountLabel,
      tiltDeg:       solarSlope,
      orient:        solarOrientation === 'portrait' ? 'Portrait' : 'Landscape',
      azimuth:       `${Math.round(azNum)}° (${orientAz(azNum)})`,
      pitchDeg:      parseFloat(pitch) || 22,
      material,
    },
    roof: {
      areaSqm:     parseFloat(roofArea)       || 0,
      areaFt:      parseFloat(roofAreaFt)     || 0,
      projectedSqm: parseFloat(projectedArea) || 0,
    },
    shading: {
      lossPct: shadingLossPct, energyLossKwh,
      maxSunHrs: solarInsights?.maxSunHrs, source: solarInsights?.source,
    },
    financial: { systemCost, annualSavings, paybackYrs, co2Kg },
  };
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const Section = ({ title, children }) => (
  <div style={{ marginBottom:'28px' }}>
    <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'14px' }}>
      <div style={{ flex:1, height:'1px', background:'#E2E8F0' }}/>
      <span style={{ fontFamily:F, fontSize:'10px', fontWeight:700, color:'#90A1B9', letterSpacing:'0.09em', textTransform:'uppercase', whiteSpace:'nowrap' }}>
        {title}
      </span>
      <div style={{ flex:1, height:'1px', background:'#E2E8F0' }}/>
    </div>
    {children}
  </div>
);

const StatCard = ({ label, value, unit, color }) => (
  <div style={{ flex:'1 1 0', minWidth:'110px', background:'#F8FAFC', border:'1px solid #E2E8F0', borderRadius:'12px', padding:'16px 14px', display:'flex', flexDirection:'column', gap:'6px' }}>
    <div style={{ fontFamily:F, fontSize:'11px', color:'#90A1B9' }}>{label}</div>
    <div style={{ display:'flex', alignItems:'baseline', gap:'4px' }}>
      <span style={{ fontFamily:F, fontSize:'22px', fontWeight:800, color:color||'#1E293B', letterSpacing:'-0.02em', lineHeight:1 }}>{value}</span>
      {unit && <span style={{ fontFamily:F, fontSize:'12px', fontWeight:500, color:'#90A1B9' }}>{unit}</span>}
    </div>
  </div>
);

const Row = ({ label, value, bold, highlight }) => (
  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'9px 0', borderBottom:'1px solid #F1F5F9' }}>
    <span style={{ fontFamily:F, fontSize:'13px', color:'#64748B' }}>{label}</span>
    <span style={{ fontFamily:F, fontSize:'13px', fontWeight:bold?700:500, color:highlight?'#4E61F6':'#222F43' }}>{value}</span>
  </div>
);

const GridRows = ({ items }) => (
  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 32px' }}>
    {items.map(([label, value, bold, highlight]) => (
      <Row key={label} label={label} value={value} bold={bold} highlight={highlight}/>
    ))}
  </div>
);

// Map image block shown between cover and stats
const MapSnapshot = ({ src, label }) => (
  <div style={{ marginBottom:'28px' }}>
    <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'10px' }}>
      <div style={{ flex:1, height:'1px', background:'#E2E8F0' }}/>
      <span style={{ fontFamily:F, fontSize:'10px', fontWeight:700, color:'#90A1B9', letterSpacing:'0.09em', textTransform:'uppercase', whiteSpace:'nowrap' }}>
        {label || 'Property Overview'}
      </span>
      <div style={{ flex:1, height:'1px', background:'#E2E8F0' }}/>
    </div>
    <div style={{ borderRadius:'12px', overflow:'hidden', border:'1px solid #E2E8F0', background:'#0f172a', lineHeight:0 }}>
      <img
        src={src}
        alt="Property aerial view"
        style={{ width:'100%', maxHeight:'320px', objectFit:'cover', display:'block' }}
      />
    </div>
  </div>
);

const BTN = {
  display:'flex', alignItems:'center', gap:'6px',
  padding:'8px 14px', borderRadius:'10px',
  fontFamily:F, fontSize:'13px', fontWeight:600,
  cursor:'pointer', transition:'all 0.15s', whiteSpace:'nowrap',
};

// ─── Main component ───────────────────────────────────────────────────────────

export default function ProposalModal({ isOpen, onClose, mapHires, mapThumb, ...proposalProps }) {
  const [linkCopied, setLinkCopied] = useState(false);
  const [exporting, setExporting]  = useState(false);
  const docRef = useRef(null);

  const data = isOpen ? buildData(proposalProps) : null;

  const handleCopyLink = useCallback(() => {
    if (!data) return;
    const payload = {
      n:  data.customer.name,
      a:  data.address,
      d:  data.date,
      pc: data.system.panelCount,
      pn: data.system.panelName,
      pw: data.system.panelWatts,
      sk: +data.system.systemKw.toFixed(2),
      ak: data.system.annualKwh,
      mt: data.system.mounting,
      td: data.system.tiltDeg,
      az: data.system.azimuth,
      sh: data.shading.lossPct,
      ra: +data.roof.areaSqm.toFixed(1),
      sc: data.financial.systemCost,
      as: data.financial.annualSavings,
      py: data.financial.paybackYrs,
      co: data.financial.co2Kg,
      // Thumbnail image (240-wide JPEG) — compact enough for URL embedding
      ...(mapThumb ? { i: mapThumb } : {}),
    };
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
    const url = `${window.location.origin}${window.location.pathname}#proposal=${encoded}`;
    navigator.clipboard.writeText(url)
      .then(() => { setLinkCopied(true); setTimeout(() => setLinkCopied(false), 2500); })
      .catch(() => window.prompt('Copy this proposal link:', url));
  }, [data, mapThumb]);

  const handleDownloadPDF = useCallback(async () => {
    if (!docRef.current || exporting) return;
    setExporting(true);
    try {
      const el = docRef.current;
      const canvas = await html2canvas(el, {
        scale: 2, useCORS: true, allowTaint: true,
        logging: false, backgroundColor: '#ffffff',
        windowWidth: el.scrollWidth, windowHeight: el.scrollHeight,
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ unit:'px', format:'a4', orientation:'portrait' });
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
      pdf.save(`Solar_Proposal_${safeName}.pdf`);
    } finally {
      setExporting(false);
    }
  }, [data, exporting]);

  if (!isOpen || !data) return null;
  const { customer, address, date, system, roof, shading, financial } = data;

  return (
    <div style={{
      position:'fixed', inset:0, zIndex:8500,
      background:'rgba(15,23,42,0.82)', backdropFilter:'blur(5px)',
      display:'flex', alignItems:'center', justifyContent:'center',
      padding:'20px', boxSizing:'border-box',
    }}>
      <div style={{
        position:'relative', width:'100%', maxWidth:'860px', maxHeight:'calc(100vh - 40px)',
        background:'#fff', borderRadius:'20px',
        boxShadow:'0 32px 80px rgba(0,0,0,0.35)',
        display:'flex', flexDirection:'column',
      }}>
        {/* ── Toolbar ─────────────────────────────────────── */}
        <div style={{
          display:'flex', alignItems:'center', justifyContent:'space-between',
          padding:'14px 24px', background:'rgba(255,255,255,0.97)',
          backdropFilter:'blur(8px)', borderBottom:'1px solid #E2E8F0',
          borderRadius:'20px 20px 0 0', gap:'10px', flexShrink:0,
        }}>
          <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
            <div style={{ width:32, height:32, borderRadius:'8px', background:'linear-gradient(135deg,#4E61F6,#6C7DFF)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <circle cx="8" cy="8" r="3" stroke="white" strokeWidth="1.3"/>
                <path d="M8 1.5V3M8 13V14.5M1.5 8H3M13 8H14.5M3.4 3.4L4.4 4.4M11.6 11.6L12.6 12.6M12.6 3.4L11.6 4.4M4.4 11.6L3.4 12.6" stroke="white" strokeWidth="1.2" strokeLinecap="round"/>
              </svg>
            </div>
            <span style={{ fontFamily:F, fontSize:'15px', fontWeight:700, color:'#1E293B' }}>Solar Proposal</span>
          </div>
          <div style={{ display:'flex', gap:'8px', alignItems:'center' }}>
            <button
              onClick={handleCopyLink}
              style={linkCopied
                ? { ...BTN, background:'#DCFCE7', color:'#16A34A', border:'1.5px solid #86EFAC' }
                : { ...BTN, background:'#F0F2FF', color:'#4E61F6', border:'1.5px solid #C7D0FF' }
              }
            >
              {linkCopied
                ? <><svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M2.5 8.5L6 12L13.5 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>Link Copied!</>
                : <><svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M9.33 2H13.33V6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/><path d="M8 8L13.33 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/><path d="M6.67 3.33H4C3.26 3.33 2.67 3.93 2.67 4.67v8C2.67 13.4 3.26 14 4 14h8c.73 0 1.33-.6 1.33-1.33V10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>Copy Link</>
              }
            </button>
            <button
              onClick={handleDownloadPDF}
              disabled={exporting}
              style={{ ...BTN, background:'#4E61F6', color:'#fff', border:'none', opacity:exporting?0.7:1 }}
            >
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                <path d="M4 5.33V2h8v3.33M4 11.33H2.67C1.93 11.33 1.33 10.73 1.33 10V7.33c0-.73.6-1.33 1.34-1.33H13.33c.74 0 1.34.6 1.34 1.33V10c0 .73-.6 1.33-1.34 1.33H12M4 9.33h8V14H4z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              {exporting ? 'Generating…' : 'Download PDF'}
            </button>
            <button
              onClick={onClose}
              style={{ ...BTN, background:'transparent', color:'#64748B', border:'1px solid #E2E8F0', padding:'8px', minWidth:'unset' }}
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
              </svg>
            </button>
          </div>
        </div>

        {/* ── Scrollable document ──────────────────────────── */}
        <div style={{ overflowY:'auto', flex:1, borderRadius:'0 0 20px 20px' }}>
          <div ref={docRef} style={{ padding:'36px 40px', background:'#fff' }}>

            {/* ── Cover ─── */}
            <div style={{ marginBottom:'28px', paddingBottom:'24px', borderBottom:'2px solid #E2E8F0' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:'20px', flexWrap:'wrap' }}>
                <div style={{ flex:1, minWidth:'200px' }}>
                  <div style={{ fontFamily:F, fontSize:'26px', fontWeight:900, color:'#1E293B', lineHeight:1.1, marginBottom:'6px' }}>
                    Solar Installation Proposal
                  </div>
                  <div style={{ fontFamily:F, fontSize:'13px', color:'#90A1B9', marginBottom:'14px' }}>
                    Prepared by Electrifying · {date}
                  </div>
                  <div style={{ background:'#F8FAFC', border:'1px solid #E2E8F0', borderRadius:'12px', padding:'14px 16px', display:'inline-flex', flexDirection:'column', gap:'3px' }}>
                    <div style={{ fontFamily:F, fontSize:'15px', fontWeight:700, color:'#1E293B' }}>{customer.name}</div>
                    {customer.email && <div style={{ fontFamily:F, fontSize:'12px', color:'#64748B' }}>{customer.email}</div>}
                    {customer.phone && <div style={{ fontFamily:F, fontSize:'12px', color:'#64748B' }}>{customer.phone}</div>}
                    <div style={{ fontFamily:F, fontSize:'12px', color:'#64748B', marginTop:'2px' }}>{address}</div>
                  </div>
                </div>
                <div style={{ display:'flex', flexDirection:'column', alignItems:'center', background:'linear-gradient(135deg,#4E61F6,#6C7DFF)', borderRadius:'18px', padding:'22px 28px', color:'#fff', flexShrink:0, boxShadow:'0 8px 24px rgba(78,97,246,0.35)' }}>
                  <div style={{ fontFamily:F, fontSize:'13px', fontWeight:600, opacity:0.8, marginBottom:'4px' }}>Total System Size</div>
                  <div style={{ fontFamily:F, fontSize:'40px', fontWeight:900, lineHeight:1, letterSpacing:'-0.03em' }}>{fmtKw(system.systemKw)}</div>
                  <div style={{ fontFamily:F, fontSize:'15px', fontWeight:600, opacity:0.85 }}>kW</div>
                  <div style={{ width:'100%', height:'1px', background:'rgba(255,255,255,0.2)', margin:'12px 0' }}/>
                  <div style={{ fontFamily:F, fontSize:'12px', opacity:0.75 }}>{system.panelCount} × {system.panelWatts}W panels</div>
                </div>
              </div>
            </div>

            {/* ── Map snapshot (hi-res for PDF) ─── */}
            {mapHires && (
              <MapSnapshot src={mapHires} label="Property Overview — Aerial"/>
            )}

            {/* ── Key Stats ─── */}
            <div style={{ display:'flex', gap:'12px', flexWrap:'wrap', marginBottom:'32px' }}>
              <StatCard label="Solar Panels"      value={fmtNum(system.panelCount)}    color="#F59E0B"/>
              <StatCard label="Est. Annual Output" value={fmtNum(system.annualKwh)} unit="kWh" color="#22C55E"/>
              <StatCard label="CO₂ Offset"        value={fmtNum(financial.co2Kg)}  unit="kg/yr" color="#14B8A6"/>
              {financial.paybackYrs && <StatCard label="Payback Period" value={financial.paybackYrs} unit="yrs" color="#4E61F6"/>}
            </div>

            {/* ── System Specifications ─── */}
            <Section title="System Specifications">
              <GridRows items={[
                ['Solar Panel',           system.panelName,                                    true],
                ['Technology',            system.panelTech],
                ['Panel Rating',          `${system.panelWatts} W`],
                ['Panel Count',           fmtNum(system.panelCount)],
                ['Total System Size',     `${fmtKw(system.systemKw)} kW`,                      true, true],
                ['Annual Production',     system.annualKwh ? `${fmtNum(system.annualKwh)} kWh/yr` : '—'],
                ['Mounting Type',         system.mounting],
                ['Orientation',           system.orient],
                ['Tilt Angle',            `${system.tiltDeg}°`],
                ['Roof Azimuth',          system.azimuth],
                ['Product Warranty',      system.panelWarranty],
              ]}/>
            </Section>

            {/* ── Roof & Site Analysis ─── */}
            <Section title="Roof & Site Analysis">
              <GridRows items={[
                ['Roof Material',      system.material],
                ['Roof Pitch',         `${system.pitchDeg}°`],
                ['Total Roof Area',    roof.areaSqm > 0 ? `${roof.areaSqm.toFixed(1)} m² / ${roof.areaFt.toFixed(0)} ft²` : '—'],
                ['Projected Area',     roof.projectedSqm > 0 ? `${roof.projectedSqm.toFixed(1)} m²` : '—'],
                ...(shading.lossPct     != null ? [['Shading Loss',          `${shading.lossPct}%`]] : []),
                ...(shading.maxSunHrs  != null ? [['Peak Sun Hours/Year',    `${fmtNum(shading.maxSunHrs)} hrs`]] : []),
                ...(shading.energyLossKwh != null ? [['Energy Lost (Shading)', `${fmtNum(shading.energyLossKwh)} kWh/yr`]] : []),
                ...(shading.source ? [['Analysis Source',
                  shading.source === 'nearmap_solar' ? 'Nearmap Solar API' :
                  shading.source === 'google_solar'  ? 'Google Solar API'  :
                  'Latitude Estimate'
                ]] : []),
              ]}/>
            </Section>

            {/* ── Financial Overview ─── */}
            <Section title="Financial Overview">
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 32px' }}>
                <Row label="Est. System Cost"    value={`$${fmtNum(financial.systemCost)}`}    bold/>
                <Row label="Est. Annual Savings" value={`$${fmtNum(financial.annualSavings)}/yr`} highlight/>
                {financial.paybackYrs && <Row label="Simple Payback Period" value={`${financial.paybackYrs} years`}/>}
                <Row label="CO₂ Offset / Year"   value={`${fmtNum(financial.co2Kg)} kg`}/>
              </div>
              <div style={{ marginTop:'16px', background:'#FFF8ED', border:'1px solid #FDDCAA', borderRadius:'10px', padding:'12px 16px' }}>
                <div style={{ fontFamily:F, fontSize:'11px', color:'#92400E' }}>
                  ⚠ Financial estimates are indicative only — based on $0.28/kWh tariff. Final pricing subject to site inspection and current market conditions.
                </div>
              </div>
            </Section>

            {/* ── Footer ─── */}
            <div style={{ marginTop:'32px', paddingTop:'16px', borderTop:'1px solid #E2E8F0', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:'8px' }}>
              <span style={{ fontFamily:F, fontSize:'11px', color:'#90A1B9' }}>Generated by Electrifying Solar · {date}</span>
              <span style={{ fontFamily:F, fontSize:'11px', color:'#90A1B9' }}>Indicative proposal — final specifications subject to site inspection.</span>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
