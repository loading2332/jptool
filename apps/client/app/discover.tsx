import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';

import DiscoverScreen, { type DiscoverItem } from '@/features/discover/DiscoverScreen';
import { searchNearbyActivities } from '@/integrations/activities';
import { useTripSession } from '@/state/trip-session';

export default function DiscoverRoute() {
  const router = useRouter();
  const { trip } = useTripSession();
  const sourceDay = trip.dayPlans[0];
  const [items, setItems] = useState<DiscoverItem[]>();

  useEffect(() => {
    let active = true;
    if (!sourceDay) return undefined;
    const firstPlace = sourceDay.places[0];
    void searchNearbyActivities({
      city: sourceDay.city,
      date: sourceDay.date,
      latitude: firstPlace?.coordinates?.latitude,
      longitude: firstPlace?.coordinates?.longitude,
    }).then((activities) => {
      if (!active) return;
      setItems(activities.map((activity) => ({
        id: activity.id,
        title: activity.title,
        subtitle: activity.subtitle,
        category: activity.category,
        distance: activity.distanceMeters >= 1000 ? `${(activity.distanceMeters / 1000).toFixed(1)} km` : `${activity.distanceMeters} m`,
        timeLabel: activity.timeLabel,
        detail: activity.detail,
        accent: activity.accent,
        filter: activity.filter,
      })));
    });
    return () => { active = false; };
  }, [sourceDay]);

  return (
    <DiscoverScreen
      items={items}
      onBack={() => router.push('/day-plan')}
      onAddToPlan={() => undefined}
    />
  );
}
