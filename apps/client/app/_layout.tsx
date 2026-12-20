import { Stack } from 'expo-router';

import { colors } from '@/theme';
import { TripSessionProvider } from '@/state/trip-session';
import { OfflineProvider } from '@/offline/offline-provider';
import { supabaseOfflineAdapter } from '@/infrastructure/supabase/offline-adapter';
import { SupabaseAuthGate } from '@/infrastructure/supabase/auth-gate';

export default function RootLayout() {
  return (
    <SupabaseAuthGate>
      <OfflineProvider adapter={supabaseOfflineAdapter}>
        <TripSessionProvider>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.canvas },
            }}
          />
        </TripSessionProvider>
      </OfflineProvider>
    </SupabaseAuthGate>
  );
}
