import React, { useState, useRef, useCallback } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const F = "'Urbanist', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
const fmtNum = n => (n != null ? Math.round(Number(n)).toLocaleString() : '—');

// Decode a proposal from the URL hash (#proposal=BASE64)
export function decodeProposalFromHash() {
  try {
    const hash = window.location.hash;
    const match = hash.match(/[#&]proposal=([^&]*)/);
    if (!match) return null;
    const json = decodeURIComponent(escape(atob(match[1])));
    return JSON.parse(json);
  } catch (_) {
    return null;
  }
}

const Section = ({ title, children }) => (
  <div style={{ marginBottom:'28px' }}>
    <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'14px' }}>
      <div style={{ flex:1, height:'1px', background:'#E2E8F0' }}/>
      <span style={{ fontFamily:F, fontSize:'10px', fontWeight:700, color:'#90A1B9', letterSpacing:'0.09em', textTransform:'uppercase', whiteSpace:'nowrap' }}>{title}</span>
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

const BTN = {
  display:'flex', alignItems:'center', gap:'6px',
  padding:'8px 14px', borderRadius:'10px',
  fontFamily:F, fontSize:'13px', fontWeight:600,
  cursor:'pointer', transition:'all 0.15s', whiteSpace:'nowrap',
};

export default function ProposalViewer() {
  const [dismissed, setDismissed] = useState(false);
  const [exporting, setExporting] = useState(false);
  const docRef = useRef(null);
  const data = decodeProposalFromHash();

  const handleDownloadPDF = useCallback(async () => {
    if (!docRef.current || exporting) return;
    setExporting(true);
    try {
      const el = docRef.current;
      const canvas = await html2canvas(el, { scale:2, useCORS:true, logging:false, backgroundColor:'#ffffff' });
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
      pdf.save(`Solar_Proposal_${(data?.n||'proposal').replace(/[^a-z0-9]/gi,'_')}.pdf`);
    } finally {
      setExporting(false);
    }
  }, [data, exporting]);

  if (!data || dismissed) return null;

  const systemKwLabel = data.sk != null ? `${Number(data.sk).toFixed(2)} kW` : '—';

  return (
    <div style={{ position:'fixed', inset:0, zIndex:9000, background:'rgba(15,23,42,0.82)', backdropFilter:'blur(5px)', display:'flex', alignItems:'center', justifyContent:'center', padding:'20px', boxSizing:'border-box' }}>
      <div style={{ position:'relative', width:'100%', maxWidth:'860px', maxHeight:'calc(100vh - 40px)', background:'#fff', borderRadius:'20px', boxShadow:'0 32px 80px rgba(0,0,0,0.35)', display:'flex', flexDirection:'column' }}>

        {/* Toolbar */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'14px 24px', background:'rgba(255,255,255,0.97)', borderBottom:'1px solid #E2E8F0', borderRadius:'20px 20px 0 0', gap:'10px', flexShrink:0 }}>
          <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
            <div style={{ width:32, height:32, borderRadius:'8px', background:'linear-gradient(135deg,#4E61F6,#6C7DFF)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="3" stroke="white" strokeWidth="1.3"/><path d="M8 1.5V3M8 13V14.5M1.5 8H3M13 8H14.5M3.4 3.4L4.4 4.4M11.6 11.6L12.6 12.6M12.6 3.4L11.6 4.4M4.4 11.6L3.4 12.6" stroke="white" strokeWidth="1.2" strokeLinecap="round"/></svg>
            </div>
            <span style={{ fontFamily:F, fontSize:'15px', fontWeight:700, color:'#1E293B' }}>Shared Solar Proposal</span>
          </div>
          <div style={{ display:'flex', gap:'8px' }}>
            <button onClick={handleDownloadPDF} disabled={exporting} style={{ ...BTN, background:'#4E61F6', color:'#fff', border:'none', opacity:exporting?0.7:1 }}>
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M4 5.33V2h8v3.33M4 11.33H2.67C1.93 11.33 1.33 10.73 1.33 10V7.33c0-.73.6-1.33 1.34-1.33H13.33c.74 0 1.34.6 1.34 1.33V10c0 .73-.6 1.33-1.34 1.33H12M4 9.33h8V14H4z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
              {exporting ? 'Generating…' : 'Download PDF'}
            </button>
            <button onClick={() => setDismissed(true)} style={{ ...BTN, background:'transparent', color:'#64748B', border:'1px solid #E2E8F0', padding:'8px', minWidth:'unset' }}>
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div style={{ overflowY:'auto', flex:1, borderRadius:'0 0 20px 20px' }}>
          <div ref={docRef} style={{ padding:'36px 40px', background:'#fff' }}>

            {/* Cover */}
            <div style={{ marginBottom:'28px', paddingBottom:'24px', borderBottom:'2px solid #E2E8F0' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:'20px', flexWrap:'wrap' }}>
                <div style={{ flex:1, minWidth:'200px' }}>
                  <div style={{ fontFamily:F, fontSize:'26px', fontWeight:900, color:'#1E293B', lineHeight:1.1, marginBottom:'6px' }}>Solar Installation Proposal</div>
                  <div style={{ fontFamily:F, fontSize:'13px', color:'#90A1B9', marginBottom:'14px' }}>Prepared by Electrifying · {data.d}</div>
                  <div style={{ background:'#F8FAFC', border:'1px solid #E2E8F0', borderRadius:'12px', padding:'14px 16px', display:'inline-flex', flexDirection:'column', gap:'3px' }}>
                    <div style={{ fontFamily:F, fontSize:'15px', fontWeight:700, color:'#1E293B' }}>{data.n}</div>
                    <div style={{ fontFamily:F, fontSize:'12px', color:'#64748B' }}>{data.a}</div>
                  </div>
                </div>
                <div style={{ display:'flex', flexDirection:'column', alignItems:'center', background:'linear-gradient(135deg,#4E61F6,#6C7DFF)', borderRadius:'18px', padding:'22px 28px', color:'#fff', flexShrink:0, boxShadow:'0 8px 24px rgba(78,97,246,0.35)' }}>
                  <div style={{ fontFamily:F, fontSize:'13px', fontWeight:600, opacity:0.8, marginBottom:'4px' }}>Total System Size</div>
                  <div style={{ fontFamily:F, fontSize:'40px', fontWeight:900, lineHeight:1, letterSpacing:'-0.03em' }}>{data.sk != null ? Number(data.sk).toFixed(2) : '—'}</div>
                  <div style={{ fontFamily:F, fontSize:'15px', fontWeight:600, opacity:0.85 }}>kW</div>
                  <div style={{ width:'100%', height:'1px', background:'rgba(255,255,255,0.2)', margin:'12px 0' }}/>
                  <div style={{ fontFamily:F, fontSize:'12px', opacity:0.75 }}>{data.pc != null ? `${data.pc} × ${data.pw}W panels` : ''}</div>
                </div>
              </div>
            </div>

            {/* Map thumbnail from URL payload */}
            {data.i && (
              <div style={{ marginBottom:'28px' }}>
                <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'10px' }}>
                  <div style={{ flex:1, height:'1px', background:'#E2E8F0' }}/>
                  <span style={{ fontFamily:F, fontSize:'10px', fontWeight:700, color:'#90A1B9', letterSpacing:'0.09em', textTransform:'uppercase', whiteSpace:'nowrap' }}>Property Overview — Aerial</span>
                  <div style={{ flex:1, height:'1px', background:'#E2E8F0' }}/>
                </div>
                <div style={{ borderRadius:'12px', overflow:'hidden', border:'1px solid #E2E8F0', background:'#0f172a', lineHeight:0 }}>
                  <img src={data.i} alt="Property aerial view" style={{ width:'100%', maxHeight:'320px', objectFit:'cover', display:'block' }}/>
                </div>
              </div>
            )}

            {/* Stats */}
            <div style={{ display:'flex', gap:'12px', flexWrap:'wrap', marginBottom:'32px' }}>
              {data.pc != null && <StatCard label="Solar Panels"       value={fmtNum(data.pc)}  color="#F59E0B"/>}
              {data.ak != null && <StatCard label="Annual Production"  value={fmtNum(data.ak)}  unit="kWh" color="#22C55E"/>}
              {data.co != null && <StatCard label="CO₂ Offset"        value={fmtNum(data.co)}  unit="kg/yr" color="#14B8A6"/>}
              {data.py != null && <StatCard label="Payback Period"     value={data.py}          unit="yrs" color="#4E61F6"/>}
            </div>

            {/* System Specs */}
            <Section title="System Specifications">
              {data.pn && <Row label="Solar Panel"       value={data.pn} bold/>}
              {data.pw && <Row label="Panel Rating"      value={`${data.pw} W`}/>}
              {data.pc && <Row label="Panel Count"       value={fmtNum(data.pc)}/>}
              {data.sk && <Row label="System Size"       value={`${Number(data.sk).toFixed(2)} kW`} bold highlight/>}
              {data.ak && <Row label="Annual Production" value={`${fmtNum(data.ak)} kWh/yr`}/>}
              {data.mt && <Row label="Mounting Type"     value={data.mt}/>}
              {data.td != null && <Row label="Tilt Angle"    value={`${data.td}°`}/>}
              {data.az && <Row label="Roof Azimuth"      value={data.az}/>}
            </Section>

            {/* Roof & Site */}
            {(data.ra || data.sh != null) && (
              <Section title="Roof & Site Analysis">
                {data.ra > 0 && <Row label="Total Roof Area" value={`${Number(data.ra).toFixed(1)} m²`}/>}
                {data.sh != null && <Row label="Shading Loss" value={`${data.sh}%`}/>}
              </Section>
            )}

            {/* Financial */}
            {(data.sc || data.as || data.py) && (
              <Section title="Financial Overview">
                {data.sc && <Row label="Est. System Cost"    value={`$${fmtNum(data.sc)}`} bold/>}
                {data.as && <Row label="Est. Annual Savings" value={`$${fmtNum(data.as)}/yr`} highlight/>}
                {data.py && <Row label="Simple Payback"      value={`${data.py} years`}/>}
                {data.co && <Row label="CO₂ Offset"          value={`${fmtNum(data.co)} kg/yr`}/>}
                <div style={{ marginTop:'14px', background:'#F8FAFC', border:'1px solid #E2E8F0', borderRadius:'10px', padding:'12px 16px' }}>
                  <div style={{ fontFamily:F, fontSize:'11px', color:'#90A1B9' }}>
                    ⚠ Financial estimates are indicative only. Final pricing is subject to site inspection.
                  </div>
                </div>
              </Section>
            )}

            <div style={{ marginTop:'32px', paddingTop:'16px', borderTop:'1px solid #E2E8F0', display:'flex', justifyContent:'space-between', flexWrap:'wrap', gap:'8px' }}>
              <span style={{ fontFamily:F, fontSize:'11px', color:'#90A1B9' }}>Generated by Electrifying Solar · {data.d}</span>
              <span style={{ fontFamily:F, fontSize:'11px', color:'#90A1B9' }}>Indicative proposal — subject to site inspection.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
