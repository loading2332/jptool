import { useRouter } from 'expo-router';

import { mapTripToPrepExpenseData, PrepExpenseScreen } from '@/features/prep-expense/PrepExpenseScreen';
import { useTripSession } from '@/state/trip-session';

export default function ExpensesRoute() {
  const router = useRouter();
  const { trip, addExpense, settleExpense } = useTripSession();

  return (
    <PrepExpenseScreen
      key={trip.id}
      initialTab="expense"
      data={mapTripToPrepExpenseData(trip)}
      onBack={() => router.push('/overview')}
      onAddExpense={(expense) => {
        const payer = trip.travelers[0];
        addExpense({
          title: expense.title,
          amount: expense.amount,
          currency: 'JPY',
          payerId: payer?.id ?? '',
          participantIds: trip.travelers.map((traveler) => traveler.id),
          status: 'pending',
          spentAt: new Date().toISOString().slice(0, 10),
        });
      }}
      onSettleExpense={settleExpense}
      onNavigate={(destination) => {
        if (destination === 'overview') router.push('/overview');
        if (destination === 'day-plan') router.push('/day-plan');
        if (destination === 'tasks') router.push('/tasks');
        if (destination === 'map') router.push('/discover');
      }}
    />
  );
}
