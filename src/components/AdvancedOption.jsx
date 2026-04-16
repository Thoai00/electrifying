import React, { useState, useEffect, useRef, useCallback } from 'react';
import L from 'leaflet';
import * as THREE from 'three';
import { useTrimmer } from './Treetrimmer';

// ─── THREE.JS TREE RENDERER ───────────────────────────────────────────────────
let _cachedTreeDataUrl = null;
const renderTreeToDataUrl = (size = 80) => {
  if (_cachedTreeDataUrl) return _cachedTreeDataUrl;
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(size, size); renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 2.2, 5); camera.lookAt(0, 1.5, 0);
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const d1 = new THREE.DirectionalLight(0xffffff, 1.0); d1.position.set(3, 6, 4); scene.add(d1);
  const d2 = new THREE.DirectionalLight(0x88ff88, 0.3); d2.position.set(-2, 2, -3); scene.add(d2);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.18, 1.0, 8),
    new THREE.MeshLambertMaterial({ color: 0x6B3A2A })
  );
  trunk.position.y = 0.5; scene.add(trunk);
  [[1.0, 1.2, 1.5, 0x2D7A3E], [0.78, 1.1, 2.2, 0x3A9E50], [0.52, 0.9, 2.85, 0x48BC62]].forEach(([r, h, y, c]) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), new THREE.MeshLambertMaterial({ color: c }));
    m.position.y = y; scene.add(m);
  });
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.7, 16), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.18 }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.01; scene.add(sh);
  renderer.render(scene, camera);
  _cachedTreeDataUrl = canvas.toDataURL('image/png');
  renderer.dispose();
  return _cachedTreeDataUrl;
};

const makeThreeTreeIcon = (label = '') => L.divIcon({
  className: '',
  html: `<div style="display:flex;flex-direction:column;align-items:center;pointer-events:none;transform:translate(-50%,-85%);">
    <img src="${renderTreeToDataUrl(80)}" width="54" height="54" style="display:block;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.35));" />
    ${label ? `<div style="margin-top:2px;background:rgba(30,41,59,0.82);color:#fff;font-size:9px;font-weight:700;font-family:'Urbanist',sans-serif;padding:1px 7px;border-radius:5px;border:1px solid #22C55E;white-space:nowrap;pointer-events:none;text-align:center;">${label}</div>` : ''}
  </div>`,
  iconAnchor: [0, 0], iconSize: [0, 0],
});

const showTreeLabelInput = (map, latlng, marker, onConfirm) => {
  const id = `ti-${Date.now()}`;
  const mk = L.marker(latlng, {
    icon: L.divIcon({
      className: '', html: `
    <div style="background:#fff;border:2px solid #00C950;border-radius:10px;padding:8px 12px;box-shadow:0 4px 20px rgba(0,0,0,0.18);display:flex;flex-direction:column;align-items:center;gap:6px;font-family:'Urbanist',sans-serif;transform:translate(-50%,-115%);min-width:154px;">
      <span style="font-size:10px;font-weight:700;color:#00A63E;text-transform:uppercase;">Label Tree</span>
      <input id="${id}" type="text" placeholder="e.g. Oak…" style="width:126px;border:1px solid #00C950;border-radius:6px;padding:5px 8px;font-size:12px;outline:none;color:#2D3748;box-sizing:border-box;"/>
      <div style="display:flex;gap:6px;">
        <button id="${id}-ok" style="background:#00A63E;color:#fff;border:none;border-radius:6px;padding:4px 14px;font-size:11px;font-weight:700;cursor:pointer;">Add</button>
        <button id="${id}-skip" style="background:#F1F5F9;color:#2D3748;border:none;border-radius:6px;padding:4px 10px;font-size:11px;cursor:pointer;">Skip</button>
      </div>
    </div>`, iconAnchor: [0, 0], iconSize: [0, 0]
    }), interactive: true, zIndexOffset: 3500
  }).addTo(map);
  setTimeout(() => {
    const inp = document.getElementById(id); if (!inp) return; inp.focus();
    const done = v => { map.removeLayer(mk); marker.setIcon(makeThreeTreeIcon(v)); marker._treeLabel = v; onConfirm(v); };
    document.getElementById(`${id}-ok`)?.addEventListener('click', () => done(inp.value.trim()));
    document.getElementById(`${id}-skip`)?.addEventListener('click', () => done(''));
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(inp.value.trim()); if (e.key === 'Escape') done(''); });
  }, 80);
};

