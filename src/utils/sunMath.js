// ─── Sun position math ─────────────────────────────────────────────────────
// Shared by the Shading Analysis panel and the Solar tab's monthly chart so
// both derive the same numbers from the same model instead of duplicating
// (and drifting from) the astronomy.
export function getSunPosition(lat, lng, date) {
  const toRad = d => (d * Math.PI) / 180, toDeg = r => (r * 180) / Math.PI;
  const doy   = Math.floor((date - new Date(date.getFullYear(), 0, 0)) / 86400000);
  const B     = toRad(((360 / 365) * (doy - 81)));
  const EoT   = 9.87 * Math.sin(2*B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const noon  = 12 - (lng - Math.round(lng/15)*15)/15 - EoT/60;
  const hrs   = date.getHours() + date.getMinutes()/60;
  const ha    = toRad((hrs - noon) * 15);
  const decl  = toRad(23.45 * Math.sin(toRad(((360/365)*(doy-81)))));
  const latR  = toRad(lat);
  const sinAlt= Math.sin(latR)*Math.sin(decl) + Math.cos(latR)*Math.cos(decl)*Math.cos(ha);
  const alt   = toDeg(Math.asin(Math.max(-1, Math.min(1, sinAlt))));
  const cosAz = (Math.sin(decl) - Math.sin(toRad(alt))*Math.sin(latR)) / (Math.cos(toRad(alt))*Math.cos(latR)+1e-9);
  let az = toDeg(Math.acos(Math.max(-1, Math.min(1, cosAz))));
  if (hrs > noon) az = 360 - az;
  return { altitude: alt, azimuth: az, isDay: alt > 0 };
}

// Distribute total annual sun hours to monthly values using lat-based solar model
export function computeMonthlyHrs(lat, totalAnnualHrs) {
  if (totalAnnualHrs == null || totalAnnualHrs <= 0) return null;
  const yr = new Date().getFullYear();
  const weights = Array.from({length: 12}, (_, m) => {
    let sum = 0;
    for (let h = 5; h <= 20; h++) {
      const sun = getSunPosition(lat, 0, new Date(yr, m, 15, h, 30, 0));
      if (sun.isDay && sun.altitude > 3) {
        sum += Math.sin((sun.altitude * Math.PI) / 180);
      }
    }
    return sum;
  });
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  return weights.map(w => Math.round(w / total * totalAnnualHrs));
}

export const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
