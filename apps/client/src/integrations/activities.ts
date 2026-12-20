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

export function createActivitiesProvider(): ActivitiesProvider {
  const endpoint = process.env.EXPO_PUBLIC_ACTIVITIES_API_URL;
  return endpoint ? new ProxyActivitiesProvider(endpoint) : new LocalActivitiesProvider();
}

export async function searchNearbyActivities(request: NearbySearchRequest) {
  const provider = createActivitiesProvider();
  try {
    return await provider.searchNearby(request);
  } catch {
    return new LocalActivitiesProvider().searchNearby(request);
  }
}
