import React, { useState, useRef, useEffect, useCallback } from 'react';
import L from 'leaflet';
import { useTrimmer } from './Treetrimmer';
import { detectRoofOutline } from '../utils/googleSolarDataLayers';

// ─────────────────────────────────────────────────────────────────────────────
// TREE LABEL POPUP
// ─────────────────────────────────────────────────────────────────────────────
const showTreeLabelPopup = (map, latlng, onConfirm) => {
  const id=`ti-${Date.now()}`;
  const mk=L.marker(latlng,{icon:L.divIcon({className:'',html:`
    <div style="background:#fff;border:2px solid #00C950;border-radius:10px;padding:8px 12px;
      box-shadow:0 4px 20px rgba(0,0,0,0.18);display:flex;flex-direction:column;
      align-items:center;gap:6px;font-family:'Urbanist',sans-serif;
      transform:translate(-50%,-115%);min-width:154px;">
      <span style="font-size:10px;font-weight:700;color:#00A63E;text-transform:uppercase;">Label Tree</span>
      <input id="${id}" type="text" placeholder="e.g. Oak…"
        style="width:126px;border:1px solid #00C950;border-radius:6px;padding:5px 8px;
        font-size:12px;outline:none;color:#2D3748;box-sizing:border-box;"/>
      <div style="display:flex;gap:6px;">
        <button id="${id}-ok" style="background:#00A63E;color:#fff;border:none;border-radius:6px;padding:4px 14px;font-size:11px;font-weight:700;cursor:pointer;">Add</button>
        <button id="${id}-skip" style="background:#F1F5F9;color:#2D3748;border:none;border-radius:6px;padding:4px 10px;font-size:11px;cursor:pointer;">Skip</button>
      </div>
    </div>`,iconAnchor:[0,0],iconSize:[0,0]}),interactive:true,zIndexOffset:3500}).addTo(map);
  setTimeout(()=>{
    const inp=document.getElementById(id); if(!inp)return;
    inp.focus();
    const done=v=>{map.removeLayer(mk);onConfirm(v);};
    document.getElementById(`${id}-ok`)?.addEventListener('click',()=>done(inp.value.trim()));
    document.getElementById(`${id}-skip`)?.addEventListener('click',()=>done(''));
    inp.addEventListener('keydown',e=>{if(e.key==='Enter')done(inp.value.trim());if(e.key==='Escape')done('');});
  },80);
};

// ─────────────────────────────────────────────────────────────────────────────
// OBSTRUCTION HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const metreDist=(a,b)=>{const R=6371000,dLat=((b.lat-a.lat)*Math.PI)/180,dLng=((b.lng-a.lng)*Math.PI)/180,chord=Math.sin(dLat/2)**2+Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(dLng/2)**2;return R*2*Math.atan2(Math.sqrt(chord),Math.sqrt(1-chord));};
const midpoint=(a,b)=>({lat:(a.lat+b.lat)/2,lng:(a.lng+b.lng)/2});
const fmtM=m=>m>=1?`${m.toFixed(2)} m`:`${(m*100).toFixed(1)} cm`;
const makeEdgeIcon=text=>L.divIcon({className:'',html:`<div style="background:#1e293b;color:#fff;font-size:10px;font-weight:700;font-family:'Urbanist',sans-serif;padding:2px 7px;border-radius:6px;border:1.5px solid #22C55E;white-space:nowrap;pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,0.35);transform:translate(-50%,-50%);">${text}</div>`,iconAnchor:[0,0],iconSize:[0,0]});

const attachRectEdges=(map,layer)=>{const ring=layer.getLatLngs()[0];if(!ring||ring.length<2)return;const markers=[];for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];const m=L.marker([midpoint(a,b).lat,midpoint(a,b).lng],{icon:makeEdgeIcon(fmtM(metreDist(a,b))),interactive:false,zIndexOffset:2000});m._isRectangleEdgeLabel=true;m.addTo(map);markers.push(m);}layer._rectangleEdgeMarkers=markers;};

