import { useRef, useState, useCallback, useEffect } from 'react';
import L from 'leaflet';

// ─────────────────────────────────────────────────────────────────────────────
// TILE MATH
// ─────────────────────────────────────────────────────────────────────────────
function lngToTileX(lng, zoom) {
  return Math.floor(((lng + 180) / 360) * Math.pow(2, zoom));
}
function latToTileY(lat, zoom) {
  const r = (lat * Math.PI) / 180;
  return Math.floor(
    ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * Math.pow(2, zoom)
  );
}
function tileToLng(x, zoom) {
  return (x / Math.pow(2, zoom)) * 360 - 180;
}
function tileToLat(y, zoom) {
  const n = Math.PI - (2 * Math.PI * y) / Math.pow(2, zoom);
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
}

// ─────────────────────────────────────────────────────────────────────────────
// POINT IN POLYGON — pixel-space ray-casting
// ─────────────────────────────────────────────────────────────────────────────
function pipPx(px, py, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i].x, yi = ring[i].y;
    const xj = ring[j].x, yj = ring[j].y;
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}

// ─────────────────────────────────────────────────────────────────────────────
// IMPROVED INPAINTING
// Multi-pass IDW with wide search radius + feathered edge blend + stronger blur
// ─────────────────────────────────────────────────────────────────────────────
function inpaintCanvas(ctx, maskSet, maskPixels, width, height) {
  if (!maskPixels.length) return false;

  const imageData = ctx.getImageData(0, 0, width, height);
  const d = imageData.data;

  // ── 1. Collect border band — pixels within BORDER_W of mask edge ──────────
  const BORDER_W = 20;  // sample ring width (pixels)
  const seenBorder = new Set();
  const border = [];

  for (const [px, py] of maskPixels) {
    for (let dy = -BORDER_W; dy <= BORDER_W; dy++) {
      for (let dx = -BORDER_W; dx <= BORDER_W; dx++) {
        const nx = px + dx, ny = py + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const key = ny * width + nx;
        if (maskSet.has(key) || seenBorder.has(key)) continue;
        seenBorder.add(key);
        const i = key * 4;
        border.push({ x: nx, y: ny, r: d[i], g: d[i + 1], b: d[i + 2] });
      }
    }
  }

  if (!border.length) return false;

  // ── 2. IDW fill with wide radius ──────────────────────────────────────────
  const R2 = 120 * 120;  // wider search radius for large trees
  const filled = new Uint8ClampedArray(d);

  for (const [px, py] of maskPixels) {
    let rS = 0, gS = 0, bS = 0, wS = 0;
    let bestD = Infinity, bestIdx = 0;

    for (let si = 0; si < border.length; si++) {
      const s = border[si];
      const dd = (px - s.x) ** 2 + (py - s.y) ** 2;
      if (dd < bestD) { bestD = dd; bestIdx = si; }
      if (dd > R2) continue;
      const w = 1 / (dd + 1);
      rS += s.r * w; gS += s.g * w; bS += s.b * w; wS += w;
    }

    const i = (py * width + px) * 4;
    if (wS > 0) {
      filled[i]     = (rS / wS) | 0;
      filled[i + 1] = (gS / wS) | 0;
      filled[i + 2] = (bS / wS) | 0;
    } else {
      const fb = border[bestIdx];
      filled[i] = fb.r; filled[i + 1] = fb.g; filled[i + 2] = fb.b;
    }
    filled[i + 3] = 255;
  }

  // ── 3. Multi-pass 5×5 Gaussian blur over mask + feather ring ─────────────
  // Kernel weights for 5×5 Gaussian (sigma≈1.4)
  const K5 = [
    1,  4,  6,  4,  1,
    4, 16, 24, 16,  4,
    6, 24, 36, 24,  6,
    4, 16, 24, 16,  4,
    1,  4,  6,  4,  1,
  ];
  const K5sum = 256;

  // Build extended mask for blur (include feather ring)
  const blurZone = new Set(maskPixels.map(([px, py]) => py * width + px));
  // Expand by FEATHER pixels for smooth edge transition
  const FEATHER = 6;
  const featherPts = [];
  for (const [px, py] of maskPixels) {
    for (let dy = -FEATHER; dy <= FEATHER; dy++) {
      for (let dx = -FEATHER; dx <= FEATHER; dx++) {
        const nx = px + dx, ny = py + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const key = ny * width + nx;
        if (!blurZone.has(key) && !maskSet.has(key)) {
          blurZone.add(key);
          featherPts.push([nx, ny]);
        }
      }
    }
  }

  // Combine: inside mask use filled[], outside mask (feather ring) use original d[]
  const combined = new Uint8ClampedArray(d);
  for (const [px, py] of maskPixels) {
    const i = (py * width + px) * 4;
    combined[i]     = filled[i];
    combined[i + 1] = filled[i + 1];
    combined[i + 2] = filled[i + 2];
    combined[i + 3] = 255;
  }

  // Blur 3 passes for smoothness
  let src = combined;
  for (let pass = 0; pass < 3; pass++) {
    const blurred = new Uint8ClampedArray(src);
    const allMaskPts = [...maskPixels, ...featherPts];
    for (const [px, py] of allMaskPts) {
      let r = 0, g = 0, b = 0, w = 0, k = 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++, k++) {
          const nx = px + dx, ny = py + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const kw = K5[k];
          const i = (ny * width + nx) * 4;
          r += src[i] * kw;
          g += src[i + 1] * kw;
          b += src[i + 2] * kw;
          w += kw;
        }
      }
      if (w > 0) {
        const i = (py * width + px) * 4;
        blurred[i]     = (r / w) | 0;
        blurred[i + 1] = (g / w) | 0;
        blurred[i + 2] = (b / w) | 0;
        blurred[i + 3] = 255;
      }
    }
    src = blurred;
  }

  // ── 4. Alpha-blend feather ring back to original for seamless edge ─────────
  const finalData = src;
  // Write mask pixels straight
  for (const [px, py] of maskPixels) {
    const i = (py * width + px) * 4;
    d[i]     = finalData[i];
    d[i + 1] = finalData[i + 1];
    d[i + 2] = finalData[i + 2];
    d[i + 3] = 255;
  }
  // Write feather pixels blended (closer to mask edge → more blurred)
  for (const [px, py] of featherPts) {
    // Find closest mask pixel distance for alpha
    let minD = Infinity;
    for (const [mx, my] of maskPixels) {
      const dd = (px - mx) ** 2 + (py - my) ** 2;
      if (dd < minD) minD = dd;
    }
    const t = Math.max(0, 1 - Math.sqrt(minD) / FEATHER);  // 1 at edge, 0 outside
    if (t <= 0) continue;
    const i = (py * width + px) * 4;
    d[i]     = Math.round(finalData[i]     * t + d[i]     * (1 - t));
    d[i + 1] = Math.round(finalData[i + 1] * t + d[i + 1] * (1 - t));
    d[i + 2] = Math.round(finalData[i + 2] * t + d[i + 2] * (1 - t));
    d[i + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);
  return true;
}

