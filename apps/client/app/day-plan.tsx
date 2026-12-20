import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { mockTrip } from '@/data/mock-trip';
import { colors, spacing, typography } from '@/theme';

export default function DayPlanRoute() {
  const day = mockTrip.dayPlans[0];

  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>当天计划 · {day.city}</Text>
      <Text style={styles.title}>{day.title}</Text>
      <Text style={styles.subtitle}>当天计划页面会展示时间线、交通段和需要确认的事项。</Text>
      <Link href="/overview" style={styles.link}>返回旅行总览 →</Link>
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
