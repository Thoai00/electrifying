import React, { useEffect, useState, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, GeoJSON, useMapEvents, useMap } from 'react-leaflet';
import * as THREE from 'three';
import 'leaflet/dist/leaflet.css';
import MapToolbar from './step_three/MapToolbar';
import LeftSide from './step_three/LeftSide';
import RightSide from './step_three/RightSide';
import ProductSelectorModal from './step_three/leftside/ProductSelectorModal';

// ─── Panel constants ──────────────────────────────────────────────────────────
const PANEL_W   = 22;    // px width  of one panel in screen space
const PANEL_H   = 34;    // px height of one panel in screen space
const PANELS_PER_ROW = 1; // one panel per click

// ─── Hand Icon ────────────────────────────────────────────────────────────────
const HandIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path d="M8 14.5714L6.17716 12.8354C5.53522 12.224 4.51329 12.2705 3.92953 12.9377C3.40196 13.5406 3.41749 14.4453 3.96544 15.0298L9.90739 21.3679C10.2855 21.7712 10.8127 22 11.3655 22C12.4505 22 14.2343 22 16 22C18.4 22 20 20 20 18C20 18 20 11.1429 20 9.42857"
      stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M17 9.99995C17 9.99995 17 9.87483 17 9.42852C17 7.1428 20 7.1428 20 9.42852"
      stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M14 9.99998C14 9.99998 14 9.17832 14 8.2857C14 5.99998 17 5.99998 17 8.2857C17 8.50885 17 9.2054 17 9.42855C17 9.87487 17 9.99998 17 9.99998"
      stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M11 10.0001C11 10.0001 11 8.61584 11 7.50005C11 5.21434 14 5.21434 14 7.50005C14 7.50005 14 8.06261 14 8.28577C14 9.17839 14 10.0001 14 10.0001"
      stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M8 14.5714V3.5C8 2.67157 8.67157 2 9.5 2C10.3284 2 11 2.67056 11 3.49899C11 4.68968 11 6.34156 11 7.5C11 8.61578 11 10 11 10"
      stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

// ─── Ghost cursor ─────────────────────────────────────────────────────────────
const AddCursor = ({ x, y }) => (
  <div style={{
    position: 'fixed',
    left: x,
    top: y,
    pointerEvents: 'none',
    zIndex: 9999,
    display: 'flex',
    alignItems: 'flex-end',
    transform: 'translate(-12px, -65px)',
  }}>
    <div style={{ position: 'relative' }}>
      <div style={{
        width:  '50px',
        height: '75px',
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: '12px',
        backdropFilter: 'blur(2px)',
        border: '1px solid rgba(255,255,255,0.1)',
      }} />
      <div style={{ position: 'absolute', bottom: '-8px', right: '5px' }}>
        <HandIcon />
      </div>
    </div>
    <div style={{
      marginLeft: '12px',
      marginBottom: '4px',
      color: 'white',
      fontSize: '14px',
      fontWeight: '400',
      fontFamily: 'sans-serif',
      lineHeight: '1.2',
      textShadow: '0 1px 2px rgba(0,0,0,0.5)',
      whiteSpace: 'nowrap',
    }}>
      Click to place panel
    </div>
  </div>
);

