import { useRouter } from 'expo-router';

import ImportScreen from '@/features/import/ImportScreen';

export default function ImportRoute() {
  const router = useRouter();
  return <ImportScreen onBack={() => router.push('/overview')} onAddCandidate={() => undefined} />;
}
