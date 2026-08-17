import React, { useState, useEffect, useRef } from 'react';
import { getSunPosition, computeMonthlyHrs, MONTHS } from '../utils/sunMath';
import { consolidateRoofSegments, SOLAR_SCORE_COL, SOLAR_SCORE_LABEL } from '../utils/roofScore';

function computeSunAccessGrid(lat, lng, pitchDeg = 20, azimuthDeg = 180) {
  const grid = Array.from({length:12}, () => Array(24).fill(0));
  const year = new Date().getFullYear();
  for (let m = 0; m < 12; m++) {
    for (let h = 0; h < 24; h++) {
      const sun = getSunPosition(lat, lng, new Date(year, m, 15, h, 0, 0));
      if (!sun.isDay || sun.altitude < 2) { grid[m][h] = 0; continue; }
      const diff = Math.abs((((sun.azimuth - azimuthDeg + 180 + 360) % 360) - 180));
      const oF   = Math.max(0, Math.cos((diff * Math.PI) / 180));
      const pF   = 0.7 + 0.3 * Math.cos((pitchDeg * Math.PI) / 180);
      grid[m][h] = Math.min(100, Math.round(oF * pF * 70 + (sun.altitude/90) * 30));
    }
  }
  return grid;
}

function generateFluxMap(lat, pitchDeg, azimuthDeg, maxSunHrs) {
  const W = 64, H = 64, data = [];
  const absLat = Math.abs(lat);
  const base = maxSunHrs ?? (absLat>50?900:absLat>35?1200:absLat>20?1500:1700);
  const pd = ((azimuthDeg%360)+360)%360;
  for (let y=0;y<H;y++) {
    const row=[];
    for (let x=0;x<W;x++) {
      const nx=(x/W-0.5)*2,ny=(y/H-0.5)*2;
      const sg=Math.max(0,1-Math.max(0,-ny)*1.2);
      const az=(Math.atan2(nx,-ny)*180/Math.PI+360)%360;
      const aD=Math.abs((((az-pd+180+360)%360)-180));
      const oF=Math.max(0.4,1-aD/180);
      const pF=0.7+0.3*Math.cos((pitchDeg*Math.PI)/180);
      row.push(Math.round(base*oF*pF*sg*(0.92+Math.random()*0.16)*Math.max(0.3,1-Math.sqrt(nx*nx+ny*ny)*0.4)));
    }
    data.push(row);
  }
  return {data,width:W,height:H,min:Math.round(base*0.2),max:base};
}

function renderFlux(canvas, fm) {
  if (!canvas||!fm) return;
  canvas.width=fm.width; canvas.height=fm.height;
  const ctx=canvas.getContext('2d'), img=ctx.createImageData(fm.width,fm.height);
  for (let y=0;y<fm.height;y++) for (let x=0;x<fm.width;x++) {
    const v=fm.data[y]?.[x]??0, idx=(y*fm.width+x)*4;
    if (!v){img.data[idx+3]=0;continue;}
    const t=Math.max(0,Math.min(1,(v-fm.min)/(fm.max-fm.min+1e-9)));
    let r,g,b;
    if(t<0.25){const s=t/0.25;r=0;g=Math.round(s*255);b=255;}
    else if(t<0.5){const s=(t-0.25)/0.25;r=0;g=255;b=Math.round((1-s)*255);}
    else if(t<0.75){const s=(t-0.5)/0.25;r=Math.round(s*255);g=255;b=0;}
    else{const s=(t-0.75)/0.25;r=255;g=Math.round((1-s)*255);b=0;}
    img.data[idx]=r;img.data[idx+1]=g;img.data[idx+2]=b;img.data[idx+3]=190;
  }
  ctx.putImageData(img,0,0);
}

const HOURS  = [6,7,8,9,10,11,12,13,14,15,16,17,18];

function shadingStatus(pct) {
  if (pct==null) return {label:'Unknown',color:'#94a3b8',bg:'#F8FAFC'};
  if (pct<5)    return {label:'Excellent',color:'#00A63E',bg:'#F0FDF4'};
  if (pct<12)   return {label:'Good',     color:'#22C55E',bg:'#F0FDF4'};
  if (pct<22)   return {label:'Fair',     color:'#F59E0B',bg:'#FFFBEB'};
  if (pct<35)   return {label:'Poor',     color:'#EF4444',bg:'#FFF5F5'};
  return               {label:'Very Poor',color:'#B91C1C',bg:'#FEF2F2'};
}

function safeTV(tv) { const n=Number(tv); return(tv!=null&&!isNaN(n))?n:50; }
function timeLabel(tv) {
  const s=safeTV(tv),m=Math.round((s/100)*720),rawH=6+Math.floor(m/60),mn=m%60;
  const ap=rawH<12?'AM':'PM',dH=rawH>12?rawH-12:rawH===0?12:rawH;
  return `${dH}:${String(mn).padStart(2,'0')} ${ap}`;
}

function azBearing(deg) {
  const dirs = ['N','NE','E','SE','S','SW','W','NW'];
  return dirs[Math.round(((deg + 22.5) % 360) / 45) % 8];
}