// ─── Obstruction helpers ──────────────────────────────────────────────────────
const metreDist = (a, b) => {
  const R = 6371000, dLat = ((b.lat - a.lat) * Math.PI) / 180, dLng = ((b.lng - a.lng) * Math.PI) / 180,
    chord = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(chord), Math.sqrt(1 - chord));
};
const midpoint = (a, b) => ({ lat: (a.lat + b.lat) / 2, lng: (a.lng + b.lng) / 2 });
const fmtM = m => m >= 1 ? `${m.toFixed(2)} m` : `${(m * 100).toFixed(1)} cm`;
const makeEdgeIcon = text => L.divIcon({
  className: '', html: `<div style="background:#1e293b;color:#fff;font-size:10px;font-weight:700;font-family:'Urbanist',sans-serif;padding:2px 7px;border-radius:6px;border:1.5px solid #22C55E;white-space:nowrap;pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,0.35);transform:translate(-50%,-50%);">${text}</div>`,
  iconAnchor: [0, 0], iconSize: [0, 0]
});

const attachRectEdges = (map, layer) => {
  const ring = layer.getLatLngs()[0]; if (!ring || ring.length < 3) return;
  const pts = ring.length > 4 ? ring.slice(0, 4) : ring;
  const markers = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const m = L.marker([midpoint(a, b).lat, midpoint(a, b).lng], { icon: makeEdgeIcon(fmtM(metreDist(a, b))), interactive: false, zIndexOffset: 2000 });
    m._isRectangleEdgeLabel = true; m.addTo(map); markers.push(m);
  }
  layer._rectangleEdgeMarkers = markers;
};

const attachObsLabel = (map, layer, text) => {
  if (layer._obstructionCentreLabel) { try { map.removeLayer(layer._obstructionCentreLabel); } catch (_) {} layer._obstructionCentreLabel = null; }
  if (!layer.getBounds) return;
  const center = layer.getBounds().getCenter();
  const mk = L.marker([center.lat, center.lng], {
    icon: L.divIcon({
      className: '', html: `<div style="background:rgba(239,68,68,0.92);color:#fff;font-size:11px;font-weight:700;font-family:'Urbanist',sans-serif;padding:3px 10px;border-radius:8px;border:1.5px solid rgba(255,255,255,0.35);white-space:nowrap;pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,0.30);transform:translate(-50%,-50%);letter-spacing:0.3px;">${text || 'Obstruction'}</div>`,
      iconAnchor: [0, 0], iconSize: [0, 0]
    }), interactive: false, zIndexOffset: 2500
  });
  mk._isObstructionLabel = true; mk.addTo(map); layer._obstructionCentreLabel = mk;
};

