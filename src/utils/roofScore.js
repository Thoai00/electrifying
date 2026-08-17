// ─── Roof orientation / solar-score helpers ────────────────────────────────
// Shared by the Step 2 "All Roof Segments" list (Propertylocation.jsx) and
// the on-map roof segment visualization (App.jsx) so both show the exact
// same percentage for the same roof — a pure "how close to equator-facing
// is this azimuth" score (0-100%), independent of pitch/area/real shading.
export function azimuthToDirection(deg) {
  if (deg == null) return null;
  const d = ((+deg % 360) + 360) % 360;
  const DIRS = ['North','N-NE','Northeast','E-NE','East','E-SE','Southeast','S-SE',
                'South','S-SW','Southwest','W-SW','West','W-NW','Northwest','N-NW'];
  return DIRS[Math.round(d / 22.5) % 16];
}

// Pure compass-geometry score — used only as a fallback when a segment has
// no real measured sunshine data (e.g. Nearmap Solar without per-segment
// stats, or a hand-drawn roof outline with no Google Solar coverage at all).
export function roofSolarScore(azimuth, lat) {
  if (azimuth == null) return null;
  const best = lat >= 0 ? 180 : 0;
  const delta = Math.abs(((+azimuth - best + 540) % 360) - 180);
  return Math.round((1 - delta / 180) * 100);
}

// Real-data-aware score for one segment among the full set of segments on
// the same roof: ranks this segment's own measured sunshineHrs against the
// property's best segment, since Google's per-segment sunshineQuantiles
// already bake in real shading/obstructions that azimuth geometry alone
// can't see. Falls back to the geometric formula when this segment (or the
// whole set) has no real sunshine data.
export function roofSegmentScore(segment, allSegments, lat) {
  if (segment?.sunshineHrs != null && allSegments?.length) {
    const maxHrs = Math.max(...allSegments.map(s => s.sunshineHrs ?? 0), 1);
    if (maxHrs > 0) return Math.round((segment.sunshineHrs / maxHrs) * 100);
  }
  return roofSolarScore(segment?.azimuthDeg, lat);
}

export const SOLAR_SCORE_COL   = s => s >= 75 ? '#22C55E' : s >= 45 ? '#F59E0B' : '#EF4444';
export const SOLAR_SCORE_LABEL = s => s >= 75 ? 'Excellent' : s >= 50 ? 'Good' : s >= 25 ? 'Fair' : 'Poor';

// Google's DSM plane-fit often splits a practically flat/low-slope roof
// into several near-duplicate segments (e.g. 2-4° pitch, different micro-
// azimuths) that a real installer treats as one surface. This merges every
// segment under FLAT_PITCH_DEG into a single "Flat Roof" entry — area-summed,
// area-weighted pitch/score, circular-mean azimuth (a plain average of e.g.
// 350° and 10° would wrongly give 180° instead of 0°) — for LIST/CARD UIs.
// Deliberately ignores position: Google's buildingInsights call is already
// scoped to one building's DSM, so merging every flat segment it returns is
// safe here, but would need a spatial check if that scoping ever changes.
export const FLAT_PITCH_DEG = 5;

export function consolidateRoofSegments(segments, lat) {
  if (!segments?.length) return [];
  const scored  = segments.map(s => ({ ...s, score: roofSegmentScore(s, segments, lat) }));
  const flat    = scored.filter(s => (s.pitchDeg ?? 0) < FLAT_PITCH_DEG);
  const pitched = scored.filter(s => (s.pitchDeg ?? 0) >= FLAT_PITCH_DEG);

  if (flat.length <= 1) {
    return [...flat, ...pitched].sort((a, b) => (b.areaSqm ?? 0) - (a.areaSqm ?? 0));
  }

  const totalArea = flat.reduce((sum, s) => sum + (s.areaSqm ?? 0), 0) || 1;
  const weighted  = key => flat.reduce((sum, s) => sum + (s[key] ?? 0) * (s.areaSqm ?? 0), 0) / totalArea;

  let sx = 0, sy = 0;
  flat.forEach(s => {
    if (s.azimuthDeg == null) return;
    const rad = (s.azimuthDeg * Math.PI) / 180;
    sx += (s.areaSqm ?? 0) * Math.sin(rad);
    sy += (s.areaSqm ?? 0) * Math.cos(rad);
  });
  const meanAzimuth = (sx || sy) ? Math.round(((Math.atan2(sx, sy) * 180) / Math.PI + 360) % 360) : null;
  const anySunshine = flat.some(s => s.sunshineHrs != null);

  const consolidated = {
    id: 'flat-consolidated',
    isFlat: true,
    consolidatedCount: flat.length,
    pitchDeg:    Math.round(weighted('pitchDeg')),
    azimuthDeg:  meanAzimuth,
    areaSqm:     parseFloat(totalArea.toFixed(1)),
    sunshineHrs: anySunshine ? Math.round(weighted('sunshineHrs')) : null,
    score:       Math.round(weighted('score')),
    subSegments: flat,
  };

  return [consolidated, ...pitched].sort((a, b) => (b.areaSqm ?? 0) - (a.areaSqm ?? 0));
}