// ─── Three.js overlay ─────────────────────────────────────────────────────────
const ThreeOverlay = ({
  panels,
  setPanels,
  activeAction,
  selectedPanelId,
  setSelectedPanelId,
  isHoveringUI,
  onPanelCountChange,
}) => {
  const mountRef        = useRef(null);
  const rendererRef     = useRef(null);
  const sceneRef        = useRef(null);
  const cameraRef       = useRef(null);
  const panelMeshesRef  = useRef({});
  const animFrameRef    = useRef(null);
  const isDraggingRef   = useRef(false);
  const dragOffsetRef   = useRef({ x: 0, y: 0 });
  const dragPanelIdRef  = useRef(null);

  const panelsRef          = useRef(panels);
  const activeActionRef    = useRef(activeAction);
  const selectedIdRef      = useRef(selectedPanelId);
  useEffect(() => { panelsRef.current = panels; },             [panels]);
  useEffect(() => { activeActionRef.current = activeAction; }, [activeAction]);
  useEffect(() => { selectedIdRef.current = selectedPanelId; },[selectedPanelId]);

  const map    = useMap();
  const mapRef = useRef(map);
  useEffect(() => { mapRef.current = map; }, [map]);

  const project = useCallback((panel) => {
    if (!mapRef.current) return null;
    return mapRef.current.latLngToContainerPoint([panel.lat, panel.lng]);
  }, []);

  // Init WebGL renderer
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    const W = container.offsetWidth;
    const H = container.offsetHeight;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(W, H);
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.OrthographicCamera(0, W, 0, H, -100, 100);
    camera.position.z = 10;
    cameraRef.current = camera;

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const dir = new THREE.DirectionalLight(0xffffff, 0.5);
    dir.position.set(0.5, 0.5, 2);
    scene.add(dir);

    let live = true;
    const loop = () => {
      if (!live) return;
      animFrameRef.current = requestAnimationFrame(loop);
      renderer.render(scene, camera);
    };
    loop();

    const onResize = () => {
      const nW = container.offsetWidth;
      const nH = container.offsetHeight;
      renderer.setSize(nW, nH);
      camera.right  = nW;
      camera.bottom = nH;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    return () => {
      live = false;
      cancelAnimationFrame(animFrameRef.current);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (container.contains(renderer.domElement))
        container.removeChild(renderer.domElement);
    };
  }, []);

  // Build one panel mesh
  const buildMesh = useCallback((panel, sp) => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (panelMeshesRef.current[panel.id]) {
      scene.remove(panelMeshesRef.current[panel.id]);
    }

    const W  = PANEL_W;
    const H  = PANEL_H;
    const gW = W - 2;
    const gH = H - 2;
    const group = new THREE.Group();

    group.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(W, H, 2.5),
        new THREE.MeshLambertMaterial({ color: 0x2a3a4a })
      )
    );

    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(gW, gH, 1.5),
      new THREE.MeshLambertMaterial({ color: 0x0d2840, transparent: true, opacity: 0.97 })
    );
    glass.position.z = 0.6;
    group.add(glass);

    const lineMat = new THREE.LineBasicMaterial({ color: 0x2a6090, transparent: true, opacity: 0.65 });
    const ROWS = 6, COLS = 3;
    for (let r = 1; r < ROWS; r++) {
      const y  = -gH / 2 + (gH / ROWS) * r;
      const g  = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-gW / 2, y, 2),
        new THREE.Vector3( gW / 2, y, 2),
      ]);
      group.add(new THREE.Line(g, lineMat));
    }
    for (let c = 1; c < COLS; c++) {
      const x  = -gW / 2 + (gW / COLS) * c;
      const g  = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x, -gH / 2, 2),
        new THREE.Vector3(x,  gH / 2, 2),
      ]);
      group.add(new THREE.Line(g, lineMat));
    }

    const busG = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -gH / 2, 2.2),
      new THREE.Vector3(0,  gH / 2, 2.2),
    ]);
    group.add(
      new THREE.Line(busG,
        new THREE.LineBasicMaterial({ color: 0x6aadd5, transparent: true, opacity: 0.4 }))
    );

    if (selectedIdRef.current === panel.id) {
      const hlGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(W + 6, H + 6, 3));
      const hlMesh = new THREE.LineSegments(
        hlGeo,
        new THREE.LineBasicMaterial({ color: 0x4e61f6, linewidth: 2 })
      );
      hlMesh.position.z = 0.5;
      group.add(hlMesh);

      const dotMat = new THREE.MeshBasicMaterial({ color: 0x4e61f6 });
      const dotGeo = new THREE.CircleGeometry(1.8, 8);
      [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([sx,sy]) => {
        const dot = new THREE.Mesh(dotGeo, dotMat);
        dot.position.set(sx*(W/2+1), sy*(H/2+1), 3);
        group.add(dot);
      });
    }

    group.rotation.z    = (panel.rotation * Math.PI) / 180;
    group.position.set(sp.x, sp.y, 0);
    group.userData      = { panelId: panel.id };

    scene.add(group);
    panelMeshesRef.current[panel.id] = group;
  }, []);

  // Sync scene on panels state change
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !mapRef.current) return;

    const liveIds = new Set(panels.map(p => p.id));
    Object.keys(panelMeshesRef.current).forEach(id => {
      if (!liveIds.has(id)) {
        scene.remove(panelMeshesRef.current[id]);
        delete panelMeshesRef.current[id];
      }
    });

    panels.forEach(p => {
      const sp = project(p);
      if (sp) buildMesh(p, sp);
    });
  }, [panels, project, buildMesh]);

  // Re-project on map move/zoom
  const syncPositions = useCallback(() => {
    panelsRef.current.forEach(p => {
      const mesh = panelMeshesRef.current[p.id];
      if (!mesh || !mapRef.current) return;
      const sp = mapRef.current.latLngToContainerPoint([p.lat, p.lng]);
      mesh.position.set(sp.x, sp.y, 0);
    });
  }, []);

  useMapEvents({ move: syncPositions, zoom: syncPositions, viewreset: syncPositions });

  // AABB hit-test
  const hitTest = useCallback((e) => {
    const rect = mountRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const cur = panelsRef.current;
    for (let i = cur.length - 1; i >= 0; i--) {
      const p    = cur[i];
      const mesh = panelMeshesRef.current[p.id];
      if (!mesh) continue;
      const hw = PANEL_W / 2 + 5;
      const hh = PANEL_H / 2 + 5;
      if (
        mx >= mesh.position.x - hw && mx <= mesh.position.x + hw &&
        my >= mesh.position.y - hh && my <= mesh.position.y + hh
      ) return p.id;
    }
    return null;
  }, []);

  const onMouseDown = useCallback((e) => {
    if (isHoveringUI) return;
    const hitId = hitTest(e);
    if (!hitId) return;
    e.preventDefault();
    e.stopPropagation();

    const action = activeActionRef.current;

    if (action === 'Delete') {
      setPanels(prev => prev.filter(p => p.id !== hitId));
      setSelectedPanelId(null);
      if (onPanelCountChange) onPanelCountChange(-1);
      return;
    }

    if (action === 'Copy') {
      if (!mapRef.current) return;
      setPanels(prev => {
        const src = prev.find(p => p.id === hitId);
        if (!src) return prev;
        const srcSP   = mapRef.current.latLngToContainerPoint([src.lat, src.lng]);
        const newSP   = { x: srcSP.x + 60, y: srcSP.y + 60 };
        const newLL   = mapRef.current.containerPointToLatLng([newSP.x, newSP.y]);
        return [...prev, { ...src, id: `${Date.now()}`, lat: newLL.lat, lng: newLL.lng }];
      });
      if (onPanelCountChange) onPanelCountChange(1);
      return;
    }

    setSelectedPanelId(hitId);
    isDraggingRef.current  = true;
    dragPanelIdRef.current = hitId;
    const mesh = panelMeshesRef.current[hitId];
    const rect = mountRef.current.getBoundingClientRect();
    dragOffsetRef.current = {
      x: e.clientX - rect.left - mesh.position.x,
      y: e.clientY - rect.top  - mesh.position.y,
    };
  }, [isHoveringUI, hitTest, setPanels, setSelectedPanelId, onPanelCountChange]);

  const onMouseMove = useCallback((e) => {
    if (!isDraggingRef.current || !dragPanelIdRef.current || !mapRef.current) return;
    const rect = mountRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left - dragOffsetRef.current.x;
    const my = e.clientY - rect.top  - dragOffsetRef.current.y;

    const mesh = panelMeshesRef.current[dragPanelIdRef.current];
    if (mesh) mesh.position.set(mx, my, 0);

    const ll = mapRef.current.containerPointToLatLng([mx, my]);
    setPanels(prev =>
      prev.map(p => p.id === dragPanelIdRef.current ? { ...p, lat: ll.lat, lng: ll.lng } : p)
    );
  }, [setPanels]);

  const onMouseUp = useCallback(() => {
    isDraggingRef.current  = false;
    dragPanelIdRef.current = null;
  }, []);

  const cursorStyle =
    activeAction === 'Delete' ? 'no-drop'
    : activeAction === 'Copy' ? 'copy'
    : panels.length > 0       ? 'grab'
    : 'default';

  return (
    <div
      ref={mountRef}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: panels.length > 0 ? 'auto' : 'none',
        zIndex: 1000,
        cursor: cursorStyle,
      }}
    />
  );
};

