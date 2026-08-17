import React, { useState, useRef, useCallback, useEffect } from 'react';
import L from 'leaflet';

// ─── Nearmap imagery view directions ──────────────────────────────────────────
const IMAGERY_DIRECTIONS = [
  { key: 'vertical', glyph: '⬇', label: 'Top-down', hint: 'Top-down (vertical)' },
  { key: 'north',    glyph: '↑', label: 'North',    hint: 'View from the north' },
  { key: 'east',     glyph: '→', label: 'East',     hint: 'View from the east'  },
  { key: 'south',    glyph: '↓', label: 'South',    hint: 'View from the south' },
  { key: 'west',     glyph: '←', label: 'West',     hint: 'View from the west'  },
];

// ─── Provider Icons (20×20) ───────────────────────────────────────────────────
const ProviderIcon = ({ id, size = 20 }) => {
  const icons = {
    'Google Maps': (
      <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 20 20" fill="none">
        <path d="M10 1.667C6.775 1.667 4.167 4.275 4.167 7.5C4.167 11.875 10 18.333 10 18.333C10 18.333 15.833 11.875 15.833 7.5C15.833 4.275 13.225 1.667 10 1.667Z" fill="#4285F4"/>
        <path d="M10 9.583C8.85 9.583 7.917 8.65 7.917 7.5C7.917 6.35 8.85 5.417 10 5.417C11.15 5.417 12.083 6.35 12.083 7.5C12.083 8.65 11.15 9.583 10 9.583Z" fill="white"/>
      </svg>
    ),
    'Nearmap': (
      <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 20 20" fill="none">
        <rect width="20" height="20" rx="5" fill="#FF6B35"/>
        <path opacity="0.9" d="M5 15L10 5L15 15H5Z" fill="white"/>
      </svg>
    ),
    'Bing Maps': (
      <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 20 20" fill="none">
        <rect width="20" height="20" rx="5" fill="#00B7C3"/>
        <path d="M5.833 4.167V15.833L9.167 13.75L14.167 15.833L5.833 10.833L10.833 7.917L5.833 4.167Z" fill="white"/>
      </svg>
    ),
    'OpenStreetMap': (
      <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 20 20" fill="none">
        <rect width="20" height="20" rx="5" fill="#7EBC6F"/>
        <circle cx="10" cy="10" r="4.167" fill="none" stroke="white" strokeWidth="1.5" opacity="0.9"/>
        <path d="M10 5.833V10L12.5 12.5" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    ),
    'Mapbox': (
      <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 20 20" fill="none">
        <rect width="20" height="20" rx="5" fill="#6B45D6"/>
        <circle cx="10" cy="10" r="4.167" stroke="white" strokeWidth="1.5" fill="none"/>
        <circle cx="10" cy="10" r="1.5" fill="white"/>
      </svg>
    ),
    'ESRI ArcGIS': (
      <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 20 20" fill="none">
        <rect width="20" height="20" rx="5" fill="#007AC2"/>
        <circle cx="10" cy="10" r="4.167" fill="none" stroke="white" strokeWidth="1.5" opacity="0.4"/>
        <path d="M10 5.833V10L12.917 11.667" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  };
  return icons[id] || icons['Nearmap'];
};

// ─── Map Providers Data ───────────────────────────────────────────────────────
const providers = [
  { id: 'Google Maps',   label: 'Google Maps',   desc: 'Street View, Satellite & 3D imagery',         tag: 'API Key',      tagType: 'blue',   iconBg: 'rgba(66,133,244,0.09)'  },
  { id: 'Nearmap',       label: 'Nearmap',       desc: 'Ultra-HD aerial imagery, updated frequently', tag: 'Subscription', tagType: 'orange', iconBg: 'rgba(255,107,53,0.09)'  },
  { id: 'Bing Maps',     label: 'Bing Maps',     desc: "Microsoft aerial & bird's eye imagery",        tag: 'API Key',      tagType: 'blue',   iconBg: 'rgba(0,183,195,0.09)'   },
  { id: 'OpenStreetMap', label: 'OpenStreetMap', desc: 'Free community-built mapping data',            tag: 'Free',         tagType: 'green',  iconBg: 'rgba(126,188,111,0.09)' },
  { id: 'Mapbox',        label: 'Mapbox',        desc: 'Customisable maps & satellite imagery',        tag: 'API Key',      tagType: 'blue',   iconBg: 'rgba(107,69,214,0.09)'  },
  { id: 'ESRI ArcGIS',  label: 'ESRI ArcGIS',  desc: 'Enterprise GIS & world imagery basemaps',      tag: 'Subscription', tagType: 'orange', iconBg: 'rgba(0,122,194,0.09)'   },
];

// ─── Small filled checkmark used to mark the selected row in a dropdown list ──
const CheckDot = () => (
  <div style={{ display:'flex', width:'16px', height:'16px', justifyContent:'center', alignItems:'center', flexShrink:0, borderRadius:'9999px', background:'#4E61F6' }}>
    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 10 10" fill="none">
      <path d="M8.33366 2.5L3.75033 7.08333L1.66699 5" stroke="white" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  </div>
);

// ─── Tag Badge ────────────────────────────────────────────────────────────────
const TagBadge = ({ type, label }) => {
  const s = {
    blue:   { border: '1px solid #DBEAFE', background: '#EFF6FF', color: '#2B7FFF' },
    orange: { border: '1px solid #FFEDD4', background: '#FFF7ED', color: '#FF6900' },
    green:  { border: '1px solid #DCFCE7', background: '#F0FDF4', color: '#00A63E' },
  }[type];
  return (
    <div style={{ display:'flex', height:'15px', padding:'2px 6px', alignItems:'center', gap:'4px', borderRadius:'9999px', border:s.border, background:s.background, flexShrink:0 }}>
      {type === 'blue' && (
        <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 10 10" fill="none">
          <g clipPath="url(#key)">
            <path d="M6.45801 3.12533L7.41634 4.08366C7.49423 4.16 7.59894 4.20277 7.70801 4.20277C7.81707 4.20277 7.92179 4.16 7.99967 4.08366L8.87467 3.20866C8.95102 3.13077 8.99378 3.02606 8.99378 2.91699C8.99378 2.80793 8.95102 2.70321 8.87467 2.62533L7.91634 1.66699" stroke="#2B7FFF" strokeWidth="0.833333" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M8.75 0.833008L4.75 4.83301" stroke="#2B7FFF" strokeWidth="0.833333" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M3.12467 8.75033C4.39033 8.75033 5.41634 7.72431 5.41634 6.45866C5.41634 5.19301 4.39033 4.16699 3.12467 4.16699C1.85902 4.16699 0.833008 5.19301 0.833008 6.45866C0.833008 7.72431 1.85902 8.75033 3.12467 8.75033Z" stroke="#2B7FFF" strokeWidth="0.833333" strokeLinecap="round" strokeLinejoin="round"/>
          </g>
          <defs><clipPath id="key"><rect width="10" height="10" fill="white"/></clipPath></defs>
        </svg>
      )}
      <span style={{ color:s.color, fontFamily:'Urbanist,sans-serif', fontSize:'9px', fontWeight:600, lineHeight:'9px' }}>{label}</span>
    </div>
  );
};

// ─── Helper: remove a layer AND its attached obstruction edge markers ─────────
const removeLayerFully = (map, layer) => {
  if (layer._obstructionEdgeMarkers) {
    layer._obstructionEdgeMarkers.forEach((m) => { try { map.removeLayer(m); } catch (_) {} });
    layer._obstructionEdgeMarkers = [];
  }
  try { map.removeLayer(layer); } catch (_) {}
};

// ─── Helper: collect all user-drawn layers ────────────────────────────────────
const getDrawnLayers = (map) => {
  const layers = [];
  map.eachLayer((layer) => {
    if (layer._url) return;
    if (layer._isObstructionLabel) return;
    if (
      layer instanceof L.Polyline ||
      layer instanceof L.Polygon  ||
      layer instanceof L.Circle   ||
      layer instanceof L.Marker   ||
      layer instanceof L.CircleMarker
    ) layers.push(layer);
  });
  return layers;
};

// ═════════════════════════════════════════════════════════════════════════════
const BottomToolbar = ({
  mapSource,
  setMapSource,
  onDrawLine,
  onDrawArea,
  onUndo,
  onClear,
  onZoomIn,
  onZoomOut,
  onRecalculate,
  activeMap,
  onCancelTrimmer,   // ← new: called when Select/Pointer is clicked
  // ── Nearmap imagery view/date (only meaningful while Nearmap coverage exists) ──
  showImageryControls,
  nearmapDirection, setNearmapDirection,
  nearmapDates = [], nearmapDatesLoading,
  nearmapCaptureDate, setNearmapCaptureDate,
}) => {
  const [showMapMenu, setShowMapMenu] = useState(false);
  const [showImageryMenu, setShowImageryMenu] = useState(false);
  const [activeTool, setActiveTool]   = useState(null);

  const currentImageryDir = IMAGERY_DIRECTIONS.find((d) => d.key === nearmapDirection) || IMAGERY_DIRECTIONS[0];
  const hasImageryDateHistory = nearmapDates.length > 1;
  const imageryDateLabel = nearmapDatesLoading ? '…' : (nearmapCaptureDate || nearmapDates[0]?.captureDate || 'Latest');

  // ── Continuous-line state ─────────────────────────────────────────────────
  // Holds { vertices[], polyline, hintLine, off() } while a line is being drawn
  const lineRef = useRef(null);

  // Finalize the current line: fire pm:create so MeasurementEngine measures it,
  // then tear down the custom draw listeners.
  const finalizeLine = useCallback((save = true) => {
    const s = lineRef.current;
    if (!s) return;
    lineRef.current = null;

    s.off();                                                // remove map listeners
    activeMap?.doubleClickZoom?.enable();
    if (activeMap) activeMap.getContainer().style.cursor = '';

    if (s.hintLine) {
      try { activeMap.removeLayer(s.hintLine); } catch (_) {}
    }

    // Always remove in-progress vertex dots — MeasurementEngine will re-render
    // them via syncVertexDots() once the final polyline is measured.
    s.vertexMarkers?.forEach(mk => { try { activeMap.removeLayer(mk); } catch (_) {} });

    if (save && s.polyline && s.vertices.length >= 2) {
      // noAutoRestart tells MeasurementEngine not to restart geoman's Line draw
      activeMap.fire('pm:create', { layer: s.polyline, shape: 'Line', noAutoRestart: true });
    } else if (s.polyline) {
      try { activeMap.removeLayer(s.polyline); } catch (_) {}
    }
  }, [activeMap]);

  // Start a fresh continuous line-drawing session.
  // Every map click adds a vertex; double-click de-duplicates; only Select saves.
  const startContinuousLine = useCallback(() => {
    if (!activeMap) return;

    finalizeLine(false);                   // cancel any previous in-progress line
    activeMap.pm.disableDraw();
    activeMap.pm.disableGlobalEditMode();
    activeMap.pm.disableGlobalDragMode();
    activeMap.doubleClickZoom?.disable();  // prevent zoom-in on double-click
    activeMap.getContainer().style.cursor = 'crosshair';

    const state = { vertices: [], polyline: null, hintLine: null, vertexMarkers: [], off: null };

    const SNAP_PX = 14;  // snap-to-vertex radius in pixels
    const MIN_PX  = 10;  // minimum segment length in pixels

    const pxDist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

    // All latlng vertices from already-finalized polylines on the map
    const existingVertices = () => {
      const verts = [];
      activeMap.eachLayer(l => {
        if (!(l instanceof L.Polyline)) return;
        if (l === state.polyline || l === state.hintLine) return;
        const lls = l.getLatLngs();
        (Array.isArray(lls[0]) ? lls.flat() : lls).forEach(ll => verts.push(ll));
      });
      return verts;
    };

    // Add a green vertex dot at a given latlng
    const addVertexMarker = (latlng) => {
      const mk = L.circleMarker(latlng, {
        radius: 5, color: '#fff', weight: 2,
        fillColor: '#22C55E', fillOpacity: 1,
        interactive: false, pane: 'shadowPane',
      }).addTo(activeMap);
      state.vertexMarkers.push(mk);
    };

    const removeAllVertexMarkers = () => {
      state.vertexMarkers.forEach(mk => { try { activeMap.removeLayer(mk); } catch (_) {} });
      state.vertexMarkers = [];
    };

    const redraw = () => {
      if (state.vertices.length < 2) return;
      if (state.polyline) {
        state.polyline.setLatLngs(state.vertices);
      } else {
        state.polyline = L.polyline(state.vertices, {
          color: '#22C55E', weight: 2.5, opacity: 1, dashArray: '8 4',
        }).addTo(activeMap);
      }
    };

    const onClick = (e) => {
      const clickPx = activeMap.latLngToContainerPoint(e.latlng);

      // 1. Snap: find nearest vertex within SNAP_PX (finalized lines first, then current line)
      let finalLatLng = e.latlng;
      for (const ll of existingVertices()) {
        if (pxDist(clickPx, activeMap.latLngToContainerPoint(ll)) < SNAP_PX) {
          finalLatLng = ll; break;
        }
      }
      if (finalLatLng === e.latlng) {
        for (let i = 0; i < state.vertices.length; i++) {
          const vPx = activeMap.latLngToContainerPoint(L.latLng(state.vertices[i][0], state.vertices[i][1]));
          if (pxDist(clickPx, vPx) < SNAP_PX) {
            finalLatLng = L.latLng(state.vertices[i][0], state.vertices[i][1]); break;
          }
        }
      }

      const finalPx = activeMap.latLngToContainerPoint(finalLatLng);

      // 2. Reject if too close to last vertex (prevents side-by-side vertices)
      if (state.vertices.length > 0) {
        const last = state.vertices[state.vertices.length - 1];
        const lastPx = activeMap.latLngToContainerPoint(L.latLng(last[0], last[1]));
        if (pxDist(finalPx, lastPx) < MIN_PX) return;
      }

      // 3. Commit vertex
      state.vertices.push([finalLatLng.lat, finalLatLng.lng]);
      addVertexMarker(finalLatLng);
      redraw();
    };

    const onMouseMove = (e) => {
      if (state.vertices.length === 0) return;
      const preview = [...state.vertices, [e.latlng.lat, e.latlng.lng]];
      if (state.hintLine) {
        state.hintLine.setLatLngs(preview);
      } else {
        state.hintLine = L.polyline(preview, {
          color: '#F59E0B', weight: 2, dashArray: '6 4', opacity: 0.7,
        }).addTo(activeMap);
      }
    };

    // Leaflet fires 'click' twice before 'dblclick' — undo the duplicate vertex
    const onDblClick = () => {
      if (state.vertices.length > 0) {
        state.vertices.pop();
        // Remove the last vertex marker too
        const last = state.vertexMarkers.pop();
        if (last) { try { activeMap.removeLayer(last); } catch (_) {} }
        if (state.polyline) {
          if (state.vertices.length >= 2) state.polyline.setLatLngs(state.vertices);
          else { try { activeMap.removeLayer(state.polyline); } catch (_) {} state.polyline = null; }
        }
      }
    };

    activeMap.on('click', onClick);
    activeMap.on('mousemove', onMouseMove);
    activeMap.on('dblclick', onDblClick);

    state.off = () => {
      activeMap.off('click', onClick);
      activeMap.off('mousemove', onMouseMove);
      activeMap.off('dblclick', onDblClick);
    };

    lineRef.current = state;
  }, [activeMap, finalizeLine]);

  // Cleanup on unmount — discard any in-progress line silently
  useEffect(() => () => finalizeLine(false), []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Select: finalize line, disable all draw modes, restore cursor ─────────
  const handleSelect = () => {
    finalizeLine(true);  // save the line when switching to Select
    if (activeMap?.pm) {
      activeMap.pm.disableDraw();
      activeMap.pm.disableGlobalEditMode();
      activeMap.pm.disableGlobalDragMode();
      activeMap.getContainer().style.cursor = '';
    }
    if (onCancelTrimmer) onCancelTrimmer();
    setActiveTool('select');
  };

  // ── Undo: remove last in-progress vertex, or pop App.jsx history ─────────
  const handleUndo = useCallback(() => {
    const s = lineRef.current;
    if (s && s.vertices.length > 0) {
      s.vertices.pop();
      const mk = s.vertexMarkers.pop();
      if (mk) { try { activeMap.removeLayer(mk); } catch (_) {} }
      if (s.polyline) {
        if (s.vertices.length >= 2) {
          s.polyline.setLatLngs(s.vertices);
        } else {
          try { activeMap.removeLayer(s.polyline); } catch (_) {}
          s.polyline = null;
        }
      }
    } else {
      if (onUndo) onUndo();
    }
  }, [activeMap, onUndo]);

  // ── Ctrl+Z / Cmd+Z global shortcut ───────────────────────────────────────
  useEffect(() => {
    const onKeyDown = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.key !== 'z') return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
      handleUndo();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo]);

  // ── Smart Clear ───────────────────────────────────────────────────────────
  const handleClear = () => {
    finalizeLine(false);  // discard any in-progress line (clear = fresh start)
    if (activeMap) {
      const orphanLabels = [];
      activeMap.eachLayer((l) => { if (l._isObstructionLabel) orphanLabels.push(l); });
      orphanLabels.forEach((l) => { try { activeMap.removeLayer(l); } catch (_) {} });
      getDrawnLayers(activeMap).forEach((l) => removeLayerFully(activeMap, l));
    }
    if (onClear) onClear();
  };

  const tools = [
    {
      id: 'select',
      title: 'Select / Pointer',
      action: handleSelect,
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M10.558 6.965L14.748 8.605C17.165 9.55 18.373 10.023 18.333 10.773C18.293 11.523 17.032 11.867 14.51 12.555C13.759 12.76 13.383 12.863 13.123 13.123C12.863 13.383 12.76 13.759 12.555 14.51C11.867 17.032 11.523 18.293 10.773 18.333C10.023 18.373 9.55 17.165 8.605 14.748L6.965 10.558C5.975 8.028 5.48 6.763 6.12 6.12C6.763 5.48 8.028 5.975 10.558 6.965Z" stroke="#9EA2AE" strokeLinejoin="round"/>
          <path d="M7.5 3.333V1.667M4.167 4.167L2.917 2.917M3.333 7.5H1.667M4.167 10.833L2.917 12.083M12.083 2.917L10.833 4.167" stroke="#9EA2AE" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ),
    },
    {
      id: 'area',
      title: 'Draw Area',
      action: () => { finalizeLine(false); if (onDrawArea) onDrawArea(); setActiveTool('area'); },
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M4.167 1.667V6.667M1.667 4.167H6.667" stroke="#9EA2AE" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M10 4.167H12.5M10 18.333H12.5M15 4.167H15.417C17.027 4.167 18.333 5.473 18.333 7.083V7.5M18.333 15V15.417C18.333 17.027 17.027 18.333 15.417 18.333H15M7.5 18.333H7.083C5.473 18.333 4.167 17.027 4.167 15.417V15M18.333 10V12.5M4.167 10V12.5" stroke="#9EA2AE" strokeLinecap="round"/>
        </svg>
      ),
    },
    {
      id: 'line',
      title: 'Draw Line',
      action: () => { startContinuousLine(); setActiveTool('line'); },
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M12.166 17.061L6.361 18.139C5.248 18.345 4.691 18.449 4.371 18.128C4.05 17.808 4.153 17.251 4.36 16.138L5.438 10.333C5.611 9.402 5.697 8.937 6.004 8.655C6.311 8.374 6.872 8.319 7.994 8.21C9.076 8.104 10.099 7.733 11.166 6.667L15.833 11.333C14.766 12.4 14.395 13.423 14.289 14.505C14.179 15.627 14.124 16.188 13.843 16.495C13.562 16.802 13.097 16.888 12.166 17.061Z" stroke="#9EA2AE" strokeLinejoin="round"/>
          <path d="M10.833 13.508C10.367 13.433 9.94 13.23 9.605 12.894M9.605 12.894C9.27 12.559 9.067 12.133 9 11.667M9.605 12.894L5 17.5" stroke="#9EA2AE" strokeLinecap="round"/>
          <path d="M11.25 6.667C11.777 5.888 12.909 4.3 13.967 4.174C14.69 4.088 15.289 4.687 16.487 5.885L16.615 6.013C17.813 7.21 18.411 7.809 18.325 8.531C18.199 9.59 16.612 10.722 15.833 11.25" stroke="#9EA2AE" strokeLinejoin="round"/>
          <path d="M4.167 6.667V1.667M1.667 4.167H6.667" stroke="#9EA2AE" strokeLinecap="round"/>
        </svg>
      ),
    },
    {
      id: 'undo',
      title: 'Undo (removes last shape entirely)',
      action: handleUndo,
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M2.5 6.667H12.5C15.261 6.667 17.5 8.905 17.5 11.667C17.5 14.428 15.261 16.667 12.5 16.667H9.167" stroke="#9EA2AE" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M5.833 3.333L4.872 4.064C3.29 5.265 2.5 5.866 2.5 6.667C2.5 7.468 3.29 8.069 4.872 9.27L5.833 10" stroke="#9EA2AE" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ),
    },
    {
      id: 'clear',
      title: 'Clear All',
      action: handleClear,
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M16.25 4.583L15.736 12.938C15.601 15.072 15.536 16.139 15.001 16.907C14.736 17.286 14.396 17.607 14.001 17.847C13.201 18.333 12.132 18.333 9.939 18.333C7.728 18.333 6.657 18.333 5.857 17.846C5.462 17.601 5.122 17.284 4.857 16.904C4.322 16.136 4.258 15.067 4.129 12.925L3.75 4.583" stroke="#ef4444" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M2.5 4.583H17.5M13.38 4.583L12.811 3.409C12.433 2.63 12.244 2.24 11.918 1.997C11.846 1.943 11.769 1.895 11.689 1.854C11.328 1.667 10.895 1.667 10.029 1.667C9.141 1.667 8.697 1.667 8.33 1.861C8.248 1.905 8.171 1.955 8.098 2.006C7.768 2.264 7.584 2.668 7.215 3.476L6.711 4.583" stroke="#ef4444" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M7.917 13.75V8.75" stroke="#ef4444" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M12.083 13.75V8.75" stroke="#ef4444" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ),
    },
  ];

  const currentProvider = providers.find((p) => p.id === mapSource) || providers.find((p) => p.id === 'Nearmap');

  return (
    <div style={{
      position: 'absolute', bottom: '20px', left: '50%', transform: 'translateX(-50%)',
      display: 'flex', gap: '8px', zIndex: 2000, alignItems: 'flex-end',
      fontFamily: 'Urbanist, sans-serif',
    }}>

      {/* ── Map Source: button + popover share a positioning wrapper ────────── */}
      <div style={{ position: 'relative', flexShrink: 0 }}>
        {showMapMenu && (
          <div style={{
            position: 'absolute', bottom: 'calc(100% + 12px)', left: '0',
            display: 'flex', width: '346px', padding: '5px', flexDirection: 'column',
            alignItems: 'flex-start', borderRadius: '12px',
            border: '1px solid #F1F5F9', background: '#FFF',
            boxShadow: '0 12px 40px 0 rgba(0,0,0,0.15)', boxSizing: 'border-box',
          }}>
            <div style={{ color:'#90A1B9', fontFamily:'Urbanist,sans-serif', fontSize:'10px', fontWeight:400, lineHeight:'16px', letterSpacing:'0.8px', textTransform:'uppercase', padding:'8px 12px 4px 12px' }}>
              Select Map Provider
            </div>
            {providers.map((p) => {
              const sel = mapSource === p.id;
              return (
                <div key={p.id} onClick={() => { setMapSource(p.id); setShowMapMenu(false); }}
                  style={{
                    display:'flex', height:'56px', padding:'0 12px', alignItems:'center', gap:'12px',
                    flexShrink:0, alignSelf:'stretch', borderRadius: sel ? '12px' : '0',
                    borderBottom:'1px solid #F8FAFC', background: sel ? '#F1F3FF' : 'transparent',
                    cursor:'pointer', boxSizing:'border-box', transition:'background 0.15s',
                  }}
                >
                  <div style={{ display:'flex', width:'32px', height:'32px', justifyContent:'center', alignItems:'center', flexShrink:0, borderRadius:'12px', background:p.iconBg }}>
                    <ProviderIcon id={p.id} size={16} />
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ color:'#131927', fontFamily:'Urbanist,sans-serif', fontSize:'12px', fontWeight:400, lineHeight:'19.2px' }}>{p.label}</div>
                    <div style={{ color:'#90A1B9', fontFamily:'Urbanist,sans-serif', fontSize:'10px', fontWeight:400, lineHeight:'16px', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{p.desc}</div>
                  </div>
                  <TagBadge type={p.tagType} label={p.tag} />
                  {sel && (
                    <div style={{ display:'flex', width:'16px', height:'16px', justifyContent:'center', alignItems:'center', flexShrink:0, borderRadius:'9999px', background:'#4E61F6' }}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 10 10" fill="none">
                        <path d="M8.33366 2.5L3.75033 7.08333L1.66699 5" stroke="white" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                  )}
                </div>
              );
            })}
            <div style={{ padding:'10px 12px 6px 12px', color:'#90A1B9', fontFamily:'Urbanist,sans-serif', fontSize:'10px', fontWeight:400, lineHeight:'16px' }}>
              API keys & subscriptions are configured in{' '}
              <span style={{ color:'#4E61F6', cursor:'pointer', fontSize:'10px' }}>Settings → Integrations</span>
            </div>
          </div>
        )}

        <div onClick={() => setShowMapMenu(!showMapMenu)}
          style={{
            display:'flex', width:'110px', height:'50px', paddingLeft:'10px',
            alignItems:'center', gap:'6px', borderRadius:'12px',
            border:'1px solid rgba(255,255,255,0.60)',
            background: showMapMenu ? '#E6F4FF' : '#FFF',
            boxShadow:'0 20px 25px -5px rgba(0,0,0,0.10), 0 8px 10px -6px rgba(0,0,0,0.10)',
            cursor:'pointer', boxSizing:'border-box', flexShrink:0, transition:'background 0.15s',
          }}
        >
          <div style={{ flexShrink:0, display:'flex', alignItems:'center' }}>
            <ProviderIcon id={currentProvider.id} size={20} />
          </div>
          <span style={{ color:'#131927', fontFamily:'Urbanist,sans-serif', fontSize:'12px', fontWeight:400, lineHeight:'12px', flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
            {currentProvider.label.split(' ')[0]}
          </span>
          <div style={{ paddingRight:'10px', display:'flex', alignItems:'center', flexShrink:0 }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none"
              style={{ transform: showMapMenu ? 'rotate(180deg)' : 'none', transition:'transform 0.2s' }}>
              <path d="M9 7.5L6 4.5L3 7.5" stroke="#90A1B9" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>
      </div>

      {/* ── Imagery View/Date: button + popover, only when Nearmap coverage exists ── */}
      {showImageryControls && (
        <div style={{ position: 'relative', flexShrink: 0 }}>
          {showImageryMenu && (
            <div style={{
              position: 'absolute', bottom: 'calc(100% + 12px)', left: '0',
              display: 'flex', width: '250px', padding: '12px', flexDirection: 'column', gap: '12px',
              borderRadius: '12px', border: '1px solid #F1F5F9', background: '#FFF',
              boxShadow: '0 12px 40px 0 rgba(0,0,0,0.15)', boxSizing: 'border-box',
            }}>
              <div>
                <div style={{ color:'#90A1B9', fontFamily:'Urbanist,sans-serif', fontSize:'10px', fontWeight:600, letterSpacing:'0.6px', textTransform:'uppercase', marginBottom:'6px' }}>
                  View Direction
                </div>
                <div style={{ display:'flex', gap:'4px' }}>
                  {IMAGERY_DIRECTIONS.map((d) => {
                    const active = nearmapDirection === d.key;
                    return (
                      <button key={d.key} title={d.hint} onClick={() => setNearmapDirection(d.key)}
                        style={{
                          flex:1, height:'30px', borderRadius:'8px', border:'none', cursor:'pointer',
                          display:'flex', alignItems:'center', justifyContent:'center',
                          fontSize:'13px', fontWeight:700, fontFamily:'inherit',
                          background: active ? '#4E61F6' : '#F1F5F9',
                          color: active ? '#fff' : '#62748E',
                          transition:'background 0.15s, color 0.15s',
                        }}
                      >
                        {d.glyph}
                      </button>
                    );
                  })}
                </div>
              </div>

              {(hasImageryDateHistory || nearmapDatesLoading) && (
                <div>
                  <div style={{ color:'#90A1B9', fontFamily:'Urbanist,sans-serif', fontSize:'10px', fontWeight:600, letterSpacing:'0.6px', textTransform:'uppercase', marginBottom:'6px' }}>
                    Imagery Date
                  </div>
                  {nearmapDatesLoading ? (
                    <div style={{ fontSize:'11px', color:'#90A1B9', padding:'6px 0' }}>Loading dates…</div>
                  ) : (
                    <div style={{ display:'flex', flexDirection:'column', maxHeight:'176px', overflowY:'auto', border:'1px solid #F1F5F9', borderRadius:'8px' }}>
                      <button onClick={() => setNearmapCaptureDate(null)}
                        style={{
                          display:'flex', alignItems:'center', justifyContent:'space-between',
                          height:'32px', padding:'0 10px', border:'none', borderBottom:'1px solid #F8FAFC',
                          background: !nearmapCaptureDate ? '#F1F3FF' : '#FFF',
                          cursor:'pointer', fontFamily:'inherit', textAlign:'left', flexShrink:0,
                        }}
                      >
                        <span style={{ fontSize:'11px', color:'#131927', fontWeight: !nearmapCaptureDate ? 600 : 400 }}>Latest</span>
                        {!nearmapCaptureDate && <CheckDot/>}
                      </button>
                      {nearmapDates.map((d) => {
                        const sel = nearmapCaptureDate === d.captureDate;
                        return (
                          <button key={d.id ?? d.captureDate} onClick={() => setNearmapCaptureDate(d.captureDate)}
                            style={{
                              display:'flex', alignItems:'center', justifyContent:'space-between',
                              height:'32px', padding:'0 10px', border:'none', borderBottom:'1px solid #F8FAFC',
                              background: sel ? '#F1F3FF' : '#FFF',
                              cursor:'pointer', fontFamily:'inherit', textAlign:'left', flexShrink:0,
                            }}
                          >
                            <span style={{ fontSize:'11px', color:'#131927', fontWeight: sel ? 600 : 400 }}>{d.captureDate}</span>
                            {sel && <CheckDot/>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {nearmapDirection !== 'vertical' && (
                <div style={{ color:'#FF6900', background:'#FFF7ED', border:'1px solid #FFEDD4', borderRadius:'8px', padding:'8px 10px', fontSize:'10px', lineHeight:1.4 }}>
                  Oblique view — imagery is angle-shifted from the rooftop, use for reference only.
                </div>
              )}
            </div>
          )}

          <div onClick={() => setShowImageryMenu(v => !v)}
            style={{
              display:'flex', width:'128px', height:'50px', paddingLeft:'10px',
              alignItems:'center', gap:'6px', borderRadius:'12px',
              border:'1px solid rgba(255,255,255,0.60)',
              background: showImageryMenu ? '#E6F4FF' : '#FFF',
              boxShadow:'0 20px 25px -5px rgba(0,0,0,0.10), 0 8px 10px -6px rgba(0,0,0,0.10)',
              cursor:'pointer', boxSizing:'border-box', flexShrink:0, transition:'background 0.15s',
            }}
          >
            <div style={{ width:20, height:20, borderRadius:'6px', background:'rgba(78,97,246,0.10)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'12px', color:'#4E61F6', flexShrink:0 }}>
              {currentImageryDir.glyph}
            </div>
            <div style={{ flex:1, minWidth:0, display:'flex', flexDirection:'column', justifyContent:'center', lineHeight:1.15 }}>
              <span style={{ color:'#131927', fontFamily:'Urbanist,sans-serif', fontSize:'11px', fontWeight:400, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                {currentImageryDir.label}
              </span>
              <span style={{ color:'#90A1B9', fontFamily:'Urbanist,sans-serif', fontSize:'9px', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                {imageryDateLabel}
              </span>
            </div>
            <div style={{ paddingRight:'8px', display:'flex', alignItems:'center', flexShrink:0 }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none"
                style={{ transform: showImageryMenu ? 'rotate(180deg)' : 'none', transition:'transform 0.2s' }}>
                <path d="M9 7.5L6 4.5L3 7.5" stroke="#90A1B9" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </div>
        </div>
      )}

      {/* ── Re-detect Button ─────────────────────────────────────────────────── */}
      <div onClick={() => { if (onRecalculate) onRecalculate(); }}
        style={{
          display:'flex', height:'50px', padding:'17px 9px 17px 10px',
          justifyContent:'center', alignItems:'center', gap:'6px',
          borderRadius:'12px', background:'#FFF',
          boxShadow:'0 20px 25px -5px rgba(0,0,0,0.10), 0 8px 10px -6px rgba(0,0,0,0.10)',
          cursor:'pointer', flexShrink:0, whiteSpace:'nowrap', transition:'background 0.15s',
        }}
        onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
        onMouseLeave={e => e.currentTarget.style.background = '#FFF'}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M17.083 4.583H7.917C4.822 4.583 2.5 6.821 2.5 10" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M2.917 15.417H12.083C15.177 15.417 17.5 13.179 17.5 10" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M15.417 2.5C15.417 2.5 17.5 4.033 17.5 4.583C17.5 5.133 15.417 6.667 15.417 6.667" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M4.583 13.333C4.583 13.333 2.5 14.868 2.5 15.417C2.5 15.967 4.583 17.5 4.583 17.5" stroke="#2D3748" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <span style={{ color:'#2D3748', textAlign:'center', fontFamily:'Urbanist,sans-serif', fontSize:'12px', fontWeight:400, lineHeight:'16px' }}>Re-detect</span>
      </div>

      {/* ── Tools Bar ────────────────────────────────────────────────────────── */}
      <div style={{
        display:'flex', padding:'7px 15px', justifyContent:'center', alignItems:'center',
        gap:'4px', borderRadius:'12px', border:'1px solid rgba(45,55,72,0.06)',
        background:'#FFF', boxShadow:'0 20px 25px -5px rgba(0,0,0,0.10), 0 8px 10px -6px rgba(0,0,0,0.10)',
        height:'50px', boxSizing:'border-box', flexShrink:0,
      }}>
        {tools.map((tool) => {
          const isActive = activeTool === tool.id;
          return (
            <button key={tool.id} title={tool.title}
              onClick={() => { if (tool.action) tool.action(); }}
              style={{
                display:'flex', width:'36px', height:'36px',
                justifyContent:'center', alignItems:'center', flexShrink:0,
                borderRadius:'8px', border:'none',
                background: isActive ? '#E6F4FF' : 'transparent',
                boxShadow: isActive ? '0 1px 3px 0 rgba(0,0,0,0.10), 0 1px 2px -1px rgba(0,0,0,0.10)' : 'none',
                cursor:'pointer', transition:'background 0.15s', padding:0,
              }}
            >
              {tool.icon}
            </button>
          );
        })}
      </div>

      {/* ── Zoom In/Out ──────────────────────────────────────────────────────── */}
      <div style={{
        display:'flex', width:'78px', height:'50px', padding:'4px 4px 0 4px',
        justifyContent:'center', alignItems:'center', gap:'4px',
        borderRadius:'12px', border:'1px solid rgba(45,55,72,0.06)',
        background:'#FFF', boxShadow:'0 10px 15px -3px rgba(0,0,0,0.10), 0 4px 6px -4px rgba(0,0,0,0.10)',
        boxSizing:'border-box', flexShrink:0,
      }}>
        <button onClick={onZoomOut} title="Zoom Out"
          style={{ display:'flex', flex:1, height:'100%', justifyContent:'center', alignItems:'center', border:'none', background:'transparent', cursor:'pointer', padding:0, borderRadius:'8px' }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M16.667 10H3.333" stroke="#45556C" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <div style={{ width:'1px', height:'20px', background:'rgba(45,55,72,0.10)', flexShrink:0 }} />
        <button onClick={onZoomIn} title="Zoom In"
          style={{ display:'flex', flex:1, height:'100%', justifyContent:'center', alignItems:'center', border:'none', background:'transparent', cursor:'pointer', padding:0, borderRadius:'8px' }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M10 3.333V16.667M16.667 10H3.333" stroke="#45556C" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>
    </div>
  );
};

export default BottomToolbar;