const attachObsLabel=(map,layer,text)=>{if(layer._obstructionCentreLabel){try{map.removeLayer(layer._obstructionCentreLabel);}catch(_){}layer._obstructionCentreLabel=null;}if(!layer.getBounds)return;const center=layer.getBounds().getCenter();const mk=L.marker([center.lat,center.lng],{icon:L.divIcon({className:'',html:`<div style="background:rgba(239,68,68,0.92);color:#fff;font-size:11px;font-weight:700;font-family:'Urbanist',sans-serif;padding:3px 10px;border-radius:8px;border:1.5px solid rgba(255,255,255,0.35);white-space:nowrap;pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,0.30);transform:translate(-50%,-50%);letter-spacing:0.3px;">${text||'Obstruction'}</div>`,iconAnchor:[0,0],iconSize:[0,0]}),interactive:false,zIndexOffset:2500});mk._isObstructionLabel=true;mk.addTo(map);layer._obstructionCentreLabel=mk;};

const attachRotateHandle=(map,layer)=>{if(!layer.getBounds)return;const mkIcon=(active)=>L.divIcon({className:'',html:`<div style="width:26px;height:26px;border-radius:50%;background:${active?'#4E61F6':'#FFFFFF'};border:2px solid #4E61F6;box-shadow:0 2px 10px rgba(78,97,246,0.45);display:flex;align-items:center;justify-content:center;cursor:${active?'grabbing':'grab'};"><svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 7C2 9.76142 4.23858 12 7 12C9.76142 12 12 9.76142 12 7C12 4.23858 9.76142 2 7 2" stroke="${active?'#FFFFFF':'#4E61F6'}" strokeWidth="1.5" strokeLinecap="round"/><path d="M7 2L5.2 4.1M7 2L9.4 3.5" stroke="${active?'#FFFFFF':'#4E61F6'}" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></div>`,iconSize:[26,26],iconAnchor:[13,13]});const ne=layer.getBounds().getNorthEast();const iv=layer.getLatLngs()[0];let hi=0,md=Infinity;iv.forEach((pt,i)=>{const d=(pt.lat-ne.lat)**2+(pt.lng-ne.lng)**2;if(d<md){md=d;hi=i;}});const getPos=()=>layer.getLatLngs()[0][hi];const handle=L.marker(getPos(),{icon:mkIcon(false),interactive:true,zIndexOffset:3500}).addTo(map);handle._isRotateHandle=true;layer._rotateHandle=handle;const getAngle=(center,pt)=>{const cL=Math.cos(center.lat*Math.PI/180);return Math.atan2((pt.lng-center.lng)*cL,pt.lat-center.lat);};const rotatePt=(pt,center,ad)=>{const cL=Math.cos(center.lat*Math.PI/180);const dy=pt.lat-center.lat,dx=(pt.lng-center.lng)*cL;return L.latLng(center.lat+dy*Math.cos(ad)-dx*Math.sin(ad),center.lng+(dy*Math.sin(ad)+dx*Math.cos(ad))/cL);};setTimeout(()=>{const el=handle.getElement();if(!el)return;el.style.touchAction='none';el.addEventListener('pointerdown',(e)=>{e.stopPropagation();e.preventDefault();const origPts=layer.getLatLngs()[0].map(p=>L.latLng(p.lat,p.lng));const center=L.latLng(origPts.reduce((s,p)=>s+p.lat,0)/origPts.length,origPts.reduce((s,p)=>s+p.lng,0)/origPts.length);const mapEl=map.getContainer(),r0=mapEl.getBoundingClientRect();const startAngle=getAngle(center,map.containerPointToLatLng(L.point(e.clientX-r0.left,e.clientY-r0.top)));handle.setIcon(mkIcon(true));map.dragging.disable();mapEl.style.cursor='grabbing';el.setPointerCapture(e.pointerId);const onMove=(ev)=>{const r=mapEl.getBoundingClientRect();const curPt=map.containerPointToLatLng(L.point(ev.clientX-r.left,ev.clientY-r.top));const delta=getAngle(center,curPt)-startAngle;layer.setLatLngs([origPts.map(p=>rotatePt(p,center,delta))]);layer.redraw?.();if(layer._obstructionCentreLabel){const nc=layer.getBounds().getCenter();layer._obstructionCentreLabel.setLatLng([nc.lat,nc.lng]);}handle.setLatLng(getPos());};const onUp=(ev)=>{handle.setIcon(mkIcon(false));map.dragging.enable();mapEl.style.cursor='';el.releasePointerCapture(ev.pointerId);el.removeEventListener('pointermove',onMove);el.removeEventListener('pointerup',onUp);(layer._rectangleEdgeMarkers??[]).forEach(m=>{try{map.removeLayer(m);}catch(_){}});layer._rectangleEdgeMarkers=[];attachRectEdges(map,layer);handle.setLatLng(getPos());};el.addEventListener('pointermove',onMove,{passive:true});el.addEventListener('pointerup',onUp);},{passive:false});},60);return handle;};

