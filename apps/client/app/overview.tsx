import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { mockTrip } from '@/data/mock-trip';
import { colors, spacing, typography } from '@/theme';

export default function OverviewRoute() {
  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>旅行总览</Text>
      <Text style={styles.title}>{mockTrip.name}</Text>
      <Text style={styles.subtitle}>总览页面即将接入路线地图、城市顺序和待办状态。</Text>
      <Link href="/day-plan" style={styles.link}>查看当天计划 →</Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: spacing.xl, backgroundColor: colors.canvas },
  eyebrow: { color: colors.accent, fontSize: typography.label, fontWeight: '700', marginBottom: spacing.sm },
  title: { color: colors.ink, fontSize: typography.display, fontWeight: '700', marginBottom: spacing.sm },
  subtitle: { color: colors.muted, fontSize: typography.body, lineHeight: 22, maxWidth: 420 },
  link: { marginTop: spacing.xl, color: colors.accent, fontSize: typography.body, fontWeight: '700' },
});
