import { createPortal } from 'react-dom';

function PanelsMapLayer({panels,setPanels,activeAction,selectedPanelIds,setSelectedPanelIds,isHoveringUI,onPanelCountChange,visible,onPanelCopySource,sharedArmGuard,solarMounting,solarSlope}){
  const map=useMap();
  const[,forceUpdate]=useState(0);
  const activeRef=useRef(activeAction);
  activeRef.current=activeAction;

  // ── Persistent DOM container mounted into Leaflet's overlayPane ──
  // Living inside overlayPane means Leaflet's own zoom-animation transform
  // moves/scales our SVG in lockstep with the tiles — no per-frame JS loop.
  const containerRef=useRef(null);
  if(!containerRef.current){
    const el=L.DomUtil.create('div','leaflet-panels-pane');
    el.style.position='absolute';
    el.style.top='0';
    el.style.left='0';
    el.style.transformOrigin='0 0';
    containerRef.current=el;
  }

  useEffect(()=>{
    if(!map)return;
    const pane=map.getPanes().overlayPane;
    pane.appendChild(containerRef.current);

    // During an animated zoom Leaflet fires zoomanim BEFORE applying its pane
    // transform; we apply the matching scale+offset so the SVG tracks the tiles.
    const onZoomAnim=e=>{
      const scale=map.getZoomScale(e.zoom,map.getZoom());
      const offset=map._latLngToNewLayerPoint(
        map.layerPointToLatLng(L.point(0,0)),
        e.zoom,
        e.center
      );
      L.DomUtil.setTransform(containerRef.current,offset,scale);
    };
    const onZoomEnd=()=>{
      // Clear transform and re-render the SVG fresh at the settled zoom.
      L.DomUtil.setTransform(containerRef.current,L.point(0,0),1);
      forceUpdate(n=>n+1);
    };
    const onViewReset=()=>onZoomEnd();

    map.on('zoomanim',onZoomAnim);
    map.on('zoomend',onZoomEnd);
    map.on('viewreset moveend move',onViewReset);

    return()=>{
      map.off('zoomanim',onZoomAnim);
      map.off('zoomend',onZoomEnd);
      map.off('viewreset moveend move',onViewReset);
      try{pane.removeChild(containerRef.current);}catch(_){}
    };
  },[map]);

  const handlePlaceAdjacent=useCallback((id,direction)=>{
    const src=panels.find(p=>p.id===id);
    if(!src)return;
    const rotRad=((src.rotation||0)*Math.PI)/180;
    const srcPortrait=src.orientation==='portrait';
    const rStep=rowStepForMount(solarMounting);
    const colStep=srcPortrait?PANEL_H_M+PANEL_GAP_M:PANEL_W_M+PANEL_GAP_M;
    const rowStep=srcPortrait?PANEL_W_M+PANEL_GAP_M:rStep;
    let lx=0,ly=0;
    if(direction==='right')  lx =  colStep;
    else if(direction==='left')   lx = -colStep;
    else if(direction==='bottom') ly =  rowStep;
    else if(direction==='top')    ly = -rowStep;
    const dxM=lx*Math.cos(rotRad)-ly*Math.sin(rotRad);
    const dyM=lx*Math.sin(rotRad)+ly*Math.cos(rotRad);
    const newLat=src.lat-mToDegLat(dyM);
    const newLng=src.lng+mToDegLng(dxM,src.lat);

    const MIN_DIST=Math.min(PANEL_W_M,PANEL_H_M)*0.6;
    const overlaps=panels.some(p=>{
      const dLat=(p.lat-newLat)*111320;
      const dLng=(p.lng-newLng)*111320*Math.cos((p.lat*Math.PI)/180);
      return Math.sqrt(dLat*dLat+dLng*dLng)<MIN_DIST;
    });
    if(overlaps)return;

    const np={...src,id:`${Date.now()}_${Math.random()}`,lat:newLat,lng:newLng};
    setPanels(prev=>[...prev,np]);
    setSelectedPanelIds(new Set([np.id]));
    onPanelCountChange?.(1);
  },[panels,setPanels,setSelectedPanelIds,onPanelCountChange,solarMounting]);

  const handlePanelClick=useCallback((id,shiftKey=false)=>{
    if(isHoveringUI)return;
    const action=activeRef.current;
    if(action==='Delete'){setPanels(prev=>prev.filter(p=>p.id!==id));setSelectedPanelIds(new Set());onPanelCountChange?.(-1);return;}
    if(action==='Copy'){onPanelCopySource?.(id);return;}
    if(action==='Select'||shiftKey){
      setSelectedPanelIds(prev=>{const s=new Set(prev);s.has(id)?s.delete(id):s.add(id);return s;});
    } else {
      setSelectedPanelIds(new Set([id]));
    }
  },[isHoveringUI,setPanels,setSelectedPanelIds,onPanelCountChange,onPanelCopySource]);

  const handleDragStart=useCallback((id)=>{
    if(activeRef.current==='Select')return;
    setSelectedPanelIds(new Set([id]));
  },[setSelectedPanelIds]);
  const handleDragging=useCallback((id,dx,dy)=>{
    setPanels(prev=>prev.map(p=>{
      if(p.id!==id)return p;
      const cur=map.latLngToContainerPoint([p.lat,p.lng]);
      const ll=map.containerPointToLatLng(L.point(cur.x+dx,cur.y+dy));
      return{...p,lat:ll.lat,lng:ll.lng};
    }));
  },[map,setPanels]);
  const handleDragEnd=useCallback(()=>{},[]);

  if(!visible||panels.length===0)return null;

  // Positions in LAYER-POINT space (overlayPane's coordinate system). Stable
  // through the zoom animation because Leaflet's pane transform does the work.
  const mapSize=map.getSize();
  const origin=map.containerPointToLayerPoint([0,0]);
  const panelPos=panels.reduce((acc,p)=>{
    const ce=map.latLngToLayerPoint([p.lat,p.lng]);
    const p1w=map.latLngToLayerPoint([p.lat,p.lng+mToDegLng(1,p.lat)]);
    const p1h=map.latLngToLayerPoint([p.lat+mToDegLat(1),p.lng]);
    acc[p.id]={cx:ce.x,cy:ce.y,pw:PANEL_W_M*Math.abs(p1w.x-ce.x),ph:PANEL_H_M*Math.abs(p1h.y-ce.y)};
    return acc;
  },{});

  const svg=(
    <svg
      style={{position:'absolute',top:0,left:0,width:'100%',height:'100%',overflow:'visible',pointerEvents:'auto',zIndex:400}}
      viewBox={`${origin.x} ${origin.y} ${mapSize.x} ${mapSize.y}`}
      width={mapSize.x}
      height={mapSize.y}
    >
      {panels.map((panel,idx)=>(
        <SolarPanelSVG
          key={panel.id}
          panel={panel}
          pos={panelPos[panel.id]}
          solarMounting={solarMounting}
          solarSlope={solarSlope}
          isSelected={selectedPanelIds.has(panel.id)}
          isLast={idx===panels.length-1}
          map={map}
          allPanels={panels}
          onClick={handlePanelClick}
          onDragStart={handleDragStart}
          onDragging={handleDragging}
          onDragEnd={handleDragEnd}
          onPlaceAdjacent={handlePlaceAdjacent}
          sharedArmGuard={sharedArmGuard}
        />
      ))}
    </svg>
  );

  return createPortal(svg,containerRef.current);
}