const showObsInput = (map, layer, onConfirm) => {
  if (!layer.getBounds) return;
  const center = layer.getBounds().getCenter();
  const id = `oi-${Date.now()}`;
  const mk = L.marker([center.lat, center.lng], {
    icon: L.divIcon({
      className: '', html: `
    <div style="background:#fff;border:2px solid #EF4444;border-radius:10px;padding:8px 12px;box-shadow:0 4px 20px rgba(0,0,0,0.20);display:flex;flex-direction:column;align-items:center;gap:6px;font-family:'Urbanist',sans-serif;transform:translate(-50%,-115%);min-width:164px;">
      <span style="font-size:10px;font-weight:700;color:#EF4444;text-transform:uppercase;">Label Obstruction</span>
      <input id="${id}" type="text" placeholder="e.g. Chimney…" style="width:136px;border:1px solid #EF4444;border-radius:6px;padding:5px 8px;font-size:12px;outline:none;color:#2D3748;box-sizing:border-box;"/>
      <div style="display:flex;gap:6px;">
        <button id="${id}-ok" style="background:#EF4444;color:#fff;border:none;border-radius:6px;padding:4px 14px;font-size:11px;font-weight:700;cursor:pointer;">Add</button>
        <button id="${id}-skip" style="background:#F1F5F9;color:#2D3748;border:none;border-radius:6px;padding:4px 10px;font-size:11px;cursor:pointer;">Skip</button>
      </div>
    </div>`, iconAnchor: [0, 0], iconSize: [0, 0]
    }), interactive: true, zIndexOffset: 3000
  }).addTo(map);
  mk._isObstructionLabel = true;
  setTimeout(() => {
    const inp = document.getElementById(id); if (!inp) return; inp.focus();
    const done = v => { map.removeLayer(mk); attachObsLabel(map, layer, v); onConfirm(v); };
    document.getElementById(`${id}-ok`)?.addEventListener('click', () => done(inp.value.trim()));
    document.getElementById(`${id}-skip`)?.addEventListener('click', () => done(''));
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(inp.value.trim()); if (e.key === 'Escape') done(''); });
  }, 80);
};

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
const AdvancedOption = ({
  advancedOpen = false, activeMap, nearmapApiKey,
  onRestartDesign, onRecalculate,
  onObstructionAdded, onTreeAdded, onTreeRemoved, onTrimAdded,
  onRegisterCancelTrimmer,  // parent calls this to get a ref to cancelTrimmer
}) => {
  const [hovered, setHovered]       = useState(null);
  const [maxHeight, setMaxHeight]   = useState(500);
  const [activeItem, setActiveItem] = useState(null);
  const containerRef = useRef(null);
  const isTypingRef  = useRef(false);

  const { startTrimmer, cancelTrimmer, deleteTrim, trimZones } =
    useTrimmer(activeMap, nearmapApiKey, onTrimAdded, onTreeRemoved);

  // Expose cancelTrimmer so BottomToolbar's Select can reach it via LeftPanel
  useEffect(() => {
    onRegisterCancelTrimmer?.(cancelTrimmer);
  }, [cancelTrimmer, onRegisterCancelTrimmer]);

  useEffect(() => { if (activeMap) setTimeout(() => renderTreeToDataUrl(80), 100); }, [activeMap]);

  useEffect(() => {
    const onIn  = e => { if (['INPUT', 'TEXTAREA'].includes(e.target.tagName) || e.target.isContentEditable) isTypingRef.current = true; };
    const onOut = e => { if (['INPUT', 'TEXTAREA'].includes(e.target.tagName) || e.target.isContentEditable) isTypingRef.current = false; };
    document.addEventListener('focusin', onIn); document.addEventListener('focusout', onOut);
    return () => { document.removeEventListener('focusin', onIn); document.removeEventListener('focusout', onOut); };
  }, []);

  useEffect(() => {
    const calc = () => setMaxHeight(Math.max(120, window.innerHeight - 159 - 89));
    calc(); window.addEventListener('resize', calc); return () => window.removeEventListener('resize', calc);
  }, []);

  useEffect(() => {
    if (!activeMap) return;
    const onC = e => { if (e.shape === 'Rectangle' && !e.layer?._isObstruction) attachRectEdges(activeMap, e.layer); };
    activeMap.on('pm:create', onC); return () => activeMap.off('pm:create', onC);
  }, [activeMap]);

  const placeTree = useCallback(() => {
    if (!activeMap) return;
    activeMap.pm.disableDraw(); cancelTrimmer(); setActiveItem('tree');
    activeMap.getContainer().style.cursor = 'crosshair';
    const onClick = e => {
      activeMap.off('click', onClick); activeMap.getContainer().style.cursor = '';
      const mk = L.marker([e.latlng.lat, e.latlng.lng], { icon: makeThreeTreeIcon(''), interactive: true, zIndexOffset: 2000 });
      mk._isTreeMarker = true; mk._treeLabel = ''; mk.addTo(activeMap);
      showTreeLabelInput(activeMap, e.latlng, mk, label => { mk._treeLabel = label; onTreeAdded?.(L.stamp(mk), label, e.latlng); });
      setActiveItem(null);
    };
    activeMap.on('click', onClick);
    const onKey = e => {
      if (e.key === 'Escape') {
        activeMap.off('click', onClick); activeMap.getContainer().style.cursor = '';
        document.removeEventListener('keydown', onKey); setActiveItem(null);
      }
    };
    document.addEventListener('keydown', onKey);
  }, [activeMap, cancelTrimmer, onTreeAdded]);

  const drawObstruction = useCallback(() => {
    if (!activeMap?.pm) return;
    activeMap.pm.disableDraw(); cancelTrimmer(); setActiveItem('obstruction');
    activeMap._setObstructionDrawPending?.(true, '');
    const onC = e => {
      if (e.shape !== 'Rectangle') return;
      activeMap.off('pm:create', onC);
      e.layer._isObstruction = true;
      showObsInput(activeMap, e.layer, label => { e.layer._obstructionLabel = label; onObstructionAdded?.(L.stamp(e.layer), label); });
    };
    activeMap.on('pm:create', onC);
    activeMap.pm.enableDraw('Rectangle', { pathOptions: { color: '#EF4444', fillColor: '#EF4444', fillOpacity: 0.30, weight: 2, dashArray: '4 2' } });
  }, [activeMap, cancelTrimmer, onObstructionAdded]);

  const draw = useCallback((type, itemId) => {
    if (!activeMap?.pm) return;
    activeMap.pm.disableDraw(); cancelTrimmer(); setActiveItem(itemId);
    if (type === 'Rectangle') activeMap.pm.enableDraw('Rectangle', { pathOptions: { color: '#22C55E', fillColor: '#22C55E', fillOpacity: 0.15, weight: 2 } });
    else if (type === 'Circle') activeMap.pm.enableDraw('Circle', { pathOptions: { color: '#22C55E', fillColor: '#22C55E', fillOpacity: 0.15, weight: 2 } });
    else activeMap.pm.enableDraw(type);
  }, [activeMap, cancelTrimmer]);

  const handleAnnotation = useCallback(() => {
    if (!activeMap?.pm) return;
    activeMap.pm.disableDraw(); cancelTrimmer(); activeMap.pm.enableDraw('Text'); setActiveItem('annotation');
  }, [activeMap, cancelTrimmer]);

  const handleTrimmer = useCallback(() => {
    if (!activeMap) return;
    try { activeMap.pm.disableDraw(); } catch (_) {}
    setActiveItem('trimmer');
    startTrimmer();
  }, [activeMap, startTrimmer]);

  useEffect(() => {
    if (!advancedOpen) return;
    const onKey = e => {
      if (isTypingRef.current) return;
      switch (e.key.toLowerCase()) {
        case 'n': handleAnnotation(); break;
        case 'c': draw('Circle', 'circle'); break;
        case 'm': draw('Marker', 'marker'); break;
        case 's': draw('Rectangle', 'rectangle'); break;
        case 'r': setActiveItem('roof'); break;
        case 'i': handleTrimmer(); break;
        case 'o': drawObstruction(); break;
        case 't': placeTree(); break;
      }
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [advancedOpen, draw, handleAnnotation, drawObstruction, placeTree, handleTrimmer]);

  if (!advancedOpen) return null;

  // ── Styles ────────────────────────────────────────────────────────────────
  const panelStyle = {
    position: 'absolute', top: '50px', left: '0px', display: 'flex', width: '256px',
    maxHeight: `${maxHeight}px`, padding: '5px', flexDirection: 'column', alignItems: 'flex-start',
    borderRadius: '20px', border: '1px solid #E2E8F0', background: 'rgba(255,255,255,0.97)',
    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', overflowY: 'auto',
    fontFamily: 'Urbanist,sans-serif', boxSizing: 'border-box', zIndex: 1200,
    scrollbarWidth: 'thin', scrollbarColor: 'rgba(148,163,184,0.2) transparent',
  };
  const sl = {
    fontSize: '10px', fontWeight: 700, color: '#90A1B9', textTransform: 'uppercase',
    letterSpacing: '0.5px', lineHeight: '15px', margin: '10px 0 4px 10px', flexShrink: 0,
  };
  // All labels use neutral #2D3748 — colour lives only in the icon SVGs
  const gi = (id) => ({
    display: 'flex', alignItems: 'center', gap: '10px', padding: '7px 10px', borderRadius: '8px',
    cursor: 'pointer', fontSize: '12px', fontWeight: 500, lineHeight: '16px',
    color: '#2D3748',
    marginBottom: '1px', width: '100%', boxSizing: 'border-box',
    background: activeItem === id ? '#D4D4D4' : hovered === id ? '#E6E6E6' : 'transparent',
    transition: 'background 0.12s', flexShrink: 0,
  });
  const gs = id => ({
    display: 'flex', minWidth: '18px', padding: '0 5px', justifyContent: 'center',
    alignItems: 'center', borderRadius: '4px', height: '16px',
    background: activeItem === id ? '#2B7FFF' : '#FFF',
    border: activeItem === id ? '1px solid #2B7FFF' : '1px solid #E2E8F0',
    color: activeItem === id ? '#fff' : '#62748E',
    fontSize: '10px', fontWeight: 700, lineHeight: '14px', marginLeft: 'auto', flexShrink: 0,
  });
  const divider = { margin: '6px 10px', borderBottom: '1px solid #f1f5f9', width: 'calc(100% - 20px)', flexShrink: 0 };

  // Item component — no `color` prop, all labels inherit neutral #2D3748 from gi()
  const Item = ({ id, icon, label, shortcut, onClick, badge }) => (
    <div style={gi(id)} onMouseEnter={() => setHovered(id)} onMouseLeave={() => setHovered(null)} onClick={onClick}>
      {icon}
      <span style={{ flex: 1 }}>{label}</span>
      {badge > 0 && (
        <span style={{ background: '#22C55E', color: '#fff', fontSize: '9px', fontWeight: 700, borderRadius: '8px', padding: '1px 6px', marginRight: '4px' }}>
          {badge}
        </span>
      )}
      {shortcut && <span style={gs(id)}>{shortcut}</span>}
    </div>
  );

  const doRestart = () => {
    if (activeMap) {
      const tr = [];
      activeMap.eachLayer(l => {
        if (l._isObstructionLabel || l._isRectangleEdgeLabel || l._isTreeMarker) { tr.push(l); return; }
        l._obstructionEdgeMarkers?.forEach(m => tr.push(m));
        l._rectangleEdgeMarkers?.forEach(m => tr.push(m));
        if (
          (l instanceof L.Polyline || l instanceof L.Polygon || l instanceof L.Circle || l instanceof L.Marker) &&
          !l._url && !l._isObstructionLabel && !l._isRectangleEdgeLabel && !l._isTreeMarker
        ) tr.push(l);
      });
      tr.forEach(l => { try { activeMap.removeLayer(l); } catch (_) {} });
      activeMap.pm?.disableDraw(); activeMap.getContainer().style.cursor = ''; cancelTrimmer();
    }
    setActiveItem(null); onRestartDesign?.();
  };

  // Icons — green strokes for trimmer/tree, red strokes for obstruction, neutral for others
  const TrimIcon = () => (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <circle cx="4.5" cy="11.5" r="2" stroke="#00A63E" strokeWidth="1.1"/>
      <circle cx="4.5" cy="4.5" r="2" stroke="#00A63E" strokeWidth="1.1"/>
      <path d="M6.5 10.5L13.5 4" stroke="#00A63E" strokeLinecap="round" strokeWidth="1.1"/>
      <path d="M6.5 5.5L13.5 12" stroke="#00A63E" strokeLinecap="round" strokeWidth="1.1"/>
      <path d="M9 7.5L10.5 8.5" stroke="#00A63E" strokeLinecap="round" strokeWidth="1.3"/>
    </svg>
  );
  const TreeIcon = () => (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M8 14.6667V6" stroke="#00C950" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M10 11.333H10.6667C12.5076 11.333 14 9.84061 14 7.99967C14 6.38681 12.8545 5.04148 11.3327 4.73289C11.3327 2.89194 10 1.33301 8 1.33301C6 1.33301 4.66731 2.89194 4.66731 4.73289C3.1455 5.04148 2 6.38681 2 7.99967C2 9.84061 3.49239 11.333 5.33333 11.333H6" stroke="#00C950" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M8 9.99967L9.66667 8.33301" stroke="#00C950" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M7.9987 8.66667L6.33203 7" stroke="#00C950" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M6.66797 14.667H9.33464" stroke="#00C950" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
  const ObsIcon = () => (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M3.9987 2.66634C3.9987 3.40272 3.40174 3.99967 2.66536 3.99967C1.92898 3.99967 1.33203 3.40272 1.33203 2.66634C1.33203 1.92996 1.92898 1.33301 2.66536 1.33301C3.40174 1.33301 3.9987 1.92996 3.9987 2.66634Z" stroke="#FB2C36"/>
      <path d="M14.6667 2.66634C14.6667 3.40272 14.0697 3.99967 13.3333 3.99967C12.5969 3.99967 12 3.40272 12 2.66634C12 1.92996 12.5969 1.33301 13.3333 1.33301C14.0697 1.33301 14.6667 1.92996 14.6667 2.66634Z" stroke="#FB2C36"/>
      <path d="M14.6667 13.3333C14.6667 14.0697 14.0697 14.6667 13.3333 14.6667C12.5969 14.6667 12 14.0697 12 13.3333C12 12.5969 12.5969 12 13.3333 12C14.0697 12 14.6667 12.5969 14.6667 13.3333Z" stroke="#FB2C36"/>
      <path d="M3.9987 13.3333C3.9987 14.0697 3.40174 14.6667 2.66536 14.6667C1.92898 14.6667 1.33203 14.0697 1.33203 13.3333C1.33203 12.5969 1.92898 12 2.66536 12C3.4037 12 3.9987 12.5969 3.9987 13.3333Z" stroke="#FB2C36"/>
      <path d="M13.3346 4.00033V12.0003M12.0013 13.3337H4.0013M12.0013 2.66699H4.0013M2.66797 4.00033V12.0003" stroke="#FB2C36" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );

  return (
    <>
      <style>{`.adv-scroll::-webkit-scrollbar{width:2px}.adv-scroll::-webkit-scrollbar-track{background:transparent}.adv-scroll::-webkit-scrollbar-thumb{background:rgba(148,163,184,0.25);border-radius:99px}`}</style>
      <div ref={containerRef} className="adv-scroll" style={panelStyle}>
        <div style={sl}>Tools</div>

        <Item id="roof" label="Roof (Advanced)" shortcut="R" onClick={() => setActiveItem('roof')}
          icon={<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M14.6673 7.00033L8.58898 1.88171C8.42432 1.74304 8.21592 1.66699 8.00065 1.66699C7.78538 1.66699 7.57698 1.74304 7.41232 1.88171L1.33398 7.00033" stroke="#2B7FFF" strokeLinecap="round" strokeLinejoin="round"/><path d="M13.6673 6.33301V10.6663C13.6673 12.2301 13.6673 13.0119 13.2541 13.5505C13.1477 13.6892 13.0235 13.8133 12.8849 13.9197C12.3463 14.333 11.5644 14.333 10.0007 14.333V11.333C10.0007 10.3902 10.0007 9.91881 9.70778 9.62587C9.4142 9.33301 8.9428 9.33301 8.00065 9.33301C7.05785 9.33301 6.58644 9.33301 6.29354 9.62587C6.00065 9.91881 6.00065 10.3902 6.00065 11.333V14.333C4.43693 14.333 3.65508 14.333 3.11646 13.9197C2.9778 13.8133 2.85368 13.6892 2.74728 13.5505C2.33398 13.0119 2.33398 12.2301 2.33398 10.6663V6.33301" stroke="#2B7FFF" strokeLinecap="round" strokeLinejoin="round"/></svg>}
        />

        {/* Green icon, neutral label */}
        <Item id="trimmer" label="Tree Trimmer" shortcut="I"
          badge={trimZones.length} onClick={handleTrimmer} icon={<TrimIcon />}
        />

        {/* Red icon, neutral label */}
        <Item id="obstruction" label="Obstruction" shortcut="O"
          onClick={drawObstruction} icon={<ObsIcon />}
        />

        {/* Green icon, neutral label */}
        <Item id="tree" label="Tree" shortcut="T"
          onClick={placeTree} icon={<TreeIcon />}
        />

        <Item id="annotation" label="Annotation" shortcut="N" onClick={handleAnnotation}
          icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10 14.001H6" stroke="#62748E" strokeLinecap="round" strokeLinejoin="round"/><path d="M7.9987 2V14.0005M7.9987 2C8.92363 2 10.1117 2.02036 11.0576 2.11765C11.4577 2.15879 11.6578 2.17937 11.8348 2.25193C12.2031 2.40285 12.4999 2.73375 12.6116 3.11787C12.6654 3.30254 12.6654 3.51327 12.6654 3.93476M7.9987 2C7.07376 2 5.88568 2.02036 4.93977 2.11765C4.5397 2.15879 4.33966 2.17937 4.1626 2.25193C3.79432 2.40285 3.49747 2.73375 3.38574 3.11787C3.33203 3.30254 3.33203 3.51327 3.33203 3.93476" stroke="#62748E" strokeLinecap="round"/></svg>}
        />

        <Item id="circle" label="Circle" shortcut="C" onClick={() => draw('Circle', 'circle')}
          icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="#62748E" strokeLinecap="round" strokeLinejoin="round"/></svg>}
        />

        <Item id="rectangle" label="Rectangle" shortcut="S" onClick={() => draw('Rectangle', 'rectangle')}
          icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2" y="4" width="12" height="8" rx="1.5" stroke="#62748E" strokeLinecap="round" strokeLinejoin="round"/></svg>}
        />

        <Item id="marker" label="Marker" shortcut="M" onClick={() => draw('Marker', 'marker')}
          icon={<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8.00004 7.33333C9.4728 7.33333 10.6667 6.13943 10.6667 4.66667C10.6667 3.19391 9.4728 2 8.00004 2C6.52728 2 5.33337 3.19391 5.33337 4.66667C5.33337 6.13943 6.52728 7.33333 8.00004 7.33333Z" stroke="#62748E"/><path d="M8 7.33337V12" stroke="#62748E" strokeLinecap="round"/><path d="M10.5647 10.6666C11.6629 12.0753 12.2119 12.7796 11.9243 13.3373C11.8977 13.3888 11.8666 13.4385 11.8313 13.486C11.4482 14 10.4583 14 8.47853 14H7.52146C5.54167 14 4.55176 14 4.16874 13.486C4.13336 13.4385 4.10226 13.3888 4.0757 13.3373C3.78804 12.7796 4.33714 12.0753 5.43534 10.6666" stroke="#62748E" strokeLinecap="round" strokeLinejoin="round"/></svg>}
        />

        {trimZones.length > 0 && <>
          <div style={divider} />
          <div style={sl}>Trim History</div>
          {trimZones.map(z => (
            <div key={z.id} style={{ ...gi('tz'), justifyContent: 'space-between' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <TrimIcon />
                <span style={{ fontSize: '11px' }}>{z.label}</span>
              </span>
              <button onClick={e => { e.stopPropagation(); deleteTrim(z.id); }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0 2px', display: 'flex', alignItems: 'center', opacity: 0.5 }}>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 2L10 10M10 2L2 10" stroke="#FB2C36" strokeLinecap="round" strokeWidth="1.3"/></svg>
              </button>
            </div>
          ))}
        </>}

        <div style={divider} />
        <div style={sl}>Quick Roof</div>
        <Item id="aframe" label="A-frame" onClick={() => setActiveItem('aframe')}
          icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M5.9608 4.23288L7.16993 5.93428C7.41627 6.28089 7.53947 6.4542 7.60307 6.65369C7.66667 6.85319 7.66667 7.06613 7.66667 7.49213V13.3337H3.66667C2.40959 13.3337 1.78105 13.3337 1.39053 12.9411C1 12.5487 1 11.9169 1 10.6535V7.49213C1 7.06613 1 6.85319 1.06361 6.65369C1.12721 6.4542 1.25038 6.28089 1.49671 5.93428L2.70587 4.23288C3.44777 3.18895 3.81871 2.66699 4.33333 2.66699C4.84795 2.66699 5.2189 3.18895 5.9608 4.23288Z" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/><path d="M5.66667 13.333V10.6663C5.66667 10.1679 5.66667 9.91867 5.55949 9.73301C5.48927 9.61141 5.38828 9.51041 5.26667 9.44021C5.08103 9.33301 4.83179 9.33301 4.33333 9.33301C3.83487 9.33301 3.58564 9.33301 3.4 9.44021C3.27839 9.51041 3.17739 9.61141 3.10718 9.73301C3 9.91867 3 10.1679 3 10.6663V13.333" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/><path d="M5.66732 13.3337H12.334C13.5911 13.3337 14.2196 13.3337 14.6101 12.9431C15.0007 12.5526 15.0007 11.9241 15.0007 10.667V7.63246C15.0007 7.15466 15.0007 6.91579 14.921 6.69579C14.8414 6.47586 14.6885 6.29234 14.3826 5.9253L12.4669 3.6265C12.0737 3.15467 11.8771 2.91875 11.6084 2.79287C11.3396 2.66699 11.0325 2.66699 10.4183 2.66699H4.33398" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/><path d="M14.666 6.66699H7.66602" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/></svg>}
        />
        <Item id="hip" label="Hip" onClick={() => setActiveItem('hip')}
          icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 7.99339V9.66699C2 11.8669 2 12.9668 2.68342 13.6503C3.36683 14.3337 4.46678 14.3337 6.66667 14.3337H9.33333C11.5332 14.3337 12.6331 14.3337 13.3166 13.6503C14 12.9668 14 11.8669 14 9.66699V7.99339C14 6.87253 14 6.31215 13.7627 5.82703C13.5255 5.34191 13.0831 4.99785 12.1984 4.30973L10.8651 3.27269C9.48873 2.20223 8.8006 1.66699 8 1.66699C7.1994 1.66699 6.51126 2.20223 5.13495 3.27269L3.80161 4.30973C2.91689 4.99785 2.47453 5.34191 2.23727 5.82703C2 6.31215 2 6.87253 2 7.99339Z" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/><path d="M10 14.3333V11C10 10.0572 10 9.5858 9.70713 9.29287C9.4142 9 8.9428 9 8 9C7.0572 9 6.58579 9 6.29289 9.29287C6 9.5858 6 10.0572 6 11V14.3333" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/></svg>}
        />
        <Item id="shed" label="Shed" onClick={() => setActiveItem('shed')}
          icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M5.37146 3.19212C6.61088 1.95271 7.23058 1.33301 8.00065 1.33301C8.77072 1.33301 9.39045 1.95271 10.6299 3.19212L12.8082 5.37049C14.0476 6.6099 14.6673 7.22961 14.6673 7.99967C14.6673 8.76974 14.0476 9.38947 12.8082 10.6289L10.6299 12.8072C9.39045 14.0466 8.77072 14.6663 8.00065 14.6663C7.23058 14.6663 6.61088 14.0466 5.37146 12.8072L3.1931 10.6289C1.95369 9.38947 1.33398 8.76974 1.33398 7.99967C1.33398 7.22961 1.95369 6.6099 3.1931 5.37049L5.37146 3.19212Z" stroke="#2D3748" strokeLinejoin="round"/></svg>}
        />

        <div style={divider} />
        <div style={sl}>Actions</div>
        <Item id="restart" label="Restart Design" onClick={doRestart}
          icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 8C2 11.3137 4.68629 14 8 14C11.3137 14 14 11.3137 14 8C14 4.68629 11.3137 2 8 2C5.86183 2 3.98489 3.11843 2.92227 4.80218M2.19559 2.00051L2.31037 3.36968C2.39305 4.35589 2.43439 4.84899 2.75573 5.12609C3.07706 5.40319 3.55115 5.35457 4.49933 5.2573L5.86226 5.1175" stroke="#FB2C36" strokeLinecap="round" strokeLinejoin="round"/></svg>}
        />
        <Item id="recalculate" label="Recalculate" onClick={() => onRecalculate?.()}
          icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M13.3327 4.00033V12.0003M11.9993 2.66699H3.99935M11.9993 13.3337H3.99935M2.66602 12.0003V4.00033" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/></svg>}
        />
        <Item id="download" label="Download DXF"
          icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 11.333C2 11.953 2 12.263 2.06815 12.5173C2.25309 13.2075 2.79218 13.7466 3.48237 13.9315C3.7367 13.9997 4.04669 13.9997 4.66667 13.9997H11.3333C11.9533 13.9997 12.2633 13.9997 12.5177 13.9315C13.2078 13.7466 13.7469 13.2075 13.9319 12.5173C14 12.263 14 11.953 14 11.333" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/><path d="M11 7.66682C11 7.66682 8.79056 10.6668 7.99996 10.6668C7.20943 10.6668 5 7.66682 5 7.66682M7.99996 10.0001V2.00012" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/></svg>}
        />
        <div style={{ height: '4px', flexShrink: 0 }} />
      </div>
    </>
  );
};

export default AdvancedOption;