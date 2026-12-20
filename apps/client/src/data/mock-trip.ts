export type TravelMode = 'walk' | 'train' | 'bus' | 'taxi' | 'flight';
export type PlanStatus = 'confirmed' | 'conditional' | 'candidate' | 'backup';

export type Traveler = {
  id: string;
  name: string;
  initials: string;
  color: string;
};

export type TripPlace = {
  id: string;
  name: string;
  city: string;
  area: string;
  category: 'attraction' | 'food' | 'hotel' | 'transport' | 'shopping';
  status: PlanStatus;
  startTime?: string;
  endTime?: string;
  durationMinutes?: number;
  note?: string;
  bookingRequired?: boolean;
  weatherSensitive?: boolean;
  coordinates?: { latitude: number; longitude: number };
};

export type TravelSegment = {
  id: string;
  fromPlaceId: string;
  toPlaceId: string;
  mode: TravelMode;
  durationMinutes: number;
  summary: string;
  status: PlanStatus;
};

export type DayPlan = {
  id: string;
  date: string;
  dayNumber: number;
  city: string;
  title: string;
  focus: string;
  weather: string;
  alert?: string;
  places: TripPlace[];
  travelSegments: TravelSegment[];
};

export type TripTask = {
  id: string;
  title: string;
  category: 'booking' | 'document' | 'packing' | 'discussion';
  dueDate?: string;
  completed: boolean;
  ownerId?: string;
};

export type TripExpense = {
  id: string;
  title: string;
  amount: number;
  currency: string;
  payerId: string;
  participantIds: string[];
  status: 'pending' | 'confirmed' | 'settled';
  spentAt: string;
};

export type MockTrip = {
  id: string;
  name: string;
  subtitle: string;
  startDate: string;
  endDate: string;
  travelers: Traveler[];
  route: string[];
  dayPlans: DayPlan[];
  tasks: TripTask[];
  expenses?: TripExpense[];
};

export const mockTrip: MockTrip = {
  id: 'trip-japan-2027',
  name: '三人日本冬日行',
  subtitle: '大阪 → 京都 → 河口湖 → 东京',
  startDate: '2027-01-18',
  endDate: '2027-01-27',
  travelers: [
    { id: 'traveler-1', name: '你', initials: '你', color: '#147D68' },
    { id: 'traveler-2', name: '小林', initials: '林', color: '#D98B5F' },
    { id: 'traveler-3', name: '阿泽', initials: '泽', color: '#6879B7' },
  ],
  route: ['大阪', '京都', '河口湖', '东京'],
  dayPlans: [
    {
      id: 'day-04',
      date: '2027-01-21',
      dayNumber: 4,
      city: '京都',
      title: '京都 · 伏见稻荷与东山散步',
      focus: '早起避开人流，下午留出咖啡和临时探索时间',
      weather: '晴 · 2–9°C',
      alert: '清水寺预约仍待确认，若下雨可切换到京都国立博物馆',
      places: [
        {
          id: 'fushimi-inari',
          name: '伏见稻荷大社',
          city: '京都',
          area: '伏见',
          category: 'attraction',
          status: 'confirmed',
          startTime: '08:10',
          endTime: '10:00',
          durationMinutes: 110,
          note: '从稻荷站步行进入，优先走到千本鸟居中段',
          weatherSensitive: false,
          coordinates: { latitude: 34.9671, longitude: 135.7727 },
        },
        {
          id: 'kiyomizu-dera',
          name: '清水寺',
          city: '京都',
          area: '东山',
          category: 'attraction',
          status: 'conditional',
          startTime: '11:20',
          endTime: '13:00',
          durationMinutes: 100,
          note: '门票预约待确认，拥挤时先逛二年坂',
          bookingRequired: true,
          weatherSensitive: true,
          coordinates: { latitude: 34.9949, longitude: 135.785 },
        },
        {
          id: 'gion-lunch',
          name: '祇园午餐候选',
          city: '京都',
          area: '祇园',
          category: 'food',
          status: 'candidate',
          startTime: '13:20',
          endTime: '14:30',
          durationMinutes: 70,
          note: '两家候选店，现场看排队情况决定',
        },
        {
          id: 'nishiki-market',
          name: '锦市场',
          city: '京都',
          area: '四条',
          category: 'food',
          status: 'backup',
          startTime: '15:10',
          endTime: '16:30',
          durationMinutes: 80,
          note: '如果清水寺排队过久，改为室内备选',
          weatherSensitive: true,
        },
      ],
      travelSegments: [
        { id: 'segment-1', fromPlaceId: 'hotel-kyoto', toPlaceId: 'fushimi-inari', mode: 'train', durationMinutes: 18, summary: 'JR 奈良线 · 京都站 → 稻荷站', status: 'confirmed' },
        { id: 'segment-2', fromPlaceId: 'fushimi-inari', toPlaceId: 'kiyomizu-dera', mode: 'bus', durationMinutes: 32, summary: '京阪本线 + 步行', status: 'conditional' },
        { id: 'segment-3', fromPlaceId: 'kiyomizu-dera', toPlaceId: 'gion-lunch', mode: 'walk', durationMinutes: 12, summary: '沿二年坂步行到祇园', status: 'candidate' },
      ],
    },
    {
      id: 'day-01',
      date: '2027-01-18',
      dayNumber: 1,
      city: '大阪',
      title: '大阪 · 抵达与道顿堀',
      focus: '先完成入住，再用低压力路线适应环境',
      weather: '晴 · 4–11°C',
      places: [
        { id: 'dotonbori', name: '道顿堀', city: '大阪', area: '难波', category: 'attraction', status: 'confirmed', startTime: '18:30', endTime: '21:00', durationMinutes: 150 },
      ],
      travelSegments: [],
    },
  ],
  tasks: [
    { id: 'task-1', title: '确认清水寺预约方式', category: 'booking', dueDate: '2026-12-25', completed: false, ownerId: 'traveler-2' },
    { id: 'task-2', title: '整理三个人的护照信息', category: 'document', completed: true, ownerId: 'traveler-1' },
    { id: 'task-3', title: '决定京都午餐候选店', category: 'discussion', completed: false },
    { id: 'task-4', title: '购买河口湖交通票', category: 'booking', dueDate: '2026-12-28', completed: false, ownerId: 'traveler-3' },
  ],
};

export function getDayPlanById(dayId: string): DayPlan | undefined {
  return mockTrip.dayPlans.find((day) => day.id === dayId);
}
