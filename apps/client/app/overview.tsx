import { useRouter } from 'expo-router';

import TripOverviewScreen, { type TripOverviewData } from '@/features/overview/TripOverviewScreen';
import { useTripSession } from '@/state/trip-session';
import { getTripDurationDays } from '@/data/planning';

export default function OverviewRoute() {
  const router = useRouter();
  const { trip: mockTrip, toggleTask } = useTripSession();
  const currentDay = mockTrip.dayPlans[0];
  const tripLength = getTripDurationDays(mockTrip.startDate, mockTrip.endDate);
  const trip: TripOverviewData = {
    title: mockTrip.name,
    dateRange: `${mockTrip.startDate} — ${mockTrip.endDate}`,
    membersLabel: `${mockTrip.travelers.length} 位旅伴`,
    cities: mockTrip.route.map((name, index) => ({
      id: `${name}-${index}`,
      name,
      dateLabel: mockTrip.dayPlans.find((day) => day.city === name)?.date.slice(5).replace('-', '/') ?? '',
      isCurrent: name === currentDay.city,
    })),
    currentCity: currentDay.city,
    currentDateLabel: currentDay.date,
    currentDayLabel: `第 ${currentDay.dayNumber} 天，共 ${tripLength} 天`,
    currentWeather: currentDay.weather,
    routeSummary: mockTrip.subtitle,
    tasks: mockTrip.tasks.map((task) => ({
      id: task.id,
      label: task.category === 'booking' ? '预约' : task.category === 'document' ? '资料' : task.category === 'packing' ? '行李' : '讨论',
      detail: task.title,
      status: task.completed ? '已完成' : task.category === 'discussion' ? '待确认' : '待处理',
    })),
  };

  return (
    <TripOverviewScreen
      trip={trip}
      onOpenToday={() => router.push('/day-plan')}
      onToggleTask={toggleTask}
      onNavigate={(destination) => {
        if (destination === 'day-plan') router.push('/day-plan');
        if (destination === 'tasks') router.push('/tasks');
        if (destination === 'map') router.push('/discover');
        if (destination === 'import') router.push('/import');
      }}
    />
  );
}
