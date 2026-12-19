export interface GpsPositionResult {
  lat: number;
  lng: number;
  accuracy: number;
}

/**
 * Calculates distance in meters between two GPS coordinates (Haversine formula).
 */
export function getDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * Requests the device's current GPS position with a friendly Bahasa Melayu error message.
 */
export function getCurrentGpsPosition(timeoutMs = 10000): Promise<GpsPositionResult> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Peranti atau pelayar ini tidak menyokong fungsi GPS / Lokasi.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Math.round(pos.coords.accuracy || 0)
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Kebenaran lokasi GPS ditolak. Sila benarkan akses Lokasi pada tetapan pelayar/telefon.'));
        } else if (err.code === err.TIMEOUT) {
          reject(new Error('Carian isyarat GPS tamat masa. Sila cuba di kawasan yang lebih terbuka.'));
        } else {
          reject(new Error('Gagal mengesan lokasi GPS semasa. Pastikan GPS telefon diaktifkan.'));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: timeoutMs,
        maximumAge: 15000
      }
    );
  });
}
