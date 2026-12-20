export type ActivityFilter = 'nearby' | 'event' | 'backup';

export type NearbyActivity = {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  distanceMeters: number;
  timeLabel: string;
  detail: string;
  accent: 'green' | 'red' | 'blue';
  filter: ActivityFilter;
  source: 'local' | 'klook' | 'proxy';
  sourceUrl?: string;
  startsAt?: string;
};

export type NearbySearchRequest = {
  city: string;
  date: string;
  latitude?: number;
  longitude?: number;
  radiusMeters?: number;
};

export interface ActivitiesProvider {
  searchNearby(request: NearbySearchRequest): Promise<NearbyActivity[]>;
}

import { getSupabaseClient } from '@/infrastructure/supabase/client';
import type { Database } from '@/infrastructure/supabase/types';

const localActivities: NearbyActivity[] = [
  {
    id: 'sannenzaka-coffee',
    title: '东山慢咖啡',
    subtitle: '从清水寺下山 8 分钟',
    category: '咖啡 · 适合休息',
    distanceMeters: 600,
    timeLabel: '今天 10:00–18:00',
    detail: '适合作为清水寺和祇园之间的低压力停留点，现场排队情况较稳定。',
    accent: 'green',
    filter: 'nearby',
    source: 'local',
  },
  {
    id: 'kyoto-light-walk',
    title: '冈崎冬日灯光散步',
    subtitle: '平安神宫周边',
    category: '活动 · 期间限定',
    distanceMeters: 2400,
    timeLabel: '今天 17:30 开始',
    detail: '如果下午行程提前结束，可以作为晚餐前的轻量备选。需要现场确认开放情况。',
    accent: 'red',
    filter: 'event',
    source: 'local',
  },
  {
    id: 'nishiki-indoor',
    title: '锦市场室内路线',
    subtitle: '雨天备选',
    category: '备选 · 室内',
    distanceMeters: 1100,
    timeLabel: '下雨时优先',
    detail: '可以把清水寺后的户外段替换成室内逛吃，减少天气对当天计划的影响。',
    accent: 'blue',
    filter: 'backup',
    source: 'local',
  },
];

class LocalActivitiesProvider implements ActivitiesProvider {
  async searchNearby(request: NearbySearchRequest) {
    const radius = request.radiusMeters ?? 5000;
    return localActivities.filter((activity) => activity.distanceMeters <= radius);
  }
}

class ProxyActivitiesProvider implements ActivitiesProvider {
  constructor(private readonly endpoint: string) {}

  async searchNearby(request: NearbySearchRequest) {
    const query = new URLSearchParams({ city: request.city, date: request.date, radius: String(request.radiusMeters ?? 5000) });
    if (request.latitude !== undefined) query.set('lat', String(request.latitude));
    if (request.longitude !== undefined) query.set('lng', String(request.longitude));
    const response = await fetch(`${this.endpoint.replace(/\/$/, '')}/nearby?${query.toString()}`);
    if (!response.ok) throw new Error(`活动服务返回 ${response.status}`);
    const payload = await response.json() as { items?: NearbyActivity[] };
    return payload.items ?? [];
  }
}

class SupabaseActivitiesProvider implements ActivitiesProvider {
  constructor(private readonly tripId: string) {}

  async searchNearby(request: NearbySearchRequest) {
    const client = getSupabaseClient();
    if (!client) return [];
    const start = `${request.date}T00:00:00.000Z`;
    const end = `${request.date}T23:59:59.999Z`;
    const { data, error } = await client
      .from('activity_suggestions')
      .select('*')
      .eq('trip_id', this.tripId)
      .eq('city', request.city)
      .gte('starts_at', start)
      .lte('starts_at', end)
      .order('starts_at', { ascending: true });
    if (error) throw error;
    const rows = (data ?? []) as Database['public']['Tables']['activity_suggestions']['Row'][];
    const activities = rows.map((item) => ({
      id: item.id,
      title: item.title,
      subtitle: item.category,
      category: item.category,
      distanceMeters: calculateDistanceMeters(request.latitude, request.longitude, item.latitude, item.longitude),
      timeLabel: item.starts_at ? formatActivityTime(item.starts_at, item.ends_at) : '当天可去',
      detail: item.description ?? '来自旅行空间的活动建议。',
      accent: item.category.includes('活动') ? 'red' : 'green',
      filter: item.category.includes('活动') ? 'event' : 'nearby',
      source: 'proxy',
      sourceUrl: item.source_url ?? undefined,
      startsAt: item.starts_at ?? undefined,
    } satisfies NearbyActivity));
    const radius = request.radiusMeters ?? 5000;
    return activities.filter((activity) => activity.distanceMeters === 0 || activity.distanceMeters <= radius);
  }
}

export function createActivitiesProvider(): ActivitiesProvider {
  const endpoint = process.env.EXPO_PUBLIC_ACTIVITIES_API_URL;
  if (endpoint) return new ProxyActivitiesProvider(endpoint);
  const tripId = process.env.EXPO_PUBLIC_TRIP_ID;
  if (tripId && getSupabaseClient()) return new SupabaseActivitiesProvider(tripId);
  return new LocalActivitiesProvider();
}

export async function searchNearbyActivities(request: NearbySearchRequest) {
  const provider = createActivitiesProvider();
  try {
    return await provider.searchNearby(request);
  } catch {
    return new LocalActivitiesProvider().searchNearby(request);
  }
}

function calculateDistanceMeters(
  fromLatitude: number | undefined,
  fromLongitude: number | undefined,
  toLatitude: number | null,
  toLongitude: number | null,
) {
  if (fromLatitude == null || fromLongitude == null || toLatitude == null || toLongitude == null) return 0;
  const earthRadius = 6371000;
  const latitudeDelta = (toLatitude - fromLatitude) * Math.PI / 180;
  const longitudeDelta = (toLongitude - fromLongitude) * Math.PI / 180;
  const a = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(fromLatitude * Math.PI / 180) * Math.cos(toLatitude * Math.PI / 180) * Math.sin(longitudeDelta / 2) ** 2;
  return Math.round(earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function formatActivityTime(startsAt: string, endsAt: string | null) {
  const start = startsAt.slice(11, 16);
  const end = endsAt?.slice(11, 16);
  return end ? `${start}–${end}` : `${start} 开始`;
}
