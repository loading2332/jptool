import { useRouter } from 'expo-router';

import DiscoverScreen from '@/features/discover/DiscoverScreen';

export default function DiscoverRoute() {
  const router = useRouter();

  return (
    <DiscoverScreen
      onBack={() => router.push('/day-plan')}
      onAddToPlan={() => undefined}
    />
  );
}
