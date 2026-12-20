import { describe, expect, it } from 'vitest';

import { buildAppleMapsRouteUrl, buildExternalMapRouteUrl, buildGoogleMapsRouteUrl } from '../apps/client/src/integrations/maps-core';
import { createActivitiesProvider } from '../apps/client/src/integrations/activities';

describe('地图与活动接入层', () => {
  it('生成包含起点、终点和交通方式的 Google Maps 路线', () => {
    const url = buildGoogleMapsRouteUrl({
      origin: { name: '京都站' },
      destination: { name: '清水寺' },
      mode: 'transit',
    });
    expect(url).toContain('google.com/maps/dir');
    expect(url).toContain('origin=%E4%BA%AC%E9%83%BD%E7%AB%99');
    expect(url).toContain('travelmode=transit');
  });

  it('在 Apple Maps provider 下生成 Apple Maps URL', () => {
    const previous = process.env.EXPO_PUBLIC_MAP_PROVIDER;
    process.env.EXPO_PUBLIC_MAP_PROVIDER = 'apple';
    expect(buildExternalMapRouteUrl({ destination: { name: '祇园' }, mode: 'walking' })).toContain('maps.apple.com');
    if (previous === undefined) delete process.env.EXPO_PUBLIC_MAP_PROVIDER;
    else process.env.EXPO_PUBLIC_MAP_PROVIDER = previous;
  });

  it('活动服务未配置时返回本地 fallback 数据', async () => {
    const previous = process.env.EXPO_PUBLIC_ACTIVITIES_API_URL;
    delete process.env.EXPO_PUBLIC_ACTIVITIES_API_URL;
    const items = await createActivitiesProvider().searchNearby({ city: '京都', date: '2027-01-21' });
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((item) => item.source === 'local')).toBe(true);
    if (previous !== undefined) process.env.EXPO_PUBLIC_ACTIVITIES_API_URL = previous;
  });
});