// ── SVG Icons ──────────────────────────────────────────────────────────────
const SunIcon = ({a}) => (<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="3" stroke={a?'#FF6900':'#94a3b8'} strokeWidth="1.2"/><path d="M8 1.5V3M8 13V14.5M1.5 8H3M13 8H14.5M3.4 3.4L4.4 4.4M11.6 11.6L12.6 12.6M12.6 3.4L11.6 4.4M4.4 11.6L3.4 12.6" stroke={a?'#FF6900':'#94a3b8'} strokeWidth="1.2" strokeLinecap="round"/></svg>);
const TreeI   = () => (<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 12.833V5.25" stroke="#00A63E" strokeWidth="0.9" strokeLinecap="round"/><path d="M5.25 10.2C4.27 9.78 3.5 8.87 3.5 7.01C3.5 4.43 5.25 1.18 7 1.18C8.75 1.18 10.5 4.43 10.5 7.01C10.5 8.87 9.73 9.78 8.75 10.2" stroke="#00A63E" strokeWidth="0.9" strokeLinecap="round"/><path d="M5.25 12.833H8.75" stroke="#00A63E" strokeWidth="0.9" strokeLinecap="round"/></svg>);
const ObjI    = () => (<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="2" y="4.5" width="10" height="7" rx="1" stroke="#45556C" strokeWidth="0.9"/><path d="M5 4.5V3.5C5 2.95 5.45 2.5 6 2.5H8C8.55 2.5 9 2.95 9 3.5V4.5" stroke="#45556C" strokeWidth="0.9"/><path d="M2 7.5H12" stroke="#45556C" strokeWidth="0.9"/></svg>);
const HeatI   = () => (<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><defs><linearGradient id="hgi2" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#3B82F6"/><stop offset="50%" stopColor="#22C55E"/><stop offset="100%" stopColor="#EF4444"/></linearGradient></defs><rect x="1" y="5" width="12" height="4" rx="2" fill="url(#hgi2)"/><path d="M7 2V5M7 9V12" stroke="#94a3b8" strokeWidth="0.9" strokeLinecap="round"/></svg>);
const DivideI = () => (<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="3.5" stroke="#F54900" strokeWidth="0.9"/><path d="M7 1.5V3M7 11V12.5M1.5 7H3M11 7H12.5M3.1 3.1L4.1 4.1M9.9 9.9L10.9 10.9M10.9 3.1L9.9 4.1M4.1 9.9L3.1 10.9" stroke="#F54900" strokeWidth="0.9" strokeLinecap="round"/></svg>);

const Tog = ({active, onToggle, sm}) => {
  const W=sm?36:44,H=sm?20:24,R=sm?8:10;
  const handleClick = (e) => { e.stopPropagation(); e.preventDefault(); onToggle(); };
  return (
    <div onClick={handleClick} style={{cursor:'pointer',flexShrink:0,lineHeight:0,userSelect:'none'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <rect x="0" y="0" width={W} height={H} rx={H/2} fill={active?'#4E61F6':'#CBD5E0'}/>
        <circle cx={active?W-H/2:H/2} cy={H/2} r={R} fill="white" style={{transition:'cx 0.15s'}}/>
      </svg>
    </div>
  );
};

function GridViz({grid,sel,onCell}) {
  const cc = v=>!v?'#1e293b':v<20?'#1E3A5F':v<40?'#1565C0':v<55?'#0EA5E9':v<70?'#10B981':v<85?'#F59E0B':'#EF4444';
  return (<div style={{fontFamily:'Urbanist,sans-serif',userSelect:'none'}}>
    <div style={{display:'flex',gap:'1px',marginBottom:'3px',marginLeft:'26px'}}>{HOURS.map(h=>(<div key={h} style={{flex:1,textAlign:'center',fontSize:'7px',color:'#64748b',fontWeight:600}}>{h}</div>))}</div>
    {MONTHS.map((mo,mi)=>(<div key={mo} style={{display:'flex',gap:'1px',marginBottom:'1px',alignItems:'center'}}>
      <div style={{width:'24px',fontSize:'7.5px',color:'#64748b',fontWeight:600,textAlign:'right',paddingRight:'3px',flexShrink:0}}>{mo}</div>
      {HOURS.map(hi=>{const v=grid[mi]?.[hi]??0,isSel=sel?.m===mi&&sel?.h===hi;return(<div key={hi} onClick={()=>onCell?.(mi,hi,v)} title={`${mo} ${hi}:00 — ${v}%`} style={{flex:1,height:'11px',background:cc(v),borderRadius:'2px',cursor:'pointer',outline:isSel?'1.5px solid #fff':'none'}}/>);})}
    </div>))}
    <div style={{display:'flex',alignItems:'center',gap:'5px',marginTop:'7px'}}><span style={{fontSize:'8px',color:'#94a3b8'}}>0%</span><div style={{flex:1,height:'5px',borderRadius:'3px',background:'linear-gradient(to right,#1E3A5F,#0EA5E9,#10B981,#F59E0B,#EF4444)'}}/><span style={{fontSize:'8px',color:'#94a3b8'}}>100%</span></div>
  </div>);
}

// Monthly bars — shows real sun hours/production if available, falls back to grid
function MonthlyBars({monthlyHrs, yearlyEnergyKwh, grid}) {
  let values, unit;
  if (monthlyHrs && yearlyEnergyKwh) {
    const totalHrs = monthlyHrs.reduce((a,b) => a+b, 0) || 1;
    values = monthlyHrs.map(h => Math.round(h / totalHrs * yearlyEnergyKwh));
    unit = 'kWh';
  } else if (monthlyHrs) {
    values = monthlyHrs;
    unit = 'hrs';
  } else if (grid) {
    values = MONTHS.map((_, mi) => {
      const row = grid[mi] ?? [], lit = row.filter(v => v > 0);
      return lit.length ? Math.round(lit.reduce((a,b) => a+b,0) / lit.length) : 0;
    });
    unit = '%';
  } else return null;

  const pk = Math.max(...values, 1);
  const barColor = (v, u) => {
    const t = v / pk;
    if (u === '%') return t > 0.75 ? '#22C55E' : t > 0.50 ? '#F59E0B' : '#EF4444';
    return t > 0.75 ? '#22C55E' : t > 0.50 ? '#F59E0B' : '#3B82F6';
  };

  return (
    <div>
      <div style={{display:'flex',gap:'2px',alignItems:'flex-end',height:'56px'}}>
        {values.map((v,i) => (
          <div key={i} style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center'}}>
            <div title={`${MONTHS[i]}: ${v} ${unit}`}
              style={{width:'100%',height:`${(v/pk)*48}px`,background:barColor(v,unit),borderRadius:'2px 2px 0 0',minHeight:'2px',transition:'height 0.4s'}}/>
          </div>
        ))}
      </div>
      <div style={{display:'flex',gap:'2px',marginTop:'2px'}}>
        {MONTHS.map(m => (<div key={m} style={{flex:1,textAlign:'center',fontSize:'6.5px',color:'#94a3b8',fontWeight:600}}>{m[0]}</div>))}
      </div>
      <div style={{textAlign:'center',fontSize:'9px',color:'#94a3b8',marginTop:'3px'}}>
        {unit==='kWh' ? 'Est. Monthly Production (kWh)' : unit==='hrs' ? 'Monthly Sunshine Hours' : 'Monthly Sun Access'}
      </div>
    </div>
  );
}

function SunPath({lat,lng,tv}) {
  const SIZE=130,cx=65,cy=65,R=52;
  const sols=[{month:11,color:'#60A5FA',label:'Dec'},{month:5,color:'#F87171',label:'Jun'},{month:2,color:'#FBBF24',label:'Mar'}];
  const yr=new Date().getFullYear();
  const paths=sols.map(({month,color,label})=>{
    const pts=[];
    for(let h=4;h<=21;h+=0.33){const d=new Date(yr,month,15,Math.floor(h),Math.round((h%1)*60));const sun=getSunPosition(lat,lng,d);if(!sun.isDay||sun.altitude<=0)continue;const ap=1-sun.altitude/90,ar=(sun.azimuth*Math.PI)/180;pts.push([cx+R*ap*Math.sin(ar),cy-R*ap*Math.cos(ar)]);}
    if(pts.length<2)return null;
    return{d:`M${pts.map(([x,y])=>`${x.toFixed(1)},${y.toFixed(1)}`).join('L')}`,color,label};
  }).filter(Boolean);
  const s=safeTV(tv),m=Math.round((s/100)*720),h=6+Math.floor(m/60),mn=m%60;
  const now=new Date();now.setHours(h,mn,0,0);const sun=getSunPosition(lat,lng,now);
  const sA=sun.isDay?1-sun.altitude/90:1,sAr=(sun.azimuth*Math.PI)/180;
  const sX=cx+R*sA*Math.sin(sAr),sY=cy-R*sA*Math.cos(sAr);
  return(<div style={{display:'flex',flexDirection:'column',alignItems:'center'}}>
    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} style={{display:'block'}}>
      <circle cx={cx} cy={cy} r={R} fill="none" stroke="#1e293b" strokeWidth="0.8"/>
      <circle cx={cx} cy={cy} r={R*0.67} fill="none" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="2 2"/>
      <circle cx={cx} cy={cy} r={R*0.33} fill="none" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="2 2"/>
      {[0,90,180,270].map(az=>{const r=(az*Math.PI)/180;return<line key={az} x1={cx} y1={cy} x2={cx+R*Math.sin(r)} y2={cy-R*Math.cos(r)} stroke="#334155" strokeWidth="0.5"/>;}) }
      {[['N',0,-7],['S',0,R+8],['E',R+8,0],['W',-R-8,0]].map(([l,dx,dy])=>(<text key={l} x={cx+dx} y={cy+dy} textAnchor="middle" dominantBaseline="middle" fontSize="8" fill="#64748b" fontFamily="Urbanist">{l}</text>))}
      {paths.map(p=><path key={p.label} d={p.d} fill="none" stroke={p.color} strokeWidth="1.3" opacity="0.8"/>)}
      {sun.isDay&&<><circle cx={sX} cy={sY} r="5" fill="#F59E0B" opacity="0.25"/><circle cx={sX} cy={sY} r="3" fill="#F59E0B"/></>}
      <circle cx={cx} cy={cy} r="2" fill="#475569"/>
    </svg>
    <div style={{display:'flex',gap:'8px',marginTop:'4px'}}>{paths.map(p=>(<div key={p.label} style={{display:'flex',alignItems:'center',gap:'3px'}}><div style={{width:'10px',height:'2px',background:p.color,borderRadius:'1px'}}/><span style={{fontSize:'8px',color:'#94a3b8',fontFamily:'Urbanist'}}>{p.label}</span></div>))}</div>
  </div>);
}

// Roof segment row display — score % comes from roofScore.js's
// roofSegmentScore/consolidateRoofSegments (real sunshineHrs when Google
// provides it, geometric azimuth fallback otherwise), the same source
// Propertylocation.jsx's segment list and the on-map wedges use, so the
// same segment reads the same everywhere in the app instead of three
// different numbers in three different tabs.
function SegmentRow({seg, idx}) {
  const bearing  = seg.azimuthDeg != null ? azBearing(seg.azimuthDeg) : null;
  const scoreCol = seg.score != null ? SOLAR_SCORE_COL(seg.score) : null;
  return (
    <div style={{display:'flex',alignItems:'center',gap:'6px',padding:'5px 0',borderBottom:'1px solid #F1F5F9'}}>
      <div style={{width:18,height:18,borderRadius:4,background:'#EEF2FF',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'8px',fontWeight:700,color:'#4E61F6',flexShrink:0}}>{idx+1}</div>
      <div style={{flex:1}}>
        <div style={{display:'flex',gap:'5px',alignItems:'center',flexWrap:'wrap'}}>
          {seg.areaSqm   != null && <span style={{fontSize:'10px',fontWeight:600,color:'#2D3748'}}>{seg.areaSqm}m²</span>}
          {seg.pitchDeg  != null && <span style={{fontSize:'9px',color:'#718096'}}>↗{seg.pitchDeg}°</span>}
          {seg.isFlat
            ? <span style={{fontSize:'9px',color:'#718096',background:'#F1F5F9',padding:'1px 4px',borderRadius:4}}>Flat · {seg.consolidatedCount} planes merged</span>
            : bearing && <span style={{fontSize:'9px',color:'#718096',background:'#F1F5F9',padding:'1px 4px',borderRadius:4}}>{bearing}{seg.azimuthDeg != null ? ` ${seg.azimuthDeg}°` : ''}</span>}
        </div>
        <div style={{display:'flex',alignItems:'center',gap:'8px',marginTop:2,flexWrap:'wrap'}}>
          {seg.sunshineHrs != null && <span style={{fontSize:'9px',color:'#718096'}}>{seg.sunshineHrs} sun hrs/yr</span>}
          {scoreCol && (
            <span style={{display:'flex',alignItems:'center',gap:3}}>
              <div style={{width:4,height:4,borderRadius:'50%',background:scoreCol,flexShrink:0}}/>
              <span style={{fontSize:'9px',color:scoreCol,fontWeight:700}}>{seg.score}% · {SOLAR_SCORE_LABEL(seg.score)}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
const ShadingAnalysis = ({
  shadingEnabled, setShadingEnabled,
  shadingToggles, setShadingToggles,
  shadingTimeValue, setShadingTimeValue,
  shadingLossPct  = null,
  energyLossKwh   = null,
  shadingSource   = null,
  solarInsights   = null,
  realShadeGrid   = null,
  realFluxMap     = null,
  dataLayersStatus = 'idle',
  onSunRaySelect  = null,
  lat = -33.8688, lng = 151.2093,
  pitchDeg = 20, azimuthDeg = 180, roofAreaSqm = 80,
  treeCount = 0, obstCount = 0,
  treeHeightM = 8, setTreeHeightM,
}) => {
  const [maxH, setMaxH]   = useState(600);
  const [tab,  setTab]    = useState('overview');
  const [grid, setGrid]   = useState(null);
  const [flux, setFlux]   = useState(null);
  const [sel,  setSel]    = useState(null);
  const [showSegs, setShowSegs] = useState(false);
  const cRef = useRef(null);

  const monthlyHrs = solarInsights?.maxSunHrs
    ? computeMonthlyHrs(lat, solarInsights.maxSunHrs)
    : null;

  // Real per-pixel data (once dataLayers finishes decoding) always wins over
  // the lat/pitch/azimuth trig estimate — same grid/flux shape either way,
  // so nothing downstream (GridViz, MonthlyBars, renderFlux) needs to change.
  const hasRealData = dataLayersStatus === 'ready' && !!realShadeGrid && !!realFluxMap;

  useEffect(() => {
    if (hasRealData) { setGrid(realShadeGrid); return; }
    if (!lat || !lng) return;
    setGrid(computeSunAccessGrid(lat, lng, pitchDeg, azimuthDeg));
  }, [lat, lng, pitchDeg, azimuthDeg, hasRealData, realShadeGrid]);

  useEffect(() => {
    if (hasRealData) { setFlux(realFluxMap); return; }
    if (shadingEnabled && !flux)
      setFlux(generateFluxMap(lat, pitchDeg, azimuthDeg, solarInsights?.maxSunHrs ?? null));
  }, [shadingEnabled, lat, pitchDeg, azimuthDeg, flux, solarInsights, hasRealData, realFluxMap]);

  useEffect(() => { if (flux && cRef.current) renderFlux(cRef.current, flux); }, [flux, tab]);

  useEffect(() => {
    const calc = () => setMaxH(Math.max(200, window.innerHeight - 159 - 89 - 77));
    calc(); window.addEventListener('resize', calc); return () => window.removeEventListener('resize', calc);
  }, []);

  const TOGGLE_DEFAULTS = { trees:true, objects:true, heatmap:true, divideRoof:false };

  // Read current value for a key — falls back to default if not set yet
  const togVal = (key) => {
    if (!shadingToggles) return TOGGLE_DEFAULTS[key];
    return shadingToggles[key] != null ? !!shadingToggles[key] : TOGGLE_DEFAULTS[key];
  };

  // Flip a single key — no closure captures, only uses functional updater's `prev`
  const tog = (key) => {
    if (!setShadingToggles) return;
    setShadingToggles(prev => {
      const base = { ...TOGGLE_DEFAULTS, ...(prev ?? {}) };
      return { ...base, [key]: !base[key] };
    });
  };

  const tLabel = timeLabel(shadingTimeValue);
  const sts    = shadingStatus(shadingLossPct);
  const isGS   = shadingSource === 'google_solar';
  const isNM   = shadingSource === 'nearmap_solar';
  const si     = solarInsights;

  const togRow = (key, label, icon, count) => {
    const active = togVal(key);
    const hasCount = count != null;
    return (
      <div key={key}
        style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'8px 14px',cursor:'pointer',borderBottom:'1px solid #F8FAFC'}}
        onMouseEnter={e=>e.currentTarget.style.background='#F8FAFC'}
        onMouseLeave={e=>e.currentTarget.style.background='transparent'}
        onClick={() => tog(key)}
      >
        <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
          {icon}
          <span style={{fontSize:'13px',color:'#2D3748',fontWeight:400}}>{label}</span>
          {hasCount && (
            <span style={{
              fontSize:'10px',fontWeight:700,borderRadius:'8px',padding:'1px 6px',
              background: count > 0 ? '#22C55E' : '#E2E8F0',
              color: count > 0 ? '#fff' : '#94a3b8',
            }}>{count}</span>
          )}
        </div>
        <Tog sm active={active} onToggle={() => tog(key)}/>
      </div>
    );
  };

  const tabB = (id, label, icon) => (
    <button key={id} onClick={() => setTab(id)} style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',padding:'5px 2px',gap:'2px',borderRadius:'8px',border:'none',cursor:'pointer',background:tab===id?'#EEF2FF':'transparent',transition:'background 0.15s'}}>
      {icon}<span style={{fontSize:'9px',fontWeight:tab===id?700:500,color:tab===id?'#4E61F6':'#94a3b8',fontFamily:'Urbanist'}}>{label}</span>
    </button>
  );

  const roofSegs = si?.roofSegments?.length > 0 ? consolidateRoofSegments(si.roofSegments, lat) : null;
  const rawSegCount = si?.roofSegments?.length ?? 0;

  return (
    <>
      <style>{`.sha-s::-webkit-scrollbar{width:3px}.sha-s::-webkit-scrollbar-track{background:transparent}.sha-s::-webkit-scrollbar-thumb{background:rgba(148,163,184,0.3);border-radius:99px}@keyframes shaSpin{to{transform:rotate(360deg)}}`}</style>
      <div style={{display:'inline-flex',flexDirection:'column',borderRadius:'20px',border:'1px solid #E2E8F0',background:'rgba(255,255,255,0.97)',boxShadow:'0 8px 40px rgba(0,0,0,0.18)',fontFamily:'Urbanist,sans-serif',width:'272px',overflow:'hidden'}}>

        {/* Header */}
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 16px',background:shadingEnabled?'#F8FAFC':'#fff',borderBottom:shadingEnabled?'1px solid #E2E8F0':'none'}}>
          <div style={{display:'flex',alignItems:'center',gap:'10px'}}><SunIcon a={!!shadingEnabled}/><span style={{fontSize:'14px',fontWeight:600,color:'#2D3748'}}>Shading Analysis</span></div>
          <Tog active={!!shadingEnabled} onToggle={() => setShadingEnabled?.(v=>!v)}/>
        </div>

        {shadingEnabled && (
          <div className="sha-s" style={{maxHeight:`${maxH}px`,overflowY:'auto',display:'flex',flexDirection:'column',scrollbarWidth:'thin'}}>

            {/* Summary */}
            <div style={{padding:'14px 14px 10px'}}>
              <div style={{display:'flex',flexDirection:'column',gap:'6px',marginBottom:'10px'}}>
                <div style={{display:'flex',alignItems:'center',gap:'6px'}}><SunIcon a/><span style={{fontSize:'13px',fontWeight:700,color:'#2D3748'}}>Annual Shading Loss</span></div>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                  <span style={{fontSize:'12px',color:'#718096'}}>Loss estimate</span>
                  <span style={{fontSize:'20px',fontWeight:700,color:sts.color,lineHeight:1}}>{shadingLossPct!=null?`${Number(shadingLossPct).toFixed(1)}%`:'—'}</span>
                </div>
                <div style={{width:'100%',height:'6px',background:'#EDF2F7',borderRadius:'99px',overflow:'hidden'}}>
                  <div style={{width:`${Math.min(100,Number(shadingLossPct)??0)}%`,height:'100%',background:`linear-gradient(90deg,#22C55E,${sts.color})`,borderRadius:'99px',transition:'width 0.5s'}}/>
                </div>
              </div>

              {/* 4-metric cards */}
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'6px',marginBottom:'8px'}}>
                <div style={{background:'#FFF5F5',borderRadius:'12px',padding:'9px 11px'}}>
                  <div style={{fontSize:'9px',color:'#718096',marginBottom:'2px',fontWeight:600}}>Energy Loss</div>
                  <div style={{fontSize:'13px',fontWeight:700,color:'#EF4444',lineHeight:1.2}}>
                    {energyLossKwh!=null?`${Math.round(energyLossKwh).toLocaleString()} kWh/yr`:'—'}
                  </div>
                </div>
                <div style={{background:sts.bg,borderRadius:'12px',padding:'9px 11px'}}>
                  <div style={{fontSize:'9px',color:'#718096',marginBottom:'2px',fontWeight:600}}>Status</div>
                  <div style={{fontSize:'13px',fontWeight:700,color:sts.color}}>{sts.label}</div>
                </div>
                <div style={{background:'#FFFBEB',borderRadius:'12px',padding:'9px 11px'}}>
                  <div style={{fontSize:'9px',color:'#718096',marginBottom:'2px',fontWeight:600}}>Est. Production</div>
                  <div style={{fontSize:'13px',fontWeight:700,color:'#F59E0B',lineHeight:1.2}}>
                    {si?.yearlyEnergyKwh!=null?`${si.yearlyEnergyKwh.toLocaleString()} kWh/yr`:'—'}
                  </div>
                </div>
                <div style={{background:'#F0FDF4',borderRadius:'12px',padding:'9px 11px'}}>
                  <div style={{fontSize:'9px',color:'#718096',marginBottom:'2px',fontWeight:600}}>CO₂ Offset</div>
                  <div style={{fontSize:'13px',fontWeight:700,color:'#22C55E',lineHeight:1.2}}>
                    {si?.yearlyCarbon!=null?`${si.yearlyCarbon} t/yr`:'—'}
                  </div>
                </div>
              </div>

              {/* Nearmap Solar badge */}
              {isNM && si && (
                <div style={{marginTop:'4px',background:'#EFF6FF',border:'1px solid #BFDBFE',borderRadius:'10px',padding:'8px 10px',display:'flex',flexDirection:'column',gap:'4px'}}>
                  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                    <div style={{display:'flex',alignItems:'center',gap:'5px'}}>
                      <div style={{width:6,height:6,borderRadius:'50%',background:'#3B82F6'}}/>
                      <span style={{fontSize:'9px',fontWeight:700,color:'#1e40af'}}>Live · Nearmap Solar API</span>
                    </div>
                  </div>
                  <div style={{display:'flex',gap:'5px',flexWrap:'wrap'}}>
                    {si.maxSunHrs   != null && <span style={{fontSize:'9px',color:'#1e40af'}}>☀ {si.maxSunHrs.toLocaleString()} sun hrs/yr</span>}
                    {si.pitchDeg    != null && <span style={{fontSize:'9px',color:'#1e40af'}}>↗ {si.pitchDeg}° pitch</span>}
                    {si.azimuthDeg  != null && <span style={{fontSize:'9px',color:'#1e40af'}}>🧭 {si.azimuthDeg}° ({azBearing(si.azimuthDeg)})</span>}
                    {si.panelCount  != null && <span style={{fontSize:'9px',color:'#1e40af'}}>⚡ {si.panelCount} panels max</span>}
                    {si.roofAreaSqm != null && <span style={{fontSize:'9px',color:'#1e40af'}}>📐 {si.roofAreaSqm} m²</span>}
                    {si.panelW      != null && <span style={{fontSize:'9px',color:'#1e40af'}}>🔋 {si.panelW}W panels</span>}
                    {roofSegs && <span style={{fontSize:'9px',color:'#1e40af'}}>🏠 {roofSegs.length} roof segments</span>}
                  </div>
                </div>
              )}

              {!isGS && !isNM && (
                <div style={{marginTop:'6px',display:'flex',alignItems:'center',gap:'4px'}}>
                  <div style={{width:6,height:6,borderRadius:'50%',background:'#F59E0B',flexShrink:0}}/>
                  <span style={{fontSize:'9px',color:'#94a3b8'}}>Estimated from sun-position model · enable shading for live API data</span>
                </div>
              )}

              {/* Real per-pixel shading badge — upgrades the grid/flux tabs
                  from "estimated" to ray-traced against actual DSM data */}
              {hasRealData && (
                <div style={{marginTop:'6px',background:'#EEF2FF',border:'1px solid #C7D2FE',borderRadius:'10px',padding:'6px 10px',display:'flex',alignItems:'center',gap:'5px'}}>
                  <div style={{width:6,height:6,borderRadius:'50%',background:'#4E61F6',flexShrink:0}}/>
                  <span style={{fontSize:'9px',fontWeight:700,color:'#3730A3'}}>Live · Google Solar Shading Data (ray-traced)</span>
                </div>
              )}
              {dataLayersStatus === 'loading' && (
                <div style={{marginTop:'6px',display:'flex',alignItems:'center',gap:'6px'}}>
                  <div style={{width:10,height:10,borderRadius:'50%',border:'2px solid #C7D2FE',borderTopColor:'#4E61F6',animation:'shaSpin 0.7s linear infinite'}}/>
                  <span style={{fontSize:'9px',color:'#94a3b8'}}>Loading real shading data…</span>
                </div>
              )}
            </div>

            {/* Tabs */}
            <div style={{display:'flex',background:'#F8FAFC',margin:'0 10px 10px',borderRadius:'12px',padding:'3px',gap:'2px'}}>
              {tabB('overview','Overview',<SunIcon a={tab==='overview'}/>)}
              {tabB('grid','12×24',<svg width="12" height="12" viewBox="0 0 12 12" fill="none"><rect x="1" y="1" width="4" height="4" rx="0.5" stroke="#94a3b8" strokeWidth="0.8"/><rect x="7" y="1" width="4" height="4" rx="0.5" stroke="#94a3b8" strokeWidth="0.8"/><rect x="1" y="7" width="4" height="4" rx="0.5" stroke="#94a3b8" strokeWidth="0.8"/><rect x="7" y="7" width="4" height="4" rx="0.5" stroke="#94a3b8" strokeWidth="0.8"/></svg>)}
              {tabB('flux','Flux',<svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 9L5 3L8 7L10 4" stroke="#F59E0B" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/></svg>)}
              {tabB('sunpath','Sun Path',<svg width="12" height="12" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="2.5" stroke="#F59E0B" strokeWidth="0.9"/><path d="M6 1V2M6 10V11M1 6H2M10 6H11" stroke="#F59E0B" strokeWidth="0.9" strokeLinecap="round"/></svg>)}
            </div>

            {tab==='overview' && (
              <div style={{padding:'0 14px 10px',display:'flex',flexDirection:'column',gap:'12px'}}>

                {/* Monthly bars */}
                {(monthlyHrs || grid) && (
                  <div>
                    <div style={{fontSize:'11px',fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'0.4px',marginBottom:'6px'}}>
                      {si?.yearlyEnergyKwh ? 'Monthly Est. Production' : si?.maxSunHrs ? 'Monthly Sunshine Hours' : 'Monthly Sun Access'}
                    </div>
                    <MonthlyBars monthlyHrs={monthlyHrs} yearlyEnergyKwh={si?.yearlyEnergyKwh} grid={grid}/>
                  </div>
                )}

                {/* Time of day slider */}
                <div style={{background:'#EEF2FF',borderRadius:'14px',padding:'12px 14px'}}>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'8px'}}><span style={{fontSize:'12px',fontWeight:600,color:'#45556C'}}>Time of Day</span><span style={{fontSize:'13px',fontWeight:700,color:'#4E61F6'}}>{tLabel}</span></div>
                  <input type="range" min={0} max={100} value={safeTV(shadingTimeValue)} onChange={e=>setShadingTimeValue?.(Number(e.target.value))} style={{width:'100%',accentColor:'#4E61F6',cursor:'pointer',margin:0,display:'block'}}/>
                  <div style={{display:'flex',justifyContent:'space-between',marginTop:'5px'}}>{['6:00 AM','12:00 PM','6:00 PM'].map(t=>(<span key={t} style={{fontSize:'10px',color:'#94a3b8'}}>{t}</span>))}</div>
                </div>

                {/* Roof segments */}
                {roofSegs && (
                  <div>
                    <button onClick={() => setShowSegs(s => !s)} style={{width:'100%',display:'flex',alignItems:'center',justifyContent:'space-between',background:'none',border:'none',cursor:'pointer',padding:'0 0 6px'}}>
                      <span style={{fontSize:'11px',fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'0.4px'}}>Roof Segments ({roofSegs.length}{rawSegCount>roofSegs.length?` from ${rawSegCount}`:''})</span>
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{transform:showSegs?'rotate(180deg)':'none',transition:'transform 0.2s'}}><path d="M2 4L6 8L10 4" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round"/></svg>
                    </button>
                    {showSegs && (
                      <div style={{background:'#F8FAFC',borderRadius:'10px',padding:'4px 8px'}}>
                        {roofSegs.map((seg, i) => <SegmentRow key={i} seg={seg} idx={i}/>)}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {tab==='grid' && (<div style={{padding:'0 14px 12px'}}>
              <div style={{fontSize:'11px',fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'0.4px',marginBottom:'8px'}}>Hourly Sun Access (12×24)</div>
              {grid ? (<><GridViz grid={grid} sel={sel} onCell={(m,h,v)=>{setSel({m,h,v});onSunRaySelect?.(m,h);}}/>
                {sel && <div style={{marginTop:'8px',background:'#EEF2FF',padding:'8px 12px',borderRadius:'10px'}}><div style={{fontSize:'11px',fontWeight:600,color:'#4E61F6'}}>{MONTHS[sel.m]}, {sel.h}:00 — {sel.v}% sun</div><div style={{fontSize:'10px',color:'#94a3b8',marginTop:'2px'}}>{sel.v===0?'Sun below horizon':sel.v<30?'Heavy shading':sel.v<60?'Partial shading':sel.v<85?'Light shading':'Full sun'}</div></div>}
              </>) : <div style={{textAlign:'center',padding:'24px',color:'#94a3b8',fontSize:'11px'}}>Computing…</div>}
            </div>)}

            {tab==='flux' && (<div style={{padding:'0 14px 12px'}}>
              <div style={{fontSize:'11px',fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'0.4px',marginBottom:'8px'}}>Solar Flux Map</div>
              <canvas ref={cRef} style={{width:'100%',height:'140px',borderRadius:'10px',imageRendering:'pixelated',display:'block',background:'#1e293b'}}/>
              <div style={{display:'flex',alignItems:'center',gap:'6px',marginTop:'6px'}}><span style={{fontSize:'8px',color:'#94a3b8'}}>Low</span><div style={{flex:1,height:'5px',borderRadius:'3px',background:'linear-gradient(to right,#3B82F6,#06B6D4,#10B981,#F59E0B,#EF4444)'}}/><span style={{fontSize:'8px',color:'#94a3b8'}}>High</span></div>
              {flux && <div style={{display:'flex',justifyContent:'space-between',marginTop:'3px'}}><span style={{fontSize:'8px',color:'#94a3b8'}}>{flux.min} kWh/m²</span><span style={{fontSize:'8px',color:'#94a3b8',fontWeight:600}}>Annual Irradiance</span><span style={{fontSize:'8px',color:'#94a3b8'}}>{flux.max} kWh/m²</span></div>}
              {hasRealData ? (
                <div style={{marginTop:'8px',background:'#EEF2FF',padding:'8px 10px',borderRadius:'8px'}}>
                  <div style={{fontSize:'10px',color:'#3730A3',fontWeight:600}}>✓ Real per-pixel irradiance</div>
                  <div style={{fontSize:'9px',color:'#4E61F6',marginTop:'2px'}}>Ray-traced against actual DSM/tree/building data via Google Solar API.</div>
                </div>
              ) : (isNM || isGS) && si?.maxSunHrs ? (
                <div style={{marginTop:'8px',background:isNM?'#EFF6FF':'#F0FDF4',padding:'8px 10px',borderRadius:'8px'}}>
                  <div style={{fontSize:'10px',color:isNM?'#1e40af':'#166534',fontWeight:600}}>✓ Calibrated to {isNM?'Nearmap Solar':'Google Solar'} data</div>
                  <div style={{fontSize:'9px',color:isNM?'#3B82F6':'#4ADE80',marginTop:'2px'}}>Max irradiance based on {si.maxSunHrs.toLocaleString()} real sun hours/yr at this site.</div>
                </div>
              ) : (
                <div style={{marginTop:'8px',background:'#FFFBEB',padding:'8px 10px',borderRadius:'8px'}}>
                  <div style={{fontSize:'10px',color:'#92400E',fontWeight:600}}>ℹ Synthetic flux model</div>
                  <div style={{fontSize:'9px',color:'#B45309',marginTop:'2px'}}>Based on lat/pitch/azimuth. Enable shading analysis for live solar data.</div>
                </div>
              )}
            </div>)}

            {tab==='sunpath' && (<div style={{padding:'0 14px 12px'}}>
              <div style={{fontSize:'11px',fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'0.4px',marginBottom:'8px'}}>Sun Path Diagram</div>
              <div style={{display:'flex',justifyContent:'center'}}><SunPath lat={lat} lng={lng} tv={shadingTimeValue}/></div>
              <div style={{background:'#EEF2FF',borderRadius:'12px',padding:'10px 12px',marginTop:'10px'}}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'6px'}}><span style={{fontSize:'11px',fontWeight:600,color:'#45556C'}}>Time</span><span style={{fontSize:'12px',fontWeight:700,color:'#4E61F6'}}>{tLabel}</span></div>
                <input type="range" min={0} max={100} value={safeTV(shadingTimeValue)} onChange={e=>setShadingTimeValue?.(Number(e.target.value))} style={{width:'100%',accentColor:'#4E61F6',cursor:'pointer',margin:0,display:'block'}}/>
                <div style={{display:'flex',justifyContent:'space-between',marginTop:'4px'}}>{['Dawn','Noon','Dusk'].map(t=>(<span key={t} style={{fontSize:'9px',color:'#94a3b8'}}>{t}</span>))}</div>
              </div>
              {(()=>{const s=safeTV(shadingTimeValue),m=Math.round((s/100)*720),h=6+Math.floor(m/60),mn=m%60;const d=new Date();d.setHours(h,mn,0,0);const sun=getSunPosition(lat,lng,d);return(<div style={{display:'flex',gap:'6px',marginTop:'8px'}}>{[{l:'Altitude',v:`${Math.max(0,sun.altitude).toFixed(1)}°`,c:'#F59E0B',bg:'#FFFBEB'},{l:'Azimuth',v:`${sun.azimuth.toFixed(0)}°`,c:'#4E61F6',bg:'#EEF2FF'},{l:'Status',v:sun.isDay?'Day':'Night',c:sun.isDay?'#22C55E':'#94a3b8',bg:sun.isDay?'#F0FDF4':'#F8FAFC'}].map(x=>(<div key={x.l} style={{flex:1,background:x.bg,borderRadius:'10px',padding:'8px'}}><div style={{fontSize:'9px',color:'#718096',marginBottom:'2px'}}>{x.l}</div><div style={{fontSize:'13px',fontWeight:700,color:x.c}}>{x.v}</div></div>))}</div>);})()}
            </div>)}

            <div style={{height:'1px',background:'#E2E8F0'}}/>

            {/* Visibility toggles */}
            <div style={{padding:'8px 0'}}>
              <div style={{fontSize:'10px',fontWeight:700,color:'#94a3b8',textTransform:'uppercase',letterSpacing:'0.5px',padding:'4px 14px 6px'}}>Visibility</div>
              {togRow('trees',       'Show Trees',      <TreeI/>, treeCount)}

              {/* Tree shadow height control — shown when trees are visible */}
              {togVal('trees') && treeCount > 0 && (
                <div style={{padding:'8px 14px 10px',background:'#F0FDF4',borderBottom:'1px solid #E8F5E9'}}>
                  <div style={{display:'flex',alignItems:'center',gap:'6px',marginBottom:'6px'}}>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 10V5" stroke="#22C55E" strokeWidth="1" strokeLinecap="round"/><path d="M4 8C3.2 7.4 2.5 6.4 2.5 5C2.5 2.8 4.1 0.5 6 0.5C7.9 0.5 9.5 2.8 9.5 5C9.5 6.4 8.8 7.4 8 8" stroke="#22C55E" strokeWidth="1" strokeLinecap="round"/><path d="M4 10.5H8" stroke="#22C55E" strokeWidth="1" strokeLinecap="round"/></svg>
                    <span style={{fontSize:'11px',fontWeight:600,color:'#166534'}}>Shadow Height</span>
                    <span style={{marginLeft:'auto',fontSize:'13px',fontWeight:700,color:'#22C55E'}}>{treeHeightM}m</span>
                  </div>
                  <input type="range" min={3} max={25} step={1}
                    value={treeHeightM}
                    onChange={e => setTreeHeightM?.(Number(e.target.value))}
                    style={{width:'100%',accentColor:'#22C55E',cursor:'pointer',margin:0,display:'block'}}
                  />
                  <div style={{display:'flex',justifyContent:'space-between',marginTop:'3px'}}>
                    <span style={{fontSize:'9px',color:'#94a3b8'}}>3m shrub</span>
                    <span style={{fontSize:'9px',color:'#94a3b8'}}>25m tall</span>
                  </div>
                  {shadingEnabled && (
                    <div style={{marginTop:'6px',display:'flex',alignItems:'center',gap:'5px',background:'rgba(34,197,94,0.08)',borderRadius:'6px',padding:'4px 7px'}}>
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><circle cx="5" cy="5" r="3.5" stroke="#22C55E" strokeWidth="1"/><path d="M5 1.5V2.5M5 7.5V8.5M1.5 5H2.5M7.5 5H8.5" stroke="#22C55E" strokeWidth="1" strokeLinecap="round"/></svg>
                      <span style={{fontSize:'9px',color:'#22C55E',fontWeight:600}}>Real-time shadow active</span>
                    </div>
                  )}
                </div>
              )}

              {togRow('objects',     'Show Objects',    <ObjI/>,  obstCount)}
              {togRow('heatmap',     'Heatmap Overlay', <HeatI/>)}
              {togRow('divideRoof',  'Divide Roof',     <DivideI/>)}
            </div>
            <div style={{height:'6px'}}/>
          </div>
        )}
      </div>
    </>
  );
};

export default ShadingAnalysis;
