import { Stack } from 'expo-router';

import { colors } from '@/theme';
import { TripSessionProvider } from '@/state/trip-session';

export default function RootLayout() {
  return (
    <TripSessionProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.canvas },
        }}
      />
    </TripSessionProvider>
  );
}
