import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';

import DiscoverScreen, { type DiscoverItem } from '@/features/discover/DiscoverScreen';
import { searchNearbyActivities } from '@/integrations/activities';

export default function DiscoverRoute() {
  const router = useRouter();
  const [items, setItems] = useState<DiscoverItem[]>();

  useEffect(() => {
    let active = true;
    void searchNearbyActivities({ city: '京都', date: '2027-01-21' }).then((activities) => {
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
  }, []);

  return (
    <DiscoverScreen
      items={items}
      onBack={() => router.push('/day-plan')}
      onAddToPlan={() => undefined}
    />
  );
}
