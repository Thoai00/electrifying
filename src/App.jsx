import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css';
import '@geoman-io/leaflet-geoman-free';

import RightPanel        from './components/RightPanel';
import LeftPanel         from './components/LeftPanel';
import BottomToolbar     from './components/BottomToolbar';
import CustomerForm      from './components/CustomerForm';
import MeasurementEngine from './components/MeasurementEngine';
import StepNavigation    from './components/StepNavigation';
import FullSummaryMap    from './components/FullSummaryMap';
import UpperProgressBar  from './components/UpperProgressBar';

// ─── No MeasurementValidator import — removed entirely ───────────────────────

const globalStyle = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Urbanist:wght@400;500;600;700;800;900&display=swap');
  :root { --font-main:'Urbanist',sans-serif; --font-secondary:'Inter',sans-serif; }
  body {
    margin:0; padding:0; overflow:hidden;
    font-family:var(--font-main); background:#F8FAFC;
    -webkit-font-smoothing:antialiased;
  }
  .me-area-label {
    background:#1e293b!important; border:2px solid #22C55E!important;
    color:#fff!important; padding:6px 12px; border-radius:6px;
    font-size:14px; font-weight:bold; white-space:nowrap;
    box-shadow:0 4px 12px rgba(0,0,0,0.5); pointer-events:none;
    z-index:4000!important; text-align:center;
  }
  .leaflet-draw,.leaflet-pm-toolbar,.leaflet-top.leaflet-left { display:none!important; }
  ::-webkit-scrollbar { width:8px; }
  ::-webkit-scrollbar-track { background:#f1f5f9; }
  ::-webkit-scrollbar-thumb { background:#cbd5e1; border-radius:4px; }
  ::-webkit-scrollbar-thumb:hover { background:#94a3b8; }
`;

function GeomanInit() {
  const map = useMap();
  useEffect(() => {
    if (!map?.pm) return;
    map.options.maxZoom = 25;
    map.setMaxZoom(25);
    map.pm.addControls({
      drawPolyline:false, drawRectangle:false, drawPolygon:false,
      drawCircle:false, drawMarker:false, drawCircleMarker:false,
      drawText:false, editMode:false, dragMode:false,
      cutPolygon:false, removalMode:false, rotateMode:false,
    });
    map.pm.setGlobalOptions({ snappable:true, snapDistance:20 });
  }, [map]);
  return null;
}

const getDrawnLayers = (map) => {
  const layers = [];
  map.eachLayer((l) => {
    if (l._url || l._isObstructionLabel || l._isRectangleEdgeLabel) return;
    if (l instanceof L.Polyline || l instanceof L.Polygon ||
        l instanceof L.Circle   || l instanceof L.Marker  ||
        l instanceof L.CircleMarker) layers.push(l);
  });
  return layers;
};

const removeLayerFully = (map, layer) => {
  if (layer._obstructionCentreLabel)
    try { map.removeLayer(layer._obstructionCentreLabel); } catch (_) {}
  ;
  ['_obstructionEdgeMarkers','_rectangleEdgeMarkers'].forEach((k) =>
    (layer[k] || []).forEach((mm) => { try { map.removeLayer(mm); } catch (_) {} })
  );
  try { map.removeLayer(layer); } catch (_) {}
};

const SQ_M_TO_FT       = 10.76391;
const M_TO_FT          = 3.28084;
const pitchCorrFactor  = (deg) => (!deg || deg <= 0) ? 1 : 1 / Math.cos((deg * Math.PI) / 180);
const fmtLen           = (m)   => m >= 100 ? `${m.toFixed(1)}` : `${m.toFixed(2)}`;

export default function App() {
  const totalSteps = 3;
  const [step,    setStep]    = useState(1);
  const [material, setMaterial] = useState('Tile');
  const [pitch,    setPitch]    = useState(22);
  const [azimuth,  setAzimuth]  = useState(180);
  const [mapSource, setMapSource] = useState('Nearmap');

  // ── Measurement state ───────────────────────────────────────────────────────
  // measureType: 'none' | 'polygon' | 'circle' | 'tape'
  const [measureType,    setMeasureType]    = useState('none');
  const [roofArea,       setRoofArea]       = useState('0.00');
  const [roofAreaFt,     setRoofAreaFt]     = useState('0.00');
  const [projectedArea,  setProjectedArea]  = useState('0.00');
  const [tapeSegments,   setTapeSegments]   = useState([]);  // [{dist,distFt,bearing,running,isClosing}]

  const [activeMap,   setActiveMap]   = useState(null);
  const [measureKey,  setMeasureKey]  = useState(0);

  // ── Nearmap AI ──────────────────────────────────────────────────────────────
  const [nearmapData,          setNearmapData]          = useState(null);
  const [isLoadingNearmapData, setIsLoadingNearmapData] = useState(false);

  const handleRoofDataFetched = (data, loading) => {
    setIsLoadingNearmapData(loading);
    if (!loading && data) {
      setNearmapData(data);
      if (data.areaSqm)      setRoofArea(data.areaSqm);
      if (data.areaSqft)     setRoofAreaFt(data.areaSqft);
      if (data.projectedSqm) setProjectedArea(data.projectedSqm);
    }
  };

  const handleSetTotalDisplay     = (v) => { setRoofArea(v); setRoofAreaFt((parseFloat(v) * SQ_M_TO_FT).toFixed(2)); };
  const handleSetTotalDisplayFt   = (v) => setRoofAreaFt(v);
  const handleSetProjectedDisplay = (v) => setProjectedArea(v);
  const handleMeasureTypeChange   = (t) => { setMeasureType(t); if (t !== 'tape') setTapeSegments([]); };
  const handleTapeSegments        = (s) => setTapeSegments(s);

  const cancelTrimmerRef = useRef(null);
  const handleRegisterCancelTrimmer = (fn) => { cancelTrimmerRef.current = fn; };

  const [obstructions, setObstructions] = useState([]);
  const handleObstructionAdded  = (id, label) => setObstructions((p) => [...p, { id, label }]);
  const handleDeleteObstruction = (id) => {
    setObstructions((p) => p.filter((o) => o.id !== id));
    activeMap?.eachLayer((l) => { if (L.stamp(l) === id) removeLayerFully(activeMap, l); });
  };

  const [trimZones, setTrimZones] = useState([]);
  const handleTrimAdded  = (id, lbl) => setTrimZones((p) => [...p, { id, label:lbl }]);
  const handleDeleteTrim = (id)      => setTrimZones((p) => p.filter((t) => t.id !== id));

  const [trees, setTrees] = useState([]);
  const handleTreeAdded   = (id, label, latlng) => setTrees((p) => [...p, { id, label, latlng }]);
  const handleDeleteTree  = (id) => {
    setTrees((p) => p.filter((t) => t.id !== id));
    activeMap?.eachLayer((l) => {
      if (L.stamp(l) === id && l._isTreeMarker) try { activeMap.removeLayer(l); } catch (_) {}
    });
  };
  const handleTreeRemoved = (id) => setTrees((p) => p.filter((t) => t.id !== id));

  const [visitedSteps, setVisitedSteps] = useState(new Set([1]));
  const summaryMapContainerRef          = useRef(null);
  const [formData, setFormData]         = useState({
    firstName:'', lastName:'', phone:'', email:'',
    leadSource:'Website Enquiry', notes:'',
  });

  const NEARMAP_API_KEY = 'ZDk1YjU0NjMtMzM0ZC00YzViLTkyOGQtY2U0NzQ2YWJhOGMz';

  useEffect(() => {
    const saved = localStorage.getItem('roofing_project_draft');
    if (saved) {
      try {
        const p = JSON.parse(saved);
        if (p.formData)      setFormData(p.formData);
        if (p.material)      setMaterial(p.material);
        if (p.pitch)         setPitch(p.pitch);
        if (p.azimuth)       setAzimuth(p.azimuth);
        if (p.roofArea)      setRoofArea(p.roofArea);
        if (p.roofAreaFt)    setRoofAreaFt(p.roofAreaFt);
        if (p.projectedArea) setProjectedArea(p.projectedArea);
        if (p.measureType)   setMeasureType(p.measureType);
      } catch (_) {}
    }
  }, []);

  useEffect(() => {
    setVisitedSteps((p) => new Set([...p, step]));
    if (step === 2 && activeMap) setTimeout(() => activeMap.invalidateSize(), 50);
    if (step === 3) setTimeout(() => {
      const el = summaryMapContainerRef.current?.querySelector('.leaflet-container');
      if (el?._leaflet_map) el._leaflet_map.invalidateSize();
    }, 100);
  }, [step, activeMap]);

  const saveDraft = () =>
    localStorage.setItem('roofing_project_draft',
      JSON.stringify({ formData, material, pitch, azimuth, roofArea, roofAreaFt, projectedArea, measureType }));

  const handleNext = () => { saveDraft(); if (step < totalSteps) setStep((p) => p + 1); };
  const handleBack = () => { saveDraft(); if (step > 1)          setStep((p) => p - 1); };

  const handleUndo = () => {
    if (!activeMap) return;
    const drawn = getDrawnLayers(activeMap);
    if (drawn.length > 0) {
      const last = drawn[drawn.length - 1];
      removeLayerFully(activeMap, last);
      setObstructions((p) => p.filter((o) => o.id !== L.stamp(last)));
      if (last._isTreeMarker) setTrees((p) => p.filter((t) => t.id !== L.stamp(last)));
      setMeasureKey((p) => p + 1);
    }
  };

  const clearAll = () => {
    if (!activeMap) return;
    const orphans = [];
    activeMap.eachLayer((l) => { if (l._isObstructionLabel || l._isRectangleEdgeLabel) orphans.push(l); });
    orphans.forEach((l) => { try { activeMap.removeLayer(l); } catch (_) {} });
    activeMap.eachLayer((l) => { if (l._isTreeMarker) try { activeMap.removeLayer(l); } catch (_) {} });
    getDrawnLayers(activeMap).forEach((l) => removeLayerFully(activeMap, l));
    setObstructions([]); setTrees([]); setTrimZones([]);
    setRoofArea('0.00'); setRoofAreaFt('0.00'); setProjectedArea('0.00');
    setNearmapData(null); setIsLoadingNearmapData(false);
    setMeasureType('none'); setTapeSegments([]);
  };

  const handleRestartDesign = () => {
    clearAll();
    activeMap?.pm?.disableDraw();
    if (activeMap) activeMap.getContainer().style.cursor = '';
  };

  const handleRecalculate   = () => setMeasureKey((p) => p + 1);
  const handleZoomIn        = () => { if (!activeMap) return; const z = activeMap.getZoom(); if (z < 25) activeMap.setZoom(z + 1); };
  const handleZoomOut       = () => activeMap?.zoomOut();
  const handleCancelTrimmer = () => cancelTrimmerRef.current?.();

  // ── HUD derived values ──────────────────────────────────────────────────────
  const isArea   = measureType === 'polygon' || measureType === 'circle';
  const isTape   = measureType === 'tape';
  const hasValue = roofArea !== '0.00';
  const isNearmap= nearmapData?.areaSource === 'nearmap';
  const pitchApp = isArea && !isNearmap && pitch > 0 && hasValue;
  const factor   = pitchCorrFactor(pitch);
  const pitchPct = ((factor - 1) * 100).toFixed(1);
  const dispFt   = roofAreaFt !== '0.00' ? roofAreaFt
    : hasValue ? (parseFloat(roofArea) * SQ_M_TO_FT).toFixed(2) : '0.00';
  const tapeTotalFt = isTape ? (parseFloat(roofArea) * M_TO_FT).toFixed(2) : '0.00';

  return (
    <div style={S.app}>
      <style>{globalStyle}</style>

      <div style={S.fixedHead}>
        <UpperProgressBar currentStep={step} onClose={() => {}} onSaveDraft={saveDraft} />
      </div>

      <main style={S.main}>

        {/* ── Step 1 ──────────────────────────────────────────────────── */}
        <div style={{ ...S.scrollStep, display: step === 1 ? 'flex' : 'none' }}>
          <div style={S.inner}>
            <CustomerForm formData={formData} setFormData={setFormData} />
          </div>
          <div style={{ height:'120px', flexShrink:0 }} />
        </div>

        {/* ── Step 2 ──────────────────────────────────────────────────── */}
        <div style={{
          width:'100%', height:'100%', position:'relative', flex:1,
          display: step === 2 ? 'flex' : 'none', flexDirection:'column',
        }}>
          <LeftPanel
            activeMap={activeMap} nearmapApiKey={NEARMAP_API_KEY}
            onBack={() => setStep(1)} onRestartDesign={handleRestartDesign}
            onRecalculate={handleRecalculate} onObstructionAdded={handleObstructionAdded}
            onTreeAdded={handleTreeAdded} onTreeRemoved={handleTreeRemoved}
            onTrimAdded={handleTrimAdded} onRegisterCancelTrimmer={handleRegisterCancelTrimmer}
          />
          <RightPanel
            material={material} setMaterial={setMaterial}
            pitch={pitch}       setPitch={setPitch}
            azimuth={azimuth}   setAzimuth={setAzimuth}
            obstructions={obstructions} onDeleteObstruction={handleDeleteObstruction}
            trees={trees}               onDeleteTree={handleDeleteTree}
            roofArea={roofArea}
            trimZones={trimZones}       onDeleteTrim={handleDeleteTrim}
            nearmapData={nearmapData}
            isLoadingNearmapData={isLoadingNearmapData}
          />

          {/* ── HUD ──────────────────────────────────────────────────── */}
          <div style={S.hud}>
            <div style={{
              ...S.hudBox,
              borderColor: isTape ? '#F59E0B' : '#22C55E',
              boxShadow: isTape
                ? '0 12px 40px rgba(245,158,11,0.3)'
                : isLoadingNearmapData
                  ? '0 12px 40px rgba(251,191,36,0.4)'
                  : '0 12px 40px rgba(0,0,0,0.3)',
            }}>

              {/* ── Nothing drawn yet ── */}
              {measureType === 'none' && (
                <>
                  <div style={S.lbl}>Draw a shape to measure</div>
                  <div style={{ display:'flex', gap:'12px', marginTop:'8px', justifyContent:'center' }}>
                    <div style={S.hintGreen}>▣ Polygon<br /><span style={{ fontSize:'9px', color:'#86efac' }}>Area + Solar</span></div>
                    <div style={S.hintAmber}>📏 Line<br /><span style={{ fontSize:'9px', color:'#fde68a' }}>Tape / Perimeter</span></div>
                  </div>
                </>
              )}

              {/* ── Tape Measure ── */}
              {isTape && (
                <>
                  <div style={{ ...S.lbl, color:'#F59E0B', letterSpacing:'1.5px' }}>📏 TAPE MEASURE</div>
                  <div style={S.primary}>
                    {fmtLen(parseFloat(roofArea))}
                    <span style={{ fontSize:'16px', color:'#F59E0B' }}> m</span>
                  </div>
                  {dispFt !== '0.00' && (
                    <div style={S.secondary}>
                      {tapeTotalFt}<span style={{ fontSize:'11px', color:'#64748b' }}> ft</span>
                    </div>
                  )}

                  {/* Segment table */}
                  {tapeSegments.length > 0 && (
                    <div style={{ marginTop:'8px', borderTop:'1px solid rgba(245,158,11,0.3)', paddingTop:'8px', width:'100%' }}>
                      <div style={{ fontSize:'9px', color:'#64748b', letterSpacing:'1px', marginBottom:'4px', textAlign:'left' }}>
                        SEGMENTS (incl. closing)
                      </div>
                      {tapeSegments.map((seg, i) => (
                        <div key={i} style={{
                          display:'flex', justifyContent:'space-between', alignItems:'center',
                          padding:'2px 0',
                          borderBottom: i < tapeSegments.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
                          background: seg.isClosing ? 'rgba(249,115,22,0.08)' : 'transparent',
                          borderRadius: seg.isClosing ? '3px' : '0',
                        }}>
                          <span style={{ fontSize:'10px', color: seg.isClosing ? '#f97316' : '#94a3b8', minWidth:'34px' }}>
                            {seg.isClosing ? '↩ cls' : `#${i + 1}`}
                          </span>
                          <span style={{ fontSize:'11px', fontWeight:'700', color:'#fff', flex:1, textAlign:'center' }}>
                            {fmtLen(seg.dist)} m
                          </span>
                          <span style={{ fontSize:'10px', color: seg.isClosing ? '#fdba74' : '#fde68a', flex:1, textAlign:'center' }}>
                            {seg.distFt.toFixed(2)} ft
                          </span>
                          <span style={{ fontSize:'9px', color:'#64748b', minWidth:'32px', textAlign:'right' }}>
                            {seg.bearing}°
                          </span>
                        </div>
                      ))}
                      {/* Total row */}
                      <div style={{
                        marginTop:'4px', padding:'3px 6px',
                        background:'rgba(245,158,11,0.12)', borderRadius:'4px',
                        display:'flex', justifyContent:'space-between',
                      }}>
                        <span style={{ fontSize:'10px', color:'#F59E0B', fontWeight:'700' }}>Total</span>
                        <span style={{ fontSize:'10px', color:'#fff', fontWeight:'900' }}>
                          {fmtLen(parseFloat(roofArea))} m
                        </span>
                        <span style={{ fontSize:'10px', color:'#fde68a', fontWeight:'700' }}>
                          {tapeTotalFt} ft
                        </span>
                      </div>
                    </div>
                  )}

                  <div style={{
                    marginTop:'8px', background:'rgba(245,158,11,0.10)',
                    border:'1px solid rgba(245,158,11,0.25)', borderRadius:'6px',
                    padding:'4px 8px', fontSize:'10px', color:'#92400e', lineHeight:1.5,
                  }}>
                    Tape measures <strong>perimeter length</strong>.<br />
                    Use <span style={{ color:'#22C55E' }}>▣ Polygon</span> for roof <strong>area</strong>.
                  </div>
                </>
              )}

              {/* ── Area (polygon / circle) ── */}
              {isArea && (
                <>
                  <div style={S.lbl}>
                    {isLoadingNearmapData
                      ? '⟳  Querying Nearmap AI…'
                      : isNearmap
                        ? '✓  Nearmap LiDAR — True 3D Area'
                        : pitchApp
                          ? `📐  Geodesic + Pitch ${pitch}° Correction`
                          : 'Measured Area'}
                  </div>
                  <div style={S.primary}>
                    {roofArea}<span style={S.unit}> m²</span>
                  </div>
                  {dispFt !== '0.00' && (
                    <div style={S.secondary}>
                      {dispFt}<span style={{ fontSize:'11px', color:'#64748b' }}> ft²</span>
                    </div>
                  )}
                  {pitchApp && projectedArea !== '0.00' && (
                    <div style={S.breakdown}>
                      <span style={{ color:'#fbbf24' }}>Pitch {pitch}°</span>
                      {' × '}<span style={{ color:'#f97316' }}>{factor.toFixed(3)}</span>
                      {' (+'}<span style={{ color:'#f97316' }}>{pitchPct}%</span>
                      {') · Projected: '}<span style={{ color:'#94a3b8' }}>{projectedArea} m²</span>
                    </div>
                  )}
                  {!isLoadingNearmapData && isNearmap && (
                    <div style={S.breakdown}>
                      {nearmapData.pitch    !== null && <span style={{ color:'#fbbf24', marginRight:'6px' }}>Pitch: {nearmapData.pitch}°</span>}
                      {nearmapData.material && <span style={{ color:'#818cf8' }}>{nearmapData.material}</span>}
                      {nearmapData.confidence !== null && <span style={{ color:'#22C55E', marginLeft:'6px' }}>{nearmapData.confidence}% conf.</span>}
                    </div>
                  )}
                  {isLoadingNearmapData && (
                    <div style={{ fontSize:'10px', color:'#FF6B35', marginTop:'2px' }}>Fetching Nearmap AI roof data…</div>
                  )}
                </>
              )}

            </div>
          </div>
          {/* ── End HUD ───────────────────────────────────────────────── */}

          <BottomToolbar
            mapSource={mapSource} setMapSource={setMapSource}
            activeMap={activeMap}
            onDrawLine={() => activeMap?.pm.enableDraw('Line')}
            onDrawArea={() => activeMap?.pm.enableDraw('Polygon')}
            onUndo={handleUndo}
            onClear={clearAll}
            onZoomIn={handleZoomIn}
            onZoomOut={handleZoomOut}
            onRecalculate={handleRecalculate}
            onCancelTrimmer={handleCancelTrimmer}
          />

          <div style={{ width:'100%', height:'100%' }}>
            <MapContainer
              center={[-33.8688, 151.2093]}
              zoom={20} minZoom={1} maxZoom={25}
              style={{ width:'100%', height:'100%' }}
              zoomControl={false}
              whenReady={(e) => { e.target.options.maxZoom = 25; setActiveMap(e.target); }}
            >
              <TileLayer
                url={`https://api.nearmap.com/tiles/v3/Vert/{z}/{x}/{y}.jpg?apikey=${NEARMAP_API_KEY}`}
                minZoom={1} maxZoom={25} maxNativeZoom={21} tileSize={256}
              />
              <GeomanInit />
              <MeasurementEngine
                key={measureKey}
                setTotalDisplay={handleSetTotalDisplay}
                setTotalDisplayFt={handleSetTotalDisplayFt}
                setProjectedDisplay={handleSetProjectedDisplay}
                onMeasureTypeChange={handleMeasureTypeChange}
                onTapeSegments={handleTapeSegments}
                nearmapApiKey={NEARMAP_API_KEY}
                onRoofDataFetched={handleRoofDataFetched}
                pitchDeg={pitch}
              />
            </MapContainer>
          </div>
        </div>

        {/* ── Step 3 ──────────────────────────────────────────────────── */}
        <div
          ref={summaryMapContainerRef}
          style={{
            flex:1, width:'100%',
            display: step === 3 ? 'flex' : 'none',
            flexDirection:'column', overflow:'hidden',
          }}
        >
          {visitedSteps.has(3) && (
            <div style={{ flex:1, width:'100%', position:'relative' }}>
              <FullSummaryMap
                NEARMAP_API_KEY={NEARMAP_API_KEY}
                roofArea={roofArea}
                isActive={step === 3}
              />
            </div>
          )}
        </div>

      </main>

      <div style={S.fixedFoot}>
        <StepNavigation
          step={step} totalSteps={totalSteps}
          handleBack={handleBack} handleNext={handleNext}
          saveDraft={saveDraft}
        />
      </div>
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const S = {
  app:        { width:'100vw', height:'100vh', display:'flex', flexDirection:'column', backgroundColor:'#F8FAFC', position:'relative' },
  fixedHead:  { width:'100%', flexShrink:0, zIndex:5000 },
  fixedFoot:  { width:'100%', flexShrink:0, zIndex:5000 },
  main:       { flex:1, width:'100%', position:'relative', overflow:'hidden', display:'flex', flexDirection:'column' },
  scrollStep: { flex:1, width:'100%', overflowY:'auto', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'flex-start', paddingTop:'32px' },
  inner:      { width:'100%', maxWidth:'1200px', padding:'0 20px' },
  hud:        { position:'absolute', top:'20px', left:'50%', transform:'translateX(-50%)', zIndex:4000, pointerEvents:'none' },
  hudBox:     { backgroundColor:'rgba(15,23,42,0.93)', padding:'12px 20px', borderRadius:'16px', border:'2px solid #22C55E', textAlign:'center', backdropFilter:'blur(10px)', minWidth:'240px', maxWidth:'400px', transition:'border-color 0.3s,box-shadow 0.3s' },
  lbl:        { fontSize:'10px', color:'#94a3b8', letterSpacing:'0.8px', fontWeight:'700', fontFamily:"'Inter',sans-serif", textTransform:'uppercase', marginBottom:'2px' },
  primary:    { fontSize:'26px', fontWeight:'900', color:'#fff', fontFamily:"'Urbanist',sans-serif", lineHeight:1.1 },
  unit:       { fontSize:'16px', color:'#22C55E' },
  secondary:  { fontSize:'14px', fontWeight:'600', color:'#94a3b8', fontFamily:"'Urbanist',sans-serif", marginTop:'2px' },
  breakdown:  { fontSize:'10px', color:'#64748b', fontFamily:"'Inter',sans-serif", marginTop:'4px', lineHeight:1.6 },
  hintGreen:  { fontSize:'11px', fontWeight:'700', color:'#22C55E', padding:'6px 10px', background:'rgba(34,197,94,0.1)', borderRadius:'8px', border:'1px solid rgba(34,197,94,0.3)', lineHeight:1.6, textAlign:'center' },
  hintAmber:  { fontSize:'11px', fontWeight:'700', color:'#F59E0B', padding:'6px 10px', background:'rgba(245,158,11,0.1)', borderRadius:'8px', border:'1px solid rgba(245,158,11,0.3)', lineHeight:1.6, textAlign:'center' },
};