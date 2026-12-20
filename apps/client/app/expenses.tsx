import { useRouter } from 'expo-router';

import { mapTripToPrepExpenseData, PrepExpenseScreen } from '@/features/prep-expense/PrepExpenseScreen';
import { useTripSession } from '@/state/trip-session';

export default function ExpensesRoute() {
  const router = useRouter();
  const { trip } = useTripSession();

  return (
    <PrepExpenseScreen
      initialTab="expense"
      data={mapTripToPrepExpenseData(trip)}
      onBack={() => router.push('/overview')}
      onNavigate={(destination) => {
        if (destination === 'overview') router.push('/overview');
        if (destination === 'day-plan') router.push('/day-plan');
        if (destination === 'tasks') router.push('/tasks');
        if (destination === 'map') router.push('/discover');
      }}
    />
  );
}
