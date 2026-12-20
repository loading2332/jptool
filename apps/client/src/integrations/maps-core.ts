export type MapPoint = {
  name: string;
  latitude?: number;
  longitude?: number;
};

export type MapRouteRequest = {
  origin?: MapPoint;
  destination: MapPoint;
  waypoints?: MapPoint[];
  mode?: 'driving' | 'walking' | 'transit';
};

function encodePoint(point: MapPoint) {
  if (point.latitude !== undefined && point.longitude !== undefined) return `${point.latitude},${point.longitude}`;
  return point.name;
}

export function buildGoogleMapsRouteUrl(request: MapRouteRequest) {
  const params = new URLSearchParams({ api: '1', destination: encodePoint(request.destination), travelmode: request.mode ?? 'transit' });
  if (request.origin) params.set('origin', encodePoint(request.origin));
  if (request.waypoints?.length) params.set('waypoints', request.waypoints.map(encodePoint).join('|'));
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function buildAppleMapsRouteUrl(request: MapRouteRequest) {
  const params = new URLSearchParams({ daddr: encodePoint(request.destination), dirflg: request.mode === 'walking' ? 'w' : request.mode === 'driving' ? 'd' : 'r' });
  if (request.origin) params.set('saddr', encodePoint(request.origin));
  return `https://maps.apple.com/?${params.toString()}`;
}

export function buildAmapRouteUrl(request: MapRouteRequest) {
  const destination = encodePoint(request.destination);
  return `https://uri.amap.com/navigation?to=${encodeURIComponent(destination)}&mode=${request.mode === 'walking' ? 2 : request.mode === 'driving' ? 1 : 4}`;
}

export function getMapProvider() {
  const configured = process.env.EXPO_PUBLIC_MAP_PROVIDER?.toLowerCase();
  if (configured === 'apple') return 'apple' as const;
  if (configured === 'amap') return 'amap' as const;
  return 'google' as const;
}

export function buildExternalMapRouteUrl(request: MapRouteRequest) {
  const provider = getMapProvider();
  if (provider === 'apple') return buildAppleMapsRouteUrl(request);
  if (provider === 'amap') return buildAmapRouteUrl(request);
  return buildGoogleMapsRouteUrl(request);
}
