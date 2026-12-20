import * as Linking from 'expo-linking';

export * from './maps-core';
import { buildExternalMapRouteUrl, type MapRouteRequest } from './maps-core';

export async function openExternalMapRoute(request: MapRouteRequest) {
  const url = buildExternalMapRouteUrl(request);
  await Linking.openURL(url);
  return url;
}
