import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css';
import '@geoman-io/leaflet-geoman-free';

import RightPanel from './components/RightPanel';
import LeftPanel from './components/LeftPanel';
import BottomToolbar from './components/BottomToolbar';
import CustomerForm from './components/CustomerForm';
import MeasurementEngine from './components/MeasurementEngine';
import StepNavigation from './components/StepNavigation';
import FullSummaryMap from './components/FullSummaryMap';
import UpperProgressBar from './components/UpperProgressBar';

const globalStyle = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Urbanist:wght@400;500;600;700;800;900&display=swap');
  :root { --font-main:'Urbanist',sans-serif; --font-secondary:'Inter',sans-serif; }
  body { margin:0; padding:0; overflow:hidden; font-family:var(--font-main); background-color:#F8FAFC; -webkit-font-smoothing:antialiased; }
  .js-measuring-label { background:#1e293b!important; border:2px solid #22C55E!important; color:white!important; padding:6px 12px; border-radius:6px; font-size:14px; font-weight:bold; white-space:nowrap; box-shadow:0 4px 12px rgba(0,0,0,0.5); pointer-events:none; z-index:4000!important; text-align:center; }
  .leaflet-draw,.leaflet-pm-toolbar,.leaflet-top.leaflet-left { display:none!important; }
  ::-webkit-scrollbar { width:8px; }
  ::-webkit-scrollbar-track { background:#f1f5f9; }
  ::-webkit-scrollbar-thumb { background:#cbd5e1; border-radius:4px; }
  ::-webkit-scrollbar-thumb:hover { background:#94a3b8; }
`;

function GeomanInit() {
  const map = useMap();
  useEffect(() => {
    if (!map || !map.pm) return;
    map.options.maxZoom = 25;
    map.setMaxZoom(25);
    map.pm.addControls({
      drawPolyline: false, drawRectangle: false, drawPolygon: false,
      drawCircle: false, drawMarker: false, drawCircleMarker: false,
      drawText: false, editMode: false, dragMode: false,
      cutPolygon: false, removalMode: false, rotateMode: false,
    });
    map.pm.setGlobalOptions({ snappable: true, snapDistance: 20 });
  }, [map]);
  return null;
}

const getDrawnLayers = (map) => {
  const layers = [];
  map.eachLayer((layer) => {
    if (layer._url) return;
    if (layer._isObstructionLabel) return;
    if (layer._isRectangleEdgeLabel) return;
    if (
      layer instanceof L.Polyline || layer instanceof L.Polygon ||
      layer instanceof L.Circle   || layer instanceof L.Marker  ||
      layer instanceof L.CircleMarker
    ) layers.push(layer);
  });
  return layers;
};

const removeLayerFully = (map, layer) => {
  if (layer._obstructionCentreLabel) { try { map.removeLayer(layer._obstructionCentreLabel); } catch (_) {} }
  if (layer._obstructionEdgeMarkers) layer._obstructionEdgeMarkers.forEach((m) => { try { map.removeLayer(m); } catch (_) {} });
  if (layer._rectangleEdgeMarkers)   layer._rectangleEdgeMarkers.forEach((m) => { try { map.removeLayer(m); } catch (_) {} });
  try { map.removeLayer(layer); } catch (_) {}
};

const SQ_M_TO_FT = 10.7639;

export default function App() {
  const totalSteps = 3;
  const [step, setStep]           = useState(1);
  const [material, setMaterial]   = useState('Tile');
  const [pitch, setPitch]         = useState(22);
  const [azimuth, setAzimuth]     = useState(180);
  const [mapSource, setMapSource] = useState('Nearmap');
  const [roofArea, setRoofArea]   = useState('0.00');   // sqm string, drives HUD
  const [roofAreaFt, setRoofAreaFt] = useState('0.00'); // sqft string
  const [activeMap, setActiveMap] = useState(null);
  const [measureKey, setMeasureKey] = useState(0);

  // ── Nearmap AI data ────────────────────────────────────────────────────────
  // shape: { pitch, azimuth, material, areaSqm, areaSqft, confidence, areaSource }
  const [nearmapData, setNearmapData]                 = useState(null);
  const [isLoadingNearmapData, setIsLoadingNearmapData] = useState(false);

  /**
   * Called by MeasurementEngine after every completed polygon.
   * Always receives a finalData object now (either 'nearmap' or 'geodesic' source).
   */
  const handleRoofDataFetched = (data, loading) => {
    setIsLoadingNearmapData(loading);
    if (!loading && data) {
      setNearmapData(data);
      // Sync area displays
      if (data.areaSqm)  setRoofArea(data.areaSqm);
      if (data.areaSqft) setRoofAreaFt(data.areaSqft);
    }
  };

  const cancelTrimmerRef = useRef(null);
  const handleRegisterCancelTrimmer = (fn) => { cancelTrimmerRef.current = fn; };

  const [obstructions, setObstructions] = useState([]);
  const handleObstructionAdded  = (id, label) => setObstructions(prev => [...prev, { id, label }]);
  const handleDeleteObstruction = (id) => {
    setObstructions(prev => prev.filter(o => o.id !== id));
    if (activeMap) activeMap.eachLayer((layer) => { if (L.stamp(layer) === id) removeLayerFully(activeMap, layer); });
  };

  const [trimZones, setTrimZones] = useState([]);
  const handleTrimAdded  = (id, label) => setTrimZones(prev => [...prev, { id, label }]);
  const handleDeleteTrim = (id)        => setTrimZones(prev => prev.filter(t => t.id !== id));

  const [trees, setTrees] = useState([]);
  const handleTreeAdded   = (id, label, latlng) => setTrees(prev => [...prev, { id, label, latlng }]);
  const handleDeleteTree  = (id) => {
    setTrees(prev => prev.filter(t => t.id !== id));
    if (activeMap) activeMap.eachLayer((layer) => {
      if (L.stamp(layer) === id && layer._isTreeMarker) { try { activeMap.removeLayer(layer); } catch (_) {} }
    });
  };
  const handleTreeRemoved = (id) => setTrees(prev => prev.filter(t => t.id !== id));

  const [visitedSteps, setVisitedSteps] = useState(new Set([1]));
  const summaryMapContainerRef = useRef(null);
  const [formData, setFormData] = useState({
    firstName: '', lastName: '', phone: '', email: '', leadSource: 'Website Enquiry', notes: '',
  });

  const NEARMAP_API_KEY = 'ZDk1YjU0NjMtMzM0ZC00YzViLTkyOGQtY2U0NzQ2YWJhOGMz';

  useEffect(() => {
    const saved = localStorage.getItem('roofing_project_draft');
    if (saved) {
      const p = JSON.parse(saved);
      if (p.formData) setFormData(p.formData);
      if (p.material) setMaterial(p.material);
      if (p.pitch)    setPitch(p.pitch);
      if (p.azimuth)  setAzimuth(p.azimuth);
      if (p.roofArea) setRoofArea(p.roofArea);
    }
  }, []);

  useEffect(() => {
    setVisitedSteps(prev => new Set([...prev, step]));
    if (step === 2 && activeMap) setTimeout(() => activeMap.invalidateSize(), 50);
    if (step === 3) {
      setTimeout(() => {
        if (summaryMapContainerRef.current) {
          const mapEl = summaryMapContainerRef.current.querySelector('.leaflet-container');
          if (mapEl && mapEl._leaflet_map) mapEl._leaflet_map.invalidateSize();
        }
      }, 100);
    }
  }, [step, activeMap]);

  const saveDraft = () =>
    localStorage.setItem('roofing_project_draft', JSON.stringify({ formData, material, pitch, azimuth, roofArea }));

  const handleNext = () => { saveDraft(); if (step < totalSteps) setStep(p => p + 1); };
  const handleBack = () => { saveDraft(); if (step > 1)          setStep(p => p - 1); };

  const handleUndo = () => {
    if (!activeMap) return;
    const drawn = getDrawnLayers(activeMap);
    if (drawn.length > 0) {
      const last = drawn[drawn.length - 1];
      const lastId = L.stamp(last);
      removeLayerFully(activeMap, last);
      setObstructions(prev => prev.filter(o => o.id !== lastId));
      if (last._isTreeMarker) setTrees(prev => prev.filter(t => t.id !== lastId));
      setMeasureKey(prev => prev + 1);
    }
  };

  const clearAll = () => {
    if (!activeMap) return;
    const orphans = [];
    activeMap.eachLayer((l) => { if (l._isObstructionLabel || l._isRectangleEdgeLabel) orphans.push(l); });
    orphans.forEach((l) => { try { activeMap.removeLayer(l); } catch (_) {} });
    activeMap.eachLayer((l) => { if (l._isTreeMarker) { try { activeMap.removeLayer(l); } catch (_) {} } });
    getDrawnLayers(activeMap).forEach((l) => removeLayerFully(activeMap, l));
    setObstructions([]); setTrees([]);
    setRoofArea('0.00'); setRoofAreaFt('0.00');
    setNearmapData(null); setIsLoadingNearmapData(false);
  };

  const handleRestartDesign = () => {
    clearAll();
    activeMap?.pm?.disableDraw();
    if (activeMap) activeMap.getContainer().style.cursor = '';
  };

  const handleRecalculate   = () => setMeasureKey(prev => prev + 1);
  const handleZoomIn        = () => { if (!activeMap) return; const c = activeMap.getZoom(); if (c < 25) activeMap.setZoom(c + 1); };
  const handleZoomOut       = () => activeMap?.zoomOut();
  const handleCancelTrimmer = () => { cancelTrimmerRef.current?.(); };

  // Compute ft from sqm if nearmapData not available
  const displayFt = roofAreaFt !== '0.00' ? roofAreaFt
    : roofArea !== '0.00' ? (parseFloat(roofArea) * SQ_M_TO_FT).toFixed(2)
    : '0.00';

  return (
    <div style={appContainerStyle}>
      <style>{globalStyle}</style>

      <div style={fixedHeaderStyle}>
        <UpperProgressBar currentStep={step} onClose={() => console.log('Close')} onSaveDraft={saveDraft} />
      </div>

      <main style={mainBodyStyle}>

        {/* ── Step 1 ─────────────────────────────────────────────────────── */}
        <div style={{ ...scrollableStepStyle, display: step === 1 ? 'flex' : 'none' }}>
          <div style={contentInnerWrapper}>
            <CustomerForm formData={formData} setFormData={setFormData} />
          </div>
          <div style={{ height: '120px', flexShrink: 0 }} />
        </div>

        {/* ── Step 2 ─────────────────────────────────────────────────────── */}
        <div style={{ width: '100%', height: '100%', position: 'relative', flex: 1, display: step === 2 ? 'flex' : 'none', flexDirection: 'column' }}>
          <LeftPanel
            activeMap={activeMap}
            nearmapApiKey={NEARMAP_API_KEY}
            onBack={() => setStep(1)}
            onRestartDesign={handleRestartDesign}
            onRecalculate={handleRecalculate}
            onObstructionAdded={handleObstructionAdded}
            onTreeAdded={handleTreeAdded}
            onTreeRemoved={handleTreeRemoved}
            onTrimAdded={handleTrimAdded}
            onRegisterCancelTrimmer={handleRegisterCancelTrimmer}
          />

          <RightPanel
            material={material} setMaterial={setMaterial}
            pitch={pitch} setPitch={setPitch}
            azimuth={azimuth} setAzimuth={setAzimuth}
            obstructions={obstructions} onDeleteObstruction={handleDeleteObstruction}
            trees={trees} onDeleteTree={handleDeleteTree}
            roofArea={roofArea}
            trimZones={trimZones} onDeleteTrim={handleDeleteTrim}
            nearmapData={nearmapData}
            isLoadingNearmapData={isLoadingNearmapData}
          />

          {/* ── Measurement HUD ─────────────────────────────────────────── */}
          <div style={hudStyle}>
            <div style={areaBoxStyle}>
              <div style={{ fontSize: '10px', color: '#94a3b8', letterSpacing: '1px', fontWeight: 'bold', fontFamily: "'Inter',sans-serif", textTransform: 'uppercase' }}>
                {isLoadingNearmapData ? 'Fetching Nearmap AI…' : nearmapData?.areaSource === 'nearmap' ? 'Nearmap AI Area' : 'Measured Area'}
              </div>
              {/* Primary: sq metres */}
              <div style={{ fontSize: '24px', fontWeight: '900', color: '#fff', fontFamily: "'Urbanist',sans-serif", marginTop: '2px' }}>
                {roofArea} <span style={{ fontSize: '16px', color: '#22C55E' }}>m²</span>
              </div>
              {/* Secondary: sq feet */}
              {displayFt !== '0.00' && (
                <div style={{ fontSize: '14px', fontWeight: '600', color: '#94a3b8', fontFamily: "'Urbanist',sans-serif" }}>
                  {displayFt} <span style={{ fontSize: '11px', color: '#64748b' }}>ft²</span>
                </div>
              )}
              {/* Status line */}
              {isLoadingNearmapData && (
                <div style={{ fontSize: '10px', color: '#FF6B35', fontFamily: "'Urbanist',sans-serif", marginTop: '2px' }}>⟳ Querying Nearmap AI…</div>
              )}
              {!isLoadingNearmapData && nearmapData?.areaSource === 'nearmap' && (
                <div style={{ fontSize: '10px', color: '#22C55E', fontFamily: "'Urbanist',sans-serif", marginTop: '2px' }}>✓ Nearmap AI synced</div>
              )}
            </div>
          </div>

          <BottomToolbar
            mapSource={mapSource} setMapSource={setMapSource} activeMap={activeMap}
            onDrawLine={() => activeMap?.pm.enableDraw('Line')}
            onDrawArea={() => activeMap?.pm.enableDraw('Polygon')}
            onUndo={handleUndo} onClear={clearAll}
            onZoomIn={handleZoomIn} onZoomOut={handleZoomOut}
            onRecalculate={handleRecalculate}
            onCancelTrimmer={handleCancelTrimmer}
          />

          <div style={{ width: '100%', height: '100%' }}>
            <MapContainer
              center={[-33.8688, 151.2093]} zoom={20} minZoom={1} maxZoom={25}
              style={{ width: '100%', height: '100%' }} zoomControl={false}
              whenReady={(m) => { const map = m.target; map.options.maxZoom = 25; setActiveMap(map); }}
            >
              <TileLayer
                url={`https://api.nearmap.com/tiles/v3/Vert/{z}/{x}/{y}.jpg?apikey=${NEARMAP_API_KEY}`}
                minZoom={1} maxZoom={25} maxNativeZoom={21} tileSize={256}
              />
              <GeomanInit />
              <MeasurementEngine
                key={measureKey}
                setTotalDisplay={setRoofArea}
                nearmapApiKey={NEARMAP_API_KEY}
                onRoofDataFetched={handleRoofDataFetched}
              />
            </MapContainer>
          </div>
        </div>

        {/* ── Step 3 ─────────────────────────────────────────────────────── */}
        <div ref={summaryMapContainerRef} style={{ flex: 1, width: '100%', display: step === 3 ? 'flex' : 'none', flexDirection: 'column', overflow: 'hidden' }}>
          {visitedSteps.has(3) && (
            <div style={{ flex: 1, width: '100%', position: 'relative' }}>
              <FullSummaryMap NEARMAP_API_KEY={NEARMAP_API_KEY} roofArea={roofArea} isActive={step === 3} />
            </div>
          )}
        </div>

      </main>

      <div style={fixedFooterStyle}>
        <StepNavigation step={step} totalSteps={totalSteps} handleBack={handleBack} handleNext={handleNext} saveDraft={saveDraft} />
      </div>
    </div>
  );
}

const appContainerStyle   = { width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#F8FAFC', position: 'relative' };
const fixedHeaderStyle    = { width: '100%', flexShrink: 0, zIndex: 5000 };
const fixedFooterStyle    = { width: '100%', flexShrink: 0, zIndex: 5000 };
const mainBodyStyle       = { flex: 1, width: '100%', position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column' };
const scrollableStepStyle = { flex: 1, width: '100%', overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start', paddingTop: '32px' };
const contentInnerWrapper = { width: '100%', maxWidth: '1200px', padding: '0 20px' };
const hudStyle            = { position: 'absolute', top: '20px', left: '50%', transform: 'translateX(-50%)', zIndex: 4000, pointerEvents: 'none' };
const areaBoxStyle        = { backgroundColor: 'rgba(15,23,42,0.9)', padding: '12px 35px', borderRadius: '16px', border: '2px solid #22C55E', textAlign: 'center', boxShadow: '0 12px 40px rgba(0,0,0,0.3)', backdropFilter: 'blur(8px)', minWidth: '200px' }; 