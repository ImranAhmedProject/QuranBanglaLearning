const KAABA = { lat: 21.4225, lon: 39.8262 };
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle initial bearing to the Kaaba, in degrees clockwise from true north. */
export function qiblaBearing(lat: number, lon: number): number {
  const dLon = rad(KAABA.lon - lon);
  const y = Math.sin(dLon);
  const x = Math.cos(rad(lat)) * Math.tan(rad(KAABA.lat)) - Math.sin(rad(lat)) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}
