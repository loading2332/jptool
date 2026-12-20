import React, { useMemo, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

type DiscoverFilter = 'nearby' | 'event' | 'backup';

export type DiscoverItem = {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  distance: string;
  timeLabel: string;
  detail: string;
  accent: 'green' | 'red' | 'blue';
  filter: DiscoverFilter;
  added?: boolean;
};

export type DiscoverScreenProps = {
  city?: string;
  dateLabel?: string;
  items?: DiscoverItem[];
  onBack?: () => void;
  onAddToPlan?: (item: DiscoverItem) => void;
};

const defaultItems: DiscoverItem[] = [
  {
    id: 'sannenzaka-coffee',
    title: '东山慢咖啡',
    subtitle: '从清水寺下山 8 分钟',
    category: '咖啡 · 适合休息',
    distance: '0.6 km',
    timeLabel: '今天 10:00–18:00',
    detail: '适合作为清水寺和祇园之间的低压力停留点，现场排队情况较稳定。',
    accent: 'green',
    filter: 'nearby',
  },
  {
    id: 'kyoto-light-walk',
    title: '冈崎冬日灯光散步',
    subtitle: '平安神宫周边',
    category: '活动 · 期间限定',
    distance: '2.4 km',
    timeLabel: '今天 17:30 开始',
    detail: '如果下午行程提前结束，可以作为晚餐前的轻量备选。需要现场确认开放情况。',
    accent: 'red',
    filter: 'event',
  },
  {
    id: 'nishiki-indoor',
    title: '锦市场室内路线',
    subtitle: '雨天备选',
    category: '备选 · 室内',
    distance: '1.1 km',
    timeLabel: '下雨时优先',
    detail: '可以把清水寺后的户外段替换成室内逛吃，减少天气对当天计划的影响。',
    accent: 'blue',
    filter: 'backup',
  },
];

export default function DiscoverScreen({
  city = '京都',
  dateLabel = '1 月 21 日 · 周四',
  items = defaultItems,
  onBack,
  onAddToPlan,
}: DiscoverScreenProps) {
  const [filter, setFilter] = useState<DiscoverFilter>('nearby');
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set(items.filter((item) => item.added).map((item) => item.id)));
  const visibleItems = useMemo(() => items.filter((item) => item.filter === filter), [filter, items]);

  const addItem = (item: DiscoverItem) => {
    setAddedIds((current) => new Set(current).add(item.id));
    onAddToPlan?.(item);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="返回当天计划" style={styles.backButton}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
          <View>
            <Text style={styles.eyebrow}>{dateLabel}</Text>
            <Text style={styles.title}>{city}附近</Text>
          </View>
          <View style={styles.locationBadge}><Text style={styles.locationGlyph}>⌖</Text></View>
        </View>

        <View style={styles.contextCard}>
          <Text style={styles.contextKicker}>根据今天的路线</Text>
          <Text style={styles.contextTitle}>在下一站附近，给计划留一点弹性</Text>
          <Text style={styles.contextBody}>这里的推荐会同时考虑距离、营业时间和当天已经排好的路线。</Text>
        </View>

        <View style={styles.filterRow}>
          {([
            ['nearby', '步行可达'],
            ['event', '今天活动'],
            ['backup', '雨天备选'],
          ] as const).map(([id, label]) => (
            <Pressable key={id} onPress={() => setFilter(id)} style={[styles.filterChip, filter === id && styles.filterChipActive]}>
              <Text style={[styles.filterText, filter === id && styles.filterTextActive]}>{label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>{filter === 'nearby' ? '就在路线旁边' : filter === 'event' ? '今天可以去' : '把风险变成备选'}</Text>
          <Text style={styles.sectionMeta}>{visibleItems.length} 个建议</Text>
        </View>

        {visibleItems.map((item) => {
          const isAdded = addedIds.has(item.id);
          return (
            <View key={item.id} style={styles.card}>
              <View style={[styles.cardAccent, styles[`accent${item.accent}`]]} />
              <View style={styles.cardMain}>
                <View style={styles.cardTopline}>
                  <Text style={styles.category}>{item.category}</Text>
                  <Text style={styles.distance}>{item.distance}</Text>
                </View>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardSubtitle}>{item.subtitle}</Text>
                <Text style={styles.cardDetail}>{item.detail}</Text>
                <View style={styles.cardFooter}>
                  <Text style={styles.timeLabel}>{item.timeLabel}</Text>
                  <Pressable
                    onPress={() => addItem(item)}
                    accessibilityRole="button"
                    accessibilityLabel={isAdded ? `${item.title}已加入计划` : `把${item.title}加入计划`}
                    style={[styles.addButton, isAdded && styles.addButtonDone]}
                  >
                    <Text style={[styles.addButtonText, isAdded && styles.addButtonTextDone]}>{isAdded ? '已加入计划' : '加入计划 +'}</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8F7F2' },
  content: { padding: 20, paddingBottom: 40, maxWidth: 760, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 22 },
  backButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  backText: { color: '#19202A', fontSize: 32, lineHeight: 32 },
  eyebrow: { color: '#9A6B28', fontSize: 12, fontWeight: '700', letterSpacing: 0.8 },
  title: { color: '#19202A', fontSize: 30, fontWeight: '800', marginTop: 3 },
  locationBadge: { marginLeft: 'auto', width: 38, height: 38, borderRadius: 19, backgroundColor: '#19202A', alignItems: 'center', justifyContent: 'center' },
  locationGlyph: { color: '#FFFFFF', fontSize: 18 },
  contextCard: { backgroundColor: '#243B53', borderRadius: 20, padding: 18, marginBottom: 16 },
  contextKicker: { color: '#AFC4D9', fontSize: 11, fontWeight: '800', letterSpacing: 1.1, textTransform: 'uppercase' },
  contextTitle: { color: '#FFFFFF', fontSize: 20, lineHeight: 27, fontWeight: '800', marginTop: 6 },
  contextBody: { color: '#D5E1EC', fontSize: 14, lineHeight: 21, marginTop: 8 },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 22 },
  filterChip: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: '#E9E8E2' },
  filterChipActive: { backgroundColor: '#C94132' },
  filterText: { color: '#6F7780', fontSize: 13, fontWeight: '700' },
  filterTextActive: { color: '#FFFFFF' },
  sectionHeading: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitle: { color: '#19202A', fontSize: 19, fontWeight: '800' },
  sectionMeta: { color: '#8A8D8A', fontSize: 12 },
  card: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 18, marginBottom: 12, overflow: 'hidden', borderWidth: 1, borderColor: '#E7E5DE' },
  cardAccent: { width: 6 },
  accentgreen: { backgroundColor: '#4D7762' },
  accentred: { backgroundColor: '#C94132' },
  accentblue: { backgroundColor: '#4D6C91' },
  cardMain: { flex: 1, padding: 16 },
  cardTopline: { flexDirection: 'row', justifyContent: 'space-between' },
  category: { color: '#8B6A38', fontSize: 11, fontWeight: '800' },
  distance: { color: '#9A9B98', fontSize: 12 },
  cardTitle: { color: '#19202A', fontSize: 19, fontWeight: '800', marginTop: 7 },
  cardSubtitle: { color: '#6F7780', fontSize: 13, marginTop: 3 },
  cardDetail: { color: '#5C636B', fontSize: 14, lineHeight: 21, marginTop: 11 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 15 },
  timeLabel: { color: '#8A8D8A', fontSize: 12, flex: 1 },
  addButton: { backgroundColor: '#19202A', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9 },
  addButtonDone: { backgroundColor: '#E5F0E6' },
  addButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  addButtonTextDone: { color: '#2F7E3F' },
});
