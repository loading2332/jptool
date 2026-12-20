import { useRouter } from 'expo-router';

import DayPlanScreen from '@/features/day-plan/DayPlanScreen';
import { useTripSession } from '@/state/trip-session';
import { openExternalMapRoute } from '@/integrations/maps';
import { useState } from 'react';

export default function DayPlanRoute() {
  const router = useRouter();
  const { trip, togglePlaceStatus } = useTripSession();
  const sourceDay = trip.dayPlans[0];
  const [adjustmentNotice, setAdjustmentNotice] = useState<string>();
  const [selectedPlace, setSelectedPlace] = useState<string>();

  return (
    <DayPlanScreen
      day={sourceDay}
      onBack={() => router.push('/overview')}
      onOpenItem={(id) => setSelectedPlace(sourceDay.places.find((place) => place.id === id)?.name)}
      onTogglePlaceStatus={(id) => togglePlaceStatus(sourceDay.id, id)}
      onAdjustPlan={() => setAdjustmentNotice('清水寺预约仍待确认，已把锦市场保留为室内备选。')}
      onClearAdjustment={() => { setAdjustmentNotice(undefined); setSelectedPlace(undefined); }}
      adjustmentNotice={selectedPlace ? `${selectedPlace} 已打开共同讨论。你可以点击状态标签，切换为已确认或条件安排。` : adjustmentNotice}
      onOpenMap={() => {
        const first = sourceDay.places[0];
        const last = sourceDay.places[sourceDay.places.length - 1];
        if (last) {
          void openExternalMapRoute({
            origin: first ? { name: first.name, ...first.coordinates } : undefined,
            destination: { name: last.name, ...last.coordinates },
            waypoints: sourceDay.places.slice(1, -1).map((place) => ({ name: place.name, ...place.coordinates })),
            mode: 'transit',
          });
        }
        router.push('/discover');
      }}
    />
  );
}
