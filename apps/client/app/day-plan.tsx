import { useRouter } from 'expo-router';

import { mockTrip } from '@/data/mock-trip';
import DayPlanScreen from '@/features/day-plan/DayPlanScreen';

export default function DayPlanRoute() {
  const router = useRouter();
  const sourceDay = mockTrip.dayPlans[0];

  return (
    <DayPlanScreen
      day={sourceDay}
      onBack={() => router.push('/overview')}
      onAdjustPlan={() => undefined}
      onOpenMap={() => undefined}
    />
  );
}