// ─────────────────────────────────────────────────────────────────────────────
// FETCH TILE — bypass cached non-CORS version
// ─────────────────────────────────────────────────────────────────────────────
async function fetchTileCanvas(url) {
  // Always fetch fresh with CORS, never use browser cache (which lacks CORS headers)
  try {
    const resp = await fetch(url + (url.includes('?') ? '&' : '?') + '_nc=' + Date.now(), {
      mode: 'cors',
      cache: 'no-store',
      credentials: 'omit',
    });
    if (!resp.ok) throw new Error('fetch ' + resp.status);
    const blob = await resp.blob();
    const blobUrl = URL.createObjectURL(blob);
    return await new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(blobUrl); res(img); };
      img.onerror = () => { URL.revokeObjectURL(blobUrl); rej(new Error('blob img failed')); };
      img.src = blobUrl;
    });
  } catch (e) {
    // Fallback: crossOrigin img with cache-bust
    return new Promise((res, rej) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload  = () => res(img);
      img.onerror = () => rej(new Error('img load failed: ' + url));
      img.src = url + (url.includes('?') ? '&' : '?') + '_cb=' + Date.now();
    });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// INPAINT ONE TILE
// ─────────────────────────────────────────────────────────────────────────────
async function inpaintTile(tileX, tileY, zoom, apiKey, rings) {
  const northLat = tileToLat(tileY,     zoom);
  const southLat = tileToLat(tileY + 1, zoom);
  const westLng  = tileToLng(tileX,     zoom);
  const eastLng  = tileToLng(tileX + 1, zoom);
  const latSpan  = northLat - southLat;
  const lngSpan  = eastLng  - westLng;

  // Quick bbox reject for ALL rings
  let hasOverlap = false;
  for (const ring of rings) {
    const lats = ring.map(p => p.lat), lngs = ring.map(p => p.lng);
    if (
      Math.max(...lats) >= southLat && Math.min(...lats) <= northLat &&
      Math.max(...lngs) >= westLng  && Math.min(...lngs) <= eastLng
    ) { hasOverlap = true; break; }
  }
  if (!hasOverlap) return null;

  const url = `https://api.nearmap.com/tiles/v3/Vert/${zoom}/${tileX}/${tileY}.jpg?apikey=${apiKey}`;
  let img;
  try {
    img = await fetchTileCanvas(url);
  } catch (e) {
    console.warn('Tile fetch error:', e.message);
    return null;
  }

  const SZ = 256;
  const canvas = document.createElement('canvas');
  canvas.width = SZ; canvas.height = SZ;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, SZ, SZ);

  // Build unified mask from all rings
  const maskSet    = new Set();
  const maskPixels = [];

  for (const ring of rings) {
    const ringPx = ring.map(pt => ({
      x: ((pt.lng - westLng) / lngSpan) * SZ,
      y: ((northLat - pt.lat) / latSpan) * SZ,
    }));
    const pxX0 = Math.max(0, Math.floor(Math.min(...ringPx.map(p => p.x))) - 2);
    const pxX1 = Math.min(SZ - 1, Math.ceil(Math.max(...ringPx.map(p => p.x))) + 2);
    const pxY0 = Math.max(0, Math.floor(Math.min(...ringPx.map(p => p.y))) - 2);
    const pxY1 = Math.min(SZ - 1, Math.ceil(Math.max(...ringPx.map(p => p.y))) + 2);
    if (pxX1 < pxX0 || pxY1 < pxY0) continue;

    for (let py = pxY0; py <= pxY1; py++) {
      for (let px = pxX0; px <= pxX1; px++) {
        if (pipPx(px + 0.5, py + 0.5, ringPx)) {
          const key = py * SZ + px;
          if (!maskSet.has(key)) {
            maskSet.add(key);
            maskPixels.push([px, py]);
          }
        }
      }
    }
  }

  if (!maskPixels.length) return null;

  const ok = inpaintCanvas(ctx, maskSet, maskPixels, SZ, SZ);
  if (!ok) return null;

  return {
    dataUrl: canvas.toDataURL('image/jpeg', 0.95),
    bounds:  L.latLngBounds(L.latLng(southLat, westLng), L.latLng(northLat, eastLng)),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// UI HELPERS
// ─────────────────────────────────────────────────────────────────────────────
function getParent(map) {
  let el = map?.getContainer();
  while (el && el !== document.body) {
    const pos = window.getComputedStyle(el).position;
    if (pos === 'relative' || pos === 'absolute' || pos === 'fixed') return el;
    el = el.parentElement;
  }
  return document.body;
}

function toast(parent, id, text, bg, duration = 0) {
  document.getElementById(id)?.remove();
  const el = document.createElement('div');
  el.id = id;
  el.style.cssText = [
    'position:absolute', 'top:72px', 'left:50%', 'transform:translateX(-50%)',
    `background:${bg}`, 'color:#fff', "font-family:'Urbanist',sans-serif",
    'font-size:13px', 'font-weight:700', 'padding:9px 24px', 'border-radius:20px',
    'z-index:10000', 'pointer-events:none', 'white-space:nowrap',
    'box-shadow:0 4px 20px rgba(0,0,0,0.3)',
  ].join(';');
  el.textContent = text;
  parent.style.position = parent.style.position || 'relative';
  parent.appendChild(el);
  if (duration > 0) setTimeout(() => el.remove(), duration);
  return el;
}

// ─────────────────────────────────────────────────────────────────────────────
// ERASER CURSOR — resizable circle that follows the mouse
// ─────────────────────────────────────────────────────────────────────────────
function createEraserCursor(container, radiusPx = 50) {
  const pad = 4;
  const size = (radiusPx + pad) * 2;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width',  size.toString());
  svg.setAttribute('height', size.toString());
  svg.style.cssText = [
    'position:absolute', 'pointer-events:none', 'z-index:9998',
    'transform:translate(-50%,-50%)', 'display:none',
  ].join(';');

  const cx = radiusPx + pad;

  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  circle.setAttribute('cx', cx.toString());
  circle.setAttribute('cy', cx.toString());
  circle.setAttribute('r',  radiusPx.toString());
  circle.setAttribute('fill', 'rgba(239,68,68,0.15)');
  circle.setAttribute('stroke', '#EF4444');
  circle.setAttribute('stroke-width', '2');
  circle.setAttribute('stroke-dasharray', '6 3');
  svg.appendChild(circle);

  // Crosshair center dot
  const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  dot.setAttribute('cx', cx.toString());
  dot.setAttribute('cy', cx.toString());
  dot.setAttribute('r',  '3');
  dot.setAttribute('fill', '#EF4444');
  svg.appendChild(dot);

  container.appendChild(svg);

  return {
    el: svg,
    setRadius(r) {
      const s2 = (r + pad) * 2;
      svg.setAttribute('width',  s2.toString());
      svg.setAttribute('height', s2.toString());
      const c2 = r + pad;
      circle.setAttribute('cx', c2.toString()); circle.setAttribute('cy', c2.toString());
      circle.setAttribute('r', r.toString());
      dot.setAttribute('cx', c2.toString()); dot.setAttribute('cy', c2.toString());
    },
    move(x, y) {
      svg.style.left = x + 'px';
      svg.style.top  = y + 'px';
      svg.style.display = 'block';
    },
    hide()   { svg.style.display = 'none'; },
    remove() { svg.remove(); },
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// SCREEN CIRCLE → lat/lng polygon ring
// ─────────────────────────────────────────────────────────────────────────────
function screenCircleToLatLngRing(map, centerLatLng, radiusPx, steps = 32) {
  const centerPt = map.latLngToContainerPoint(centerLatLng);
  return Array.from({ length: steps }, (_, i) => {
    const angle = (2 * Math.PI * i) / steps;
    const pt = L.point(
      centerPt.x + radiusPx * Math.cos(angle),
      centerPt.y + radiusPx * Math.sin(angle)
    );
    return map.containerPointToLatLng(pt);
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN HOOK
// ─────────────────────────────────────────────────────────────────────────────
export function useTrimmer(activeMap, apiKey, onTrimAdded, onTreeRemoved) {
  const [trimZones, setTrimZones]   = useState([]);
  const trimCounter   = useRef(0);
  const isActive      = useRef(false);
  const overlayStore  = useRef([]);
  const cleanupRef    = useRef(null);

  // ── Remove 3D tree markers inside a lat/lng ring ─────────────────────────
  const removeTreeMarkers = useCallback((ring) => {
    if (!activeMap) return;
    const ringPx = ring.map(p => ({ x: p.lng, y: p.lat }));
    const hit = [];
    activeMap.eachLayer(l => {
      if (!l._isTreeMarker) return;
      const ll = l.getLatLng();
      if (pipPx(ll.lng, ll.lat, ringPx)) hit.push(l);
    });
    hit.forEach(l => {
      try { activeMap.removeLayer(l); } catch (_) {}
      onTreeRemoved?.(L.stamp(l));
    });
  }, [activeMap, onTreeRemoved]);

  // ── Inpaint all strokes for a zone ───────────────────────────────────────
  const doInpaint = useCallback(async (rings, zoneId) => {
    if (!activeMap || !rings.length) return;

    const zoom     = Math.round(activeMap.getZoom());
    const tileZoom = Math.min(zoom, 21);

    // Collect all tiles touched by any ring
    const tileSet = new Set();
    for (const ring of rings) {
      const lats = ring.map(p => p.lat), lngs = ring.map(p => p.lng);
      const x0 = lngToTileX(Math.min(...lngs), tileZoom);
      const x1 = lngToTileX(Math.max(...lngs), tileZoom);
      const y0 = latToTileY(Math.max(...lats), tileZoom);
      const y1 = latToTileY(Math.min(...lats), tileZoom);
      for (let tx = x0; tx <= x1; tx++)
        for (let ty = y0; ty <= y1; ty++)
          tileSet.add(`${tx},${ty}`);
    }

    const overlays = [];
    await Promise.allSettled(
      [...tileSet].map(async key => {
        const [tx, ty] = key.split(',').map(Number);
        // Pass ALL rings to each tile so mask is unified per tile
        const result = await inpaintTile(tx, ty, tileZoom, apiKey, rings);
        if (!result) return;
        // Remove old overlays covering same bounds for this zone (avoid stacking)
        const existing = overlayStore.current.find(e => e.id === zoneId);
        if (existing) {
          existing.overlays = existing.overlays.filter(ov => {
            if (ov.getBounds && ov.getBounds().equals(result.bounds)) {
              try { activeMap.removeLayer(ov); } catch (_) {}
              return false;
            }
            return true;
          });
        }
        const ov = L.imageOverlay(result.dataUrl, result.bounds, {
          zIndex: 350, opacity: 1, interactive: false,
        });
        ov.addTo(activeMap);
        overlays.push(ov);
      })
    );

    overlayStore.current.push({ id: zoneId, overlays });
  }, [activeMap, apiKey]);

  // ── Start eraser mode ────────────────────────────────────────────────────
  const startTrimmer = useCallback(() => {
    if (!activeMap || isActive.current) return;
    try { activeMap.pm?.disableDraw(); } catch (_) {}

    isActive.current = true;
    const parent       = getParent(activeMap);
    const mapContainer = activeMap.getContainer();

    activeMap.dragging.disable();
    activeMap.scrollWheelZoom.disable();
    activeMap.doubleClickZoom.disable();

    // Eraser radius in screen pixels — larger = better for big trees
    let ERASER_R = 50;
    const cursor = createEraserCursor(parent, ERASER_R);
    mapContainer.style.cursor = 'none';

    // Hint: scroll to resize
    toast(parent, 'trim-banner',
      '✂️  Drag to erase tree   |   Scroll to resize brush   |   ESC to exit',
      'rgba(0,130,50,0.93)');

    let isPainting   = false;
    let strokes      = [];
    let previewCircles = [];
    let lastStrokePt   = null;
    const MIN_STROKE_DIST_PX = 8; // avoid duplicate strokes on tiny moves

    const getContainerPoint = e => {
      const rect = mapContainer.getBoundingClientRect();
      const cx = e.touches ? e.touches[0].clientX : e.clientX;
      const cy = e.touches ? e.touches[0].clientY : e.clientY;
      return { x: cx - rect.left, y: cy - rect.top, cx, cy };
    };

    const addStroke = (e) => {
      const { x, y } = getContainerPoint(e);
      // Throttle by distance
      if (lastStrokePt) {
        const dd = (x - lastStrokePt.x) ** 2 + (y - lastStrokePt.y) ** 2;
        if (dd < MIN_STROKE_DIST_PX ** 2) return;
      }
      lastStrokePt = { x, y };

      const latlng = activeMap.containerPointToLatLng(L.point(x, y));
      const ring   = screenCircleToLatLngRing(activeMap, latlng, ERASER_R, 28);

      // Real-world radius for L.circle (metres)
      const edgePt = activeMap.containerPointToLatLng(L.point(x + ERASER_R, y));
      const realR  = latlng.distanceTo(edgePt);

      const prev = L.circle(latlng, {
        radius: realR,
        color: '#EF4444', fillColor: '#EF4444',
        fillOpacity: 0.22, weight: 1.5, dashArray: '4 2',
        interactive: false,
      });
      prev.addTo(activeMap);
      previewCircles.push(prev);
      strokes.push(ring);
      removeTreeMarkers(ring);
    };

    const moveCursor = (e) => {
      const { x, y } = getContainerPoint(e);
      cursor.move(x, y);
      if (isPainting) addStroke(e);
    };

    const onMouseDown = (e) => {
      if (e.button !== 0 && !e.touches) return;
      isPainting   = true;
      lastStrokePt = null;
      addStroke(e);
      moveCursor(e);
    };

    const onMouseMove = (e) => { moveCursor(e); };

    const onMouseUp = async () => {
      if (!isPainting) return;
      isPainting   = false;
      lastStrokePt = null;

      if (!strokes.length) return;
      const capturedStrokes = [...strokes];
      strokes = [];

      previewCircles.forEach(c => { try { activeMap.removeLayer(c); } catch (_) {} });
      previewCircles = [];

      document.getElementById('trim-banner')?.remove();
      const spin = toast(parent, 'trim-spin', '⏳  Removing tree…', 'rgba(15,23,42,0.93)');

      trimCounter.current += 1;
      const zoneId = trimCounter.current;

      try {
        await doInpaint(capturedStrokes, zoneId);
      } catch (err) {
        console.error('inpaint error:', err);
      }

      document.getElementById('trim-spin')?.remove();
      toast(parent, 'trim-toast', '✅  Done! Paint again or ESC to exit', 'rgba(15,23,42,0.93)', 3000);
      setTimeout(() => {
        if (isActive.current)
          toast(parent, 'trim-banner',
            '✂️  Drag to erase   |   Scroll to resize   |   ESC to exit',
            'rgba(0,130,50,0.93)');
      }, 3200);

      const label = `Trim Zone ${zoneId}`;
      setTrimZones(prev => [...prev, { id: zoneId, label }]);
      onTrimAdded?.(zoneId, label, null);
    };

    // Scroll wheel → resize brush
    const onWheel = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const delta = e.deltaY > 0 ? -5 : 5;
      ERASER_R = Math.max(15, Math.min(150, ERASER_R + delta));
      cursor.setRadius(ERASER_R);
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') cleanup();
      // +/- keys to resize
      if (e.key === '+' || e.key === '=') { ERASER_R = Math.min(150, ERASER_R + 8); cursor.setRadius(ERASER_R); }
      if (e.key === '-')                   { ERASER_R = Math.max(15,  ERASER_R - 8); cursor.setRadius(ERASER_R); }
    };

    const onMouseLeave = () => { cursor.hide(); };

    mapContainer.addEventListener('mousedown',   onMouseDown,  { passive: false });
    mapContainer.addEventListener('mousemove',   onMouseMove,  { passive: true  });
    mapContainer.addEventListener('mouseup',     onMouseUp,    { passive: false });
    mapContainer.addEventListener('mouseleave',  onMouseLeave, { passive: true  });
    mapContainer.addEventListener('touchstart',  onMouseDown,  { passive: false });
    mapContainer.addEventListener('touchmove',   onMouseMove,  { passive: true  });
    mapContainer.addEventListener('touchend',    onMouseUp,    { passive: false });
    mapContainer.addEventListener('wheel',       onWheel,      { passive: false });
    document.addEventListener('keydown', onKeyDown);

    const cleanup = () => {
      isActive.current = false;
      isPainting       = false;
      lastStrokePt     = null;

      mapContainer.removeEventListener('mousedown',  onMouseDown);
      mapContainer.removeEventListener('mousemove',  onMouseMove);
      mapContainer.removeEventListener('mouseup',    onMouseUp);
      mapContainer.removeEventListener('mouseleave', onMouseLeave);
      mapContainer.removeEventListener('touchstart', onMouseDown);
      mapContainer.removeEventListener('touchmove',  onMouseMove);
      mapContainer.removeEventListener('touchend',   onMouseUp);
      mapContainer.removeEventListener('wheel',      onWheel);
      document.removeEventListener('keydown', onKeyDown);

      previewCircles.forEach(c => { try { activeMap.removeLayer(c); } catch (_) {} });
      previewCircles = [];

      activeMap.dragging.enable();
      activeMap.scrollWheelZoom.enable();
      activeMap.doubleClickZoom.enable();
      mapContainer.style.cursor = '';
      cursor.remove();
      document.getElementById('trim-banner')?.remove();
      document.getElementById('trim-spin')?.remove();
    };

    cleanupRef.current = cleanup;
  }, [activeMap, doInpaint, removeTreeMarkers, onTrimAdded]);

  // ── Cancel / exit eraser ─────────────────────────────────────────────────
  const cancelTrimmer = useCallback(() => {
    if (cleanupRef.current) { cleanupRef.current(); cleanupRef.current = null; }
    isActive.current = false;
  }, []);

  // ── Delete a zone ────────────────────────────────────────────────────────
  const deleteTrim = useCallback((id) => {
    const entry = overlayStore.current.find(e => e.id === id);
    if (entry) {
      entry.overlays.forEach(ov => { try { activeMap?.removeLayer(ov); } catch (_) {} });
      overlayStore.current = overlayStore.current.filter(e => e.id !== id);
    }
    setTrimZones(prev => prev.filter(z => z.id !== id));
  }, [activeMap]);

  useEffect(() => () => cancelTrimmer(), [cancelTrimmer]);

  return { startTrimmer, cancelTrimmer, deleteTrim, trimZones };
}