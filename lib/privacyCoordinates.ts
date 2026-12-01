export interface Coordinates { lat: number; lng: number }

/** Reduce coordinate precision to about 1 km before sharing with external map services. */
export function roundCoordinatesToHundredth({ lat, lng }: Coordinates): Coordinates {
  return { lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100 };
}
