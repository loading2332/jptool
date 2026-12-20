import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { mockTrip } from '@/data/mock-trip';
import { colors, spacing, typography } from '@/theme';

export default function IndexRoute() {
  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>JpTool · {mockTrip.travelers.length} 位同行者</Text>
      <Text style={styles.title}>{mockTrip.name}</Text>
      <Text style={styles.subtitle}>旅行信息会在这里汇总，先从一个可点击的路由壳开始。</Text>
      <View style={styles.links}>
        <Link href="/overview" style={styles.link}>打开旅行总览</Link>
        <Link href="/day-plan" style={styles.link}>打开当天计划</Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.canvas,
  },
  eyebrow: { color: colors.muted, fontSize: typography.label, marginBottom: spacing.sm },
  title: { color: colors.ink, fontSize: typography.display, fontWeight: '700', marginBottom: spacing.sm },
  subtitle: { color: colors.muted, fontSize: typography.body, lineHeight: 22, maxWidth: 420 },
  links: { gap: spacing.sm, marginTop: spacing.xl },
  link: { color: colors.accent, fontSize: typography.body, fontWeight: '700' },
});