// ─── Map click: place single panel ───────────────────────────────────────────
const MapClickHandler = ({ onMapClick, enabled }) => {
  useMapEvents({
    click(e) { if (enabled) onMapClick(e); },
  });
  return null;
};

// ─── Main FullSummaryMap ──────────────────────────────────────────────────────
const FullSummaryMap = ({ NEARMAP_API_KEY, roofArea }) => {
  const [geoData,         setGeoData]         = useState(null);
  const [panels,          setPanels]          = useState([]);
  const [panelCount,      setPanelCount]      = useState(0);
  const [isEfficiencyOn,  setIsEfficiencyOn]  = useState(true);
  const [isSpacingOn,     setIsSpacingOn]     = useState(true);
  const [activeAction,    setActiveAction]    = useState(null);
  const [mousePos,        setMousePos]        = useState({ x: 0, y: 0 });
  const [isHoveringUI,    setIsHoveringUI]    = useState(false);
  const [activeTab,       setActiveTab]       = useState(null);
  const [isDropdownOpen,  setIsDropdownOpen]  = useState(false);
  const [isModalOpen,     setIsModalOpen]     = useState(false);
  const [selectedPanelId, setSelectedPanelId] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [placingPanel,    setPlacingPanel]    = useState(false);

  const mapRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem('roofing_map_layers');
    if (saved) setGeoData(JSON.parse(saved));
    const onMove = (e) => setMousePos({ x: e.clientX, y: e.clientY });
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  const handleAddPanel = () => {
    setIsModalOpen(true);
    setActiveAction('Add');
  };

  const handleProductSelected = (product) => {
    setSelectedProduct(product);
    setIsModalOpen(false);
    setPlacingPanel(true);
  };

  // Place a single panel on click
  const handleMapClick = useCallback((leafletEvent) => {
    if (!placingPanel || !selectedProduct) return;
    const map    = mapRef.current;
    if (!map) return;

    const latlng = leafletEvent.latlng;
    const now    = Date.now();

    const newPanel = {
      id:       `${now}_0`,
      lat:      latlng.lat,
      lng:      latlng.lng,
      width:    PANEL_W,
      height:   PANEL_H,
      rotation: 0,
      selected: false,
      product:  selectedProduct,
    };

    setPanels(prev => [...prev, newPanel]);
    setPanelCount(prev => prev + 1);
    setPlacingPanel(false);
    setSelectedPanelId(newPanel.id);
    setActiveAction(null);
  }, [placingPanel, selectedProduct]);

  const handleRotatePanel = () => {
    if (!selectedPanelId) return;
    setPanels(prev =>
      prev.map(p => p.id === selectedPanelId
        ? { ...p, rotation: (p.rotation + 15) % 360 }
        : p
      )
    );
    setActiveAction('Rotate');
  };

  const handleDeletePanel = () => {
    if (selectedPanelId) {
      setPanels(prev => prev.filter(p => p.id !== selectedPanelId));
      setPanelCount(prev => Math.max(0, prev - 1));
      setSelectedPanelId(null);
      setActiveAction(null);
    } else {
      setActiveAction('Delete');
    }
  };

  const handleCopyPanel = () => {
    if (!selectedPanelId) {
      setActiveAction('Copy');
      return;
    }
    const src = panels.find(p => p.id === selectedPanelId);
    if (!src || !mapRef.current) return;

    const map    = mapRef.current;
    const srcSP  = map.latLngToContainerPoint([src.lat, src.lng]);
    const newSP  = { x: srcSP.x + 60, y: srcSP.y + 60 };
    const newLL  = map.containerPointToLatLng([newSP.x, newSP.y]);
    const newPanel = { ...src, id: `${Date.now()}`, lat: newLL.lat, lng: newLL.lng };

    setPanels(prev => [...prev, newPanel]);
    setPanelCount(prev => prev + 1);
    setSelectedPanelId(newPanel.id);
  };

  const handlePanelCountDelta = (delta) =>
    setPanelCount(prev => Math.max(0, prev + delta));

  const showCursor = (activeAction === 'Add' || placingPanel) && !isHoveringUI && !isModalOpen;

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative', backgroundColor: '#0f172a', overflow: 'hidden' }}>

      <div style={{ width: '100%', height: '100%', cursor: showCursor ? 'none' : 'auto' }}>
        <MapContainer
          center={[-33.8688, 151.2093]}
          zoom={20}
          minZoom={1}
          maxZoom={25}
          zoomControl={false}
          attributionControl={false}
          style={{ width: '100%', height: '100%' }}
          ref={mapRef}
        >
          <TileLayer
            url={`https://api.nearmap.com/tiles/v3/Vert/{z}/{x}/{y}.jpg?apikey=${NEARMAP_API_KEY}`}
            minZoom={1}
            maxZoom={25}
            maxNativeZoom={21}
            tileSize={256}
          />
          {geoData && (
            <GeoJSON
              data={geoData}
              style={{ color: '#3b82f6', weight: 4, fillColor: '#3b82f6', fillOpacity: 0.3 }}
            />
          )}

          <MapClickHandler onMapClick={handleMapClick} enabled={placingPanel} />

          <ThreeOverlay
            panels={panels}
            setPanels={setPanels}
            activeAction={activeAction}
            selectedPanelId={selectedPanelId}
            setSelectedPanelId={setSelectedPanelId}
            isHoveringUI={isHoveringUI}
            onPanelCountChange={handlePanelCountDelta}
          />
        </MapContainer>
      </div>

      {showCursor && <AddCursor x={mousePos.x} y={mousePos.y} />}

      {!isModalOpen && (
        <>
          {/* Floating area badge */}
          <div
            style={floatingSummaryStyle}
            onMouseEnter={() => setIsHoveringUI(true)}
            onMouseLeave={() => setIsHoveringUI(false)}
          >
            <div style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 800, letterSpacing: '0.5px', textAlign: 'center' }}>
              TOTAL AREA
            </div>
            <div style={{ fontSize: '24px', fontWeight: 900, color: '#fff', textAlign: 'center' }}>
              {roofArea} <span style={{ fontSize: '14px', color: '#3b82f6' }}>m²</span>
            </div>
            {roofArea && roofArea !== '0.00' && (
              <div style={{ fontSize: '13px', fontWeight: 600, color: '#64748b', textAlign: 'center' }}>
                {(parseFloat(roofArea) * 10.7639).toFixed(2)} <span style={{ fontSize: '11px' }}>ft²</span>
              </div>
            )}
          </div>

          <LeftSide
            activeTab={activeTab}
            isDropdownOpen={isDropdownOpen}
            setIsDropdownOpen={setIsDropdownOpen}
            setIsHoveringUI={setIsHoveringUI}
            setIsModalOpen={setIsModalOpen}
          />

          <RightSide
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            setIsDropdownOpen={setIsDropdownOpen}
            setIsHoveringUI={setIsHoveringUI}
          />

          <MapToolbar
            panelCount={panelCount}
            activeAction={activeAction}
            setActiveAction={setActiveAction}
            handleAddPanel={handleAddPanel}
            handleDeletePanel={handleDeletePanel}
            handleRotatePanel={handleRotatePanel}
            handleCopyPanel={handleCopyPanel}
            isEfficiencyOn={isEfficiencyOn}
            setIsEfficiencyOn={setIsEfficiencyOn}
            isSpacingOn={isSpacingOn}
            setIsSpacingOn={setIsSpacingOn}
            setIsHoveringUI={setIsHoveringUI}
          />
          {/* Selected panel badge REMOVED — toolbar handles all actions */}
        </>
      )}

      <ProductSelectorModal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setActiveAction(null); }}
        activeTab={activeTab}
        onProductSelected={handleProductSelected}
      />
    </div>
  );
};

// ─── Styles ────────────────────────────────────────────────────────────────────

const floatingSummaryStyle = {
  position: 'absolute', top: '20px', left: '50%', transform: 'translateX(-50%)',
  zIndex: 4000, backgroundColor: 'rgba(15,23,42,0.85)',
  padding: '10px 30px', borderRadius: '12px',
  border: '1px solid #334155', backdropFilter: 'blur(8px)',
  boxShadow: '0 8px 24px rgba(0,0,0,0.3)', minWidth: '160px', cursor: 'default',
};

export default FullSummaryMap;