const showObsInput=(map,layer,onConfirm)=>{if(!layer.getBounds)return;const center=layer.getBounds().getCenter();const id=`oi-${Date.now()}`;const mk=L.marker([center.lat,center.lng],{icon:L.divIcon({className:'',html:`<div style="background:#fff;border:2px solid #EF4444;border-radius:10px;padding:8px 12px;box-shadow:0 4px 20px rgba(0,0,0,0.20);display:flex;flex-direction:column;align-items:center;gap:6px;font-family:'Urbanist',sans-serif;transform:translate(-50%,-115%);min-width:164px;"><span style="font-size:10px;font-weight:700;color:#EF4444;text-transform:uppercase;">Label Obstruction</span><input id="${id}" type="text" placeholder="e.g. Chimney…" style="width:136px;border:1px solid #EF4444;border-radius:6px;padding:5px 8px;font-size:12px;outline:none;color:#2D3748;box-sizing:border-box;"/><div style="display:flex;gap:6px;"><button id="${id}-ok" style="background:#EF4444;color:#fff;border:none;border-radius:6px;padding:4px 14px;font-size:11px;font-weight:700;cursor:pointer;">Add</button><button id="${id}-skip" style="background:#F1F5F9;color:#2D3748;border:none;border-radius:6px;padding:4px 10px;font-size:11px;cursor:pointer;">Skip</button></div></div>`,iconAnchor:[0,0],iconSize:[0,0]}),interactive:true,zIndexOffset:3000}).addTo(map);mk._isObstructionLabel=true;setTimeout(()=>{const inp=document.getElementById(id);if(!inp)return;inp.focus();const done=v=>{map.removeLayer(mk);attachObsLabel(map,layer,v);onConfirm(v);};document.getElementById(`${id}-ok`)?.addEventListener('click',()=>done(inp.value.trim()));document.getElementById(`${id}-skip`)?.addEventListener('click',()=>done(''));inp.addEventListener('keydown',e=>{if(e.key==='Enter')done(inp.value.trim());if(e.key==='Escape')done('');});},80);};

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
const AdvancedOption = ({
  advancedOpen = false, activeMap, nearmapApiKey, googleSolarApiKey,
  confirmedLat = null, confirmedLng = null,
  onRestartDesign, onRecalculate,
  onObstructionAdded, onTreeAdded, onTreeRemoved, onTrimAdded,
  onRegisterCancelTrimmer, onPushUndoHistory,
  setShadingEnabled, setShadingToggles,
  showDuplicateProject = false, onDuplicateProject,
}) => {
  const [hovered,           setHovered]           = useState(null);
  const [maxHeight,         setMaxHeight]          = useState(600);
  const [activeItem,        setActiveItem]         = useState(null);
  const [detecting,         setDetecting]          = useState(false);
  const [detectMsg,         setDetectMsg]          = useState(null); // {text, ok}

  const isTypingRef         = useRef(false);
  const containerRef        = useRef(null);
  const detectMsgTimer      = useRef(null);

  const deleteTrimRef = useRef(null);
  const trimAddedHandler = useCallback((id, lbl) => {
    onTrimAdded?.(id, lbl);
    onPushUndoHistory?.({type:'fn', undo:()=>deleteTrimRef.current?.(id)});
  }, [onTrimAdded, onPushUndoHistory]);

  const { startTrimmer, cancelTrimmer, deleteTrim, trimZones } =
    useTrimmer(activeMap, nearmapApiKey, trimAddedHandler, onTreeRemoved);
  deleteTrimRef.current = deleteTrim;

  useEffect(() => { onRegisterCancelTrimmer?.(cancelTrimmer); }, [cancelTrimmer, onRegisterCancelTrimmer]);

  useEffect(() => () => clearTimeout(detectMsgTimer.current), []);

  useEffect(() => {
    const onIn  = e => { if(['INPUT','TEXTAREA'].includes(e.target.tagName)||e.target.isContentEditable) isTypingRef.current=true; };
    const onOut = e => { if(['INPUT','TEXTAREA'].includes(e.target.tagName)||e.target.isContentEditable) isTypingRef.current=false; };
    document.addEventListener('focusin',onIn); document.addEventListener('focusout',onOut);
    return()=>{document.removeEventListener('focusin',onIn);document.removeEventListener('focusout',onOut);};
  }, []);

  useEffect(() => {
    const calc = () => setMaxHeight(Math.max(400, window.innerHeight - 160 - 89 - 77));
    calc(); window.addEventListener('resize',calc); return()=>window.removeEventListener('resize',calc);
  }, []);

  useEffect(() => {
    if(!activeMap)return;
    const onC=e=>{if(e.shape==='Rectangle'&&!e.layer?._isObstruction)attachRectEdges(activeMap,e.layer);};
    activeMap.on('pm:create',onC); return()=>activeMap.off('pm:create',onC);
  }, [activeMap]);

  // ── Other drawing actions ─────────────────────────────────────────────────
  const placeTree = useCallback(() => {
    if(!activeMap)return;
    activeMap.pm.disableDraw(); cancelTrimmer(); setActiveItem('tree');
    activeMap.getContainer().style.cursor='crosshair';
    const onClick=e=>{activeMap.off('click',onClick);activeMap.getContainer().style.cursor='';const treeId=`tree_${Date.now()}_${Math.random().toString(36).slice(2)}`;showTreeLabelPopup(activeMap,e.latlng,label=>{onTreeAdded?.(treeId,label,e.latlng);onPushUndoHistory?.({type:'fn',undo:()=>onTreeRemoved?.(treeId)});
      // Show this tree's shadow immediately instead of requiring the user to
      // separately open the Shading panel and turn it on.
      setShadingEnabled?.(true);setShadingToggles?.(prev=>({...(prev||{}),trees:true}));
    });setActiveItem(null);};
    activeMap.on('click',onClick);
    const onKey=e=>{if(e.key==='Escape'){activeMap.off('click',onClick);activeMap.getContainer().style.cursor='';document.removeEventListener('keydown',onKey);setActiveItem(null);}};
    document.addEventListener('keydown',onKey);
  }, [activeMap, cancelTrimmer, onTreeAdded, onTreeRemoved, onPushUndoHistory, setShadingEnabled, setShadingToggles]);

  const drawObstruction = useCallback(() => {
    if(!activeMap?.pm)return;
    activeMap.pm.disableDraw(); cancelTrimmer(); setActiveItem('obstruction');
    const onC=e=>{if(e.shape!=='Polygon')return;activeMap.off('pm:create',onC);e.layer._isObstruction=true;attachRectEdges(activeMap,e.layer);showObsInput(activeMap,e.layer,label=>{e.layer._obstructionLabel=label;onObstructionAdded?.(L.stamp(e.layer),label);attachRotateHandle(activeMap,e.layer);});};
    activeMap.on('pm:create',onC);
    activeMap.pm.enableDraw('Polygon',{pathOptions:{color:'#EF4444',fillColor:'#EF4444',fillOpacity:0.30,weight:2,dashArray:'4 2'}});
  }, [activeMap, cancelTrimmer, onObstructionAdded]);

  const draw = useCallback((type,itemId)=>{
    if(!activeMap?.pm)return;
    activeMap.pm.disableDraw(); cancelTrimmer(); setActiveItem(itemId);
    if(type==='Rectangle')activeMap.pm.enableDraw('Rectangle',{pathOptions:{color:'#22C55E',fillColor:'#22C55E',fillOpacity:0.15,weight:2}});
    else if(type==='Circle')activeMap.pm.enableDraw('Circle',{pathOptions:{color:'#22C55E',fillColor:'#22C55E',fillOpacity:0.15,weight:2}});
    else activeMap.pm.enableDraw(type);
  }, [activeMap, cancelTrimmer]);

  const handleAnnotation = useCallback(()=>{if(!activeMap?.pm)return;activeMap.pm.disableDraw();cancelTrimmer();activeMap.pm.enableDraw('Text');setActiveItem('annotation');},[activeMap,cancelTrimmer]);
  const handleTrimmer    = useCallback(()=>{if(!activeMap)return;try{activeMap.pm.disableDraw();}catch(_){}setActiveItem('trimmer');startTrimmer();},[activeMap,startTrimmer]);

  // Keyboard shortcuts
  useEffect(()=>{
    if(!advancedOpen)return;
    const onKey=e=>{
      if(isTypingRef.current)return;
      switch(e.key.toLowerCase()){
        case 'n':handleAnnotation();break;
        case 'c':draw('Circle','circle');break;
        case 'm':draw('Marker','marker');break;
        case 's':draw('Rectangle','rectangle');break;
        case 'i':handleTrimmer();break;
        case 'o':drawObstruction();break;
        case 't':placeTree();break;
      }
    };
    window.addEventListener('keydown',onKey);
    return()=>window.removeEventListener('keydown',onKey);
  },[advancedOpen,draw,handleAnnotation,drawObstruction,placeTree,handleTrimmer]);

  if (!advancedOpen) return null;

  // ── Styles ─────────────────────────────────────────────────────────────────
  const panelStyle={position:'absolute',top:'50px',left:'0px',display:'flex',width:'256px',maxHeight:`${maxHeight}px`,padding:'5px',flexDirection:'column',alignItems:'flex-start',borderRadius:'20px',border:'1px solid #E2E8F0',background:'rgba(255,255,255,0.97)',boxShadow:'0 25px 50px -12px rgba(0,0,0,0.25)',overflowY:'auto',fontFamily:'Urbanist,sans-serif',boxSizing:'border-box',zIndex:1200,scrollbarWidth:'thin',scrollbarColor:'rgba(148,163,184,0.2) transparent'};
  const sl={fontSize:'10px',fontWeight:700,color:'#90A1B9',textTransform:'uppercase',letterSpacing:'0.5px',lineHeight:'15px',margin:'10px 0 4px 10px',flexShrink:0};
  const gi=id=>({display:'flex',alignItems:'center',gap:'10px',padding:'7px 10px',borderRadius:'8px',cursor:'pointer',fontSize:'12px',fontWeight:500,lineHeight:'16px',color:'#2D3748',marginBottom:'1px',width:'100%',boxSizing:'border-box',background:activeItem===id?'#D4D4D4':hovered===id?'#E6E6E6':'transparent',transition:'background 0.12s',flexShrink:0});
  const gs=id=>({display:'flex',minWidth:'18px',padding:'0 5px',justifyContent:'center',alignItems:'center',borderRadius:'4px',height:'16px',background:activeItem===id?'#2B7FFF':'#FFF',border:activeItem===id?'1px solid #2B7FFF':'1px solid #E2E8F0',color:activeItem===id?'#fff':'#62748E',fontSize:'10px',fontWeight:700,lineHeight:'14px',marginLeft:'auto',flexShrink:0});
  const divider={margin:'6px 10px',borderBottom:'1px solid #f1f5f9',width:'calc(100% - 20px)',flexShrink:0};

  const Item=({id,icon,label,shortcut,onClick,badge})=>(
    <div style={gi(id)} onMouseEnter={()=>setHovered(id)} onMouseLeave={()=>setHovered(null)} onClick={onClick}>
      {icon}<span style={{flex:1}}>{label}</span>
      {badge>0&&<span style={{background:'#22C55E',color:'#fff',fontSize:'9px',fontWeight:700,borderRadius:'8px',padding:'1px 6px',marginRight:'4px'}}>{badge}</span>}
      {shortcut&&<span style={gs(id)}>{shortcut}</span>}
    </div>
  );

  const doRestart=()=>{if(activeMap){const tr=[];activeMap.eachLayer(l=>{if(l._isObstructionLabel||l._isRectangleEdgeLabel||l._isTreeMarker||l._isRotateHandle){tr.push(l);return;}l._obstructionEdgeMarkers?.forEach(m=>tr.push(m));l._rectangleEdgeMarkers?.forEach(m=>tr.push(m));if((l instanceof L.Polyline||l instanceof L.Polygon||l instanceof L.Circle||l instanceof L.Marker)&&!l._url&&!l._isObstructionLabel&&!l._isRectangleEdgeLabel&&!l._isTreeMarker)tr.push(l);});tr.forEach(l=>{try{activeMap.removeLayer(l);}catch(_){}});activeMap.pm?.disableDraw();activeMap.getContainer().style.cursor='';cancelTrimmer();}setActiveItem(null);onRestartDesign?.();};

  const showDetectMsg=(text,ok)=>{
    setDetectMsg({text,ok});
    clearTimeout(detectMsgTimer.current);
    detectMsgTimer.current=setTimeout(()=>setDetectMsg(null),3200);
  };

  // Traces the Google Solar API roof mask into a polygon and injects it onto
  // the map exactly like a hand-drawn one (see BottomToolbar.jsx's identical
  // programmatic-layer + pm:create pattern for continuous-line drawing) —
  // MeasurementEngine's real onCreate/finishArea handlers are bound to the
  // pm:create MAP EVENT, not Geoman's internal draw state, so this drives
  // the exact same styling/edge-labels/rotate-handle/area-calc path a
  // hand-drawn polygon takes with zero changes needed there.
  const handleDetectRoof=async()=>{
    if(!activeMap||confirmedLat==null||confirmedLng==null||!googleSolarApiKey||detecting)return;
    setActiveItem('detectRoof');
    setDetecting(true);
    try{
      const latlngs=await detectRoofOutline(confirmedLat,confirmedLng,googleSolarApiKey);
      if(!latlngs){showDetectMsg('No roof detected here — try drawing manually.',false);return;}
      // Replace any existing roof outline (obstructions/trees are untouched).
      const existing=[];
      activeMap.eachLayer(l=>{if(l._isDrawnPoly)existing.push(l);});
      existing.forEach(l=>{
        if(l._rotateHandle){try{activeMap.removeLayer(l._rotateHandle);}catch(_){}}
        try{activeMap.removeLayer(l);}catch(_){}
      });
      const layer=L.polygon(latlngs).addTo(activeMap);
      activeMap.fire('pm:create',{layer,shape:'Polygon',noAutoRestart:true});
      showDetectMsg('Roof outline detected — fine-tune it if needed.',true);
    }catch(_){
      showDetectMsg('Roof detection failed — try drawing manually.',false);
    }finally{
      setDetecting(false);
      setActiveItem(null);
    }
  };

  const handleDuplicateProject=()=>{
    setActiveItem('duplicateProject');
    onDuplicateProject?.();
    showDetectMsg('New design created — switch designs from the Designs tab.',true);
    setActiveItem(null);
  };

  // SVG Icons
  const TrimIcon=()=>(<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="4.5" cy="11.5" r="2" stroke="#00A63E" strokeWidth="1.1"/><circle cx="4.5" cy="4.5" r="2" stroke="#00A63E" strokeWidth="1.1"/><path d="M6.5 10.5L13.5 4" stroke="#00A63E" strokeLinecap="round" strokeWidth="1.1"/><path d="M6.5 5.5L13.5 12" stroke="#00A63E" strokeLinecap="round" strokeWidth="1.1"/><path d="M9 7.5L10.5 8.5" stroke="#00A63E" strokeLinecap="round" strokeWidth="1.3"/></svg>);
  const TreeMenuIcon=()=>(<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="5.8" fill="#1a421c"/><circle cx="6.5" cy="6.2" r="2.6" fill="#2d6b28" opacity="0.95"/><circle cx="9.5" cy="6.8" r="2.1" fill="#286024" opacity="0.90"/><circle cx="7.8" cy="9.8" r="2.0" fill="#235820" opacity="0.88"/><circle cx="5.8" cy="9.0" r="1.5" fill="#316e2c" opacity="0.82"/><circle cx="5.6" cy="6.0" r="1.2" fill="rgba(88,168,58,0.75)"/><circle cx="10.0" cy="5.8" r="0.9" fill="rgba(75,155,52,0.6)"/></svg>);
  const ObsIcon=()=>(<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3.9987 2.66634C3.9987 3.40272 3.40174 3.99967 2.66536 3.99967C1.92898 3.99967 1.33203 3.40272 1.33203 2.66634C1.33203 1.92996 1.92898 1.33301 2.66536 1.33301C3.40174 1.33301 3.9987 1.92996 3.9987 2.66634Z" stroke="#FB2C36"/><path d="M14.6667 2.66634C14.6667 3.40272 14.0697 3.99967 13.3333 3.99967C12.5969 3.99967 12 3.40272 12 2.66634C12 1.92996 12.5969 1.33301 13.3333 1.33301C14.0697 1.33301 14.6667 1.92996 14.6667 2.66634Z" stroke="#FB2C36"/><path d="M14.6667 13.3333C14.6667 14.0697 14.0697 14.6667 13.3333 14.6667C12.5969 14.6667 12 14.0697 12 13.3333C12 12.5969 12.5969 12 13.3333 12C14.0697 12 14.6667 12.5969 14.6667 13.3333Z" stroke="#FB2C36"/><path d="M3.9987 13.3333C3.9987 14.0697 3.40174 14.6667 2.66536 14.6667C1.92898 14.6667 1.33203 14.0697 1.33203 13.3333C1.33203 12.5969 1.92898 12 2.66536 12C3.4037 12 3.9987 12.5969 3.9987 13.3333Z" stroke="#FB2C36"/><path d="M13.3346 4.00033V12.0003M12.0013 13.3337H4.0013M12.0013 2.66699H4.0013M2.66797 4.00033V12.0003" stroke="#FB2C36" strokeLinecap="round" strokeLinejoin="round"/></svg>);
  const ScanIcon=()=>(<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 5.333V3.333C2 2.597 2.597 2 3.333 2H5.333" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/><path d="M10.667 2H12.667C13.403 2 14 2.597 14 3.333V5.333" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/><path d="M14 10.667V12.667C14 13.403 13.403 14 12.667 14H10.667" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/><path d="M5.333 14H3.333C2.597 14 2 13.403 2 12.667V10.667" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/><path d="M4.667 8H11.333M8 6L5.5 8L8 10" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/></svg>);
  const SpinIcon=()=>(<svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{animation:'advSpin 0.8s linear infinite'}}><circle cx="8" cy="8" r="6" stroke="#CBD5E1" strokeWidth="1.6"/><path d="M14 8A6 6 0 0 0 8 2" stroke="#2D3748" strokeWidth="1.6" strokeLinecap="round"/></svg>);
  const DuplicateIcon=()=>(<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="6" y="6" width="8" height="8" rx="1.5" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/><path d="M10 6V3.5C10 2.672 9.328 2 8.5 2H3.5C2.672 2 2 2.672 2 3.5V8.5C2 9.328 2.672 10 3.5 10H6" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/></svg>);

  return (
    <>
      <style>{`
        .adv-scroll::-webkit-scrollbar{width:2px}
        .adv-scroll::-webkit-scrollbar-track{background:transparent}
        .adv-scroll::-webkit-scrollbar-thumb{background:rgba(148,163,184,0.25);border-radius:99px}
        @keyframes advSpin{to{transform:rotate(360deg)}}
      `}</style>

      <div ref={containerRef} className="adv-scroll" style={panelStyle}>

        <div style={sl}>Tools</div>

        <Item id="trimmer" label="Tree Trimmer" shortcut="I" badge={trimZones.length} onClick={handleTrimmer} icon={<TrimIcon/>}/>
        <Item id="obstruction" label="Obstruction" shortcut="O" onClick={drawObstruction} icon={<ObsIcon/>}/>
        <Item id="tree" label="Tree" shortcut="T" onClick={placeTree} icon={<TreeMenuIcon/>}/>
        <Item id="annotation" label="Annotation" shortcut="N" onClick={handleAnnotation}
          icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10 14.001H6" stroke="#62748E" strokeLinecap="round" strokeLinejoin="round"/><path d="M7.9987 2V14.0005M7.9987 2C8.92363 2 10.1117 2.02036 11.0576 2.11765C11.4577 2.15879 11.6578 2.17937 11.8348 2.25193C12.2031 2.40285 12.4999 2.73375 12.6116 3.11787C12.6654 3.30254 12.6654 3.51327 12.6654 3.93476M7.9987 2C7.07376 2 5.88568 2.02036 4.93977 2.11765C4.5397 2.15879 4.33966 2.17937 4.1626 2.25193C3.79432 2.40285 3.49747 2.73375 3.38574 3.11787C3.33203 3.30254 3.33203 3.51327 3.33203 3.93476" stroke="#62748E" strokeLinecap="round"/></svg>}
        />
        <Item id="circle" label="Circle" shortcut="C" onClick={()=>draw('Circle','circle')} icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="#62748E" strokeLinecap="round" strokeLinejoin="round"/></svg>}/>
        <Item id="rectangle" label="Rectangle" shortcut="S" onClick={()=>draw('Rectangle','rectangle')} icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2" y="4" width="12" height="8" rx="1.5" stroke="#62748E" strokeLinecap="round" strokeLinejoin="round"/></svg>}/>
        <Item id="marker" label="Marker" shortcut="M" onClick={()=>draw('Marker','marker')} icon={<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8.00004 7.33333C9.4728 7.33333 10.6667 6.13943 10.6667 4.66667C10.6667 3.19391 9.4728 2 8.00004 2C6.52728 2 5.33337 3.19391 5.33337 4.66667C5.33337 6.13943 6.52728 7.33333 8.00004 7.33333Z" stroke="#62748E"/><path d="M8 7.33337V12" stroke="#62748E" strokeLinecap="round"/><path d="M10.5647 10.6666C11.6629 12.0753 12.2119 12.7796 11.9243 13.3373C11.8977 13.3888 11.8666 13.4385 11.8313 13.486C11.4482 14 10.4583 14 8.47853 14H7.52146C5.54167 14 4.55176 14 4.16874 13.486C4.13336 13.4385 4.10226 13.3888 4.0757 13.3373C3.78804 12.7796 4.33714 12.0753 5.43534 10.6666" stroke="#62748E" strokeLinecap="round" strokeLinejoin="round"/></svg>}/>

        {trimZones.length>0&&(<>
          <div style={divider}/>
          <div style={sl}>Trim History</div>
          {trimZones.map(z=>(<div key={z.id} style={{...gi('tz'),justifyContent:'space-between'}}><span style={{display:'flex',alignItems:'center',gap:'8px'}}><TrimIcon/><span style={{fontSize:'11px'}}>{z.label}</span></span><button onClick={e=>{e.stopPropagation();deleteTrim(z.id);}} style={{background:'none',border:'none',cursor:'pointer',padding:'0 2px',display:'flex',alignItems:'center',opacity:0.5}}><svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 2L10 10M10 2L2 10" stroke="#FB2C36" strokeLinecap="round" strokeWidth="1.3"/></svg></button></div>))}
        </>)}

        <div style={divider}/>
        <div style={sl}>Actions</div>

        <Item id="detectRoof" label={detecting?'Detecting…':'Detect Roof'} onClick={handleDetectRoof} icon={detecting?<SpinIcon/>:<ScanIcon/>}/>
        <Item id="recalculate" label="Recalculate" onClick={()=>onRecalculate?.()} icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M13.3327 4.00033V12.0003M11.9993 2.66699H3.99935M11.9993 13.3337H3.99935M2.66602 12.0003V4.00033" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/></svg>}/>
        <Item id="restart" label="Restart Design" onClick={doRestart} icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 8C2 11.3137 4.68629 14 8 14C11.3137 14 14 11.3137 14 8C14 4.68629 11.3137 2 8 2C5.86183 2 3.98489 3.11843 2.92227 4.80218M2.19559 2.00051L2.31037 3.36968C2.39305 4.35589 2.43439 4.84899 2.75573 5.12609C3.07706 5.40319 3.55115 5.35457 4.49933 5.2573L5.86226 5.1175" stroke="#FB2C36" strokeLinecap="round" strokeLinejoin="round"/></svg>}/>
        <Item id="download" label="Download DXF" icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 11.333C2 11.953 2 12.263 2.06815 12.5173C2.25309 13.2075 2.79218 13.7466 3.48237 13.9315C3.7367 13.9997 4.04669 13.9997 4.66667 13.9997H11.3333C11.9533 13.9997 12.2633 13.9997 12.5177 13.9315C13.2078 13.7466 13.7469 13.2075 13.9319 12.5173C14 12.263 14 11.953 14 11.333" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/><path d="M11 7.66682C11 7.66682 8.79056 10.6668 7.99996 10.6668C7.20943 10.6668 5 7.66682 5 7.66682M7.99996 10.0001V2.00012" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/></svg>}/>
        {showDuplicateProject&&(
          <Item id="duplicateProject" label="Duplicate Project" onClick={handleDuplicateProject} icon={<DuplicateIcon/>}/>
        )}

        {detectMsg&&(
          <div style={{margin:'4px 10px 0',padding:'6px 10px',borderRadius:'8px',fontSize:'11px',fontWeight:600,background:detectMsg.ok?'#F0FDF4':'#FEF2F2',color:detectMsg.ok?'#166534':'#B91C1C'}}>
            {detectMsg.text}
          </div>
        )}

        <div style={{height:'4px',flexShrink:0}}/>
      </div>
    </>
  );
};

export default AdvancedOption;