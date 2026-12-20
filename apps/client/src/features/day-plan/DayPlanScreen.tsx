import React from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';

import { getOrderedTravelSegments } from '@/data/planning';

/**
 * 当天计划中的一个行程节点。数据结构只描述页面需要的内容，后续可以直接映射到共享数据模型。
 */
export type DayPlanPlace = {
  id: string;
  time: string;
  title: string;
  subtitle: string;
  detail: string;
  status: 'confirmed' | 'conditional';
  category: string;
  duration?: string;
  note?: string;
  accent?: 'vermilion' | 'moss' | 'amber';
};

export type DayPlanTravel = {
  id: string;
  mode: string;
  duration: string;
  detail: string;
  from: string;
  to: string;
};

export type DayPlanEntry =
  | ({ type: 'place' } & DayPlanPlace)
  | ({ type: 'travel' } & DayPlanTravel);

export type DayPlanData = {
  dateLabel: string;
  city: string;
  headline: string;
  weather: string;
  temperature: string;
  affectedPlan?: {
    title: string;
    detail: string;
    actionLabel: string;
  };
  entries: DayPlanEntry[];
};

export type SharedDayPlan = {
  date: string;
  city: string;
  title: string;
  focus?: string;
  weather: string;
  alert?: string;
  places: Array<{
    id: string;
    name: string;
    area?: string;
    status: 'confirmed' | 'conditional' | 'candidate' | 'backup';
    startTime?: string;
    durationMinutes?: number;
    note?: string;
    bookingRequired?: boolean;
    category?: string;
  }>;
  travelSegments: Array<{
    id: string;
    fromPlaceId: string;
    toPlaceId: string;
    mode: string;
    durationMinutes: number;
    summary: string;
  }>;
};

export type DayPlanScreenProps = {
  day?: DayPlanData | SharedDayPlan;
  onBack?: () => void;
  onOpenItem?: (id: string) => void;
  onTogglePlaceStatus?: (id: string) => void;
  onOpenNextStop?: () => void;
  onAdjustPlan?: () => void;
  onClearAdjustment?: () => void;
  onOpenMap?: () => void;
  adjustmentNotice?: string;
};

const colors = {
  canvas: '#F5F3EE',
  surface: '#FFFEFA',
  surfaceMuted: '#ECEAE3',
  ink: '#18202A',
  inkMuted: '#6C747D',
  inkFaint: '#9BA09E',
  line: '#D8D6CF',
  lineStrong: '#B6B8B1',
  moss: '#4D7762',
  mossSoft: '#DCE8DD',
  amber: '#B47838',
  amberSoft: '#F4E6D0',
  vermilion: '#C9553C',
  vermilionSoft: '#F7DDD5',
  white: '#FFFFFF',
};

function formatDateLabel(dateString: string) {
  const parts = dateString.split('-').map(Number);
  if (parts.length !== 3 || parts.some((part) => Number.isNaN(part))) return dateString;
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${parts[1]} 月 ${parts[2]} 日 · ${weekdays[date.getUTCDay()]}`;
}

function isSharedDayPlan(day: DayPlanData | SharedDayPlan): day is SharedDayPlan {
  return 'places' in day && 'travelSegments' in day;
}

function normaliseDayPlan(day: DayPlanData | SharedDayPlan): DayPlanData {
  if (!isSharedDayPlan(day)) return day;

  const placeById = new Map(day.places.map((place) => [place.id, place]));
  const segmentsByFrom = new Map<string, SharedDayPlan['travelSegments']>();
  const orderedSegments = getOrderedTravelSegments(day);
  orderedSegments.forEach((segment) => {
    const existing = segmentsByFrom.get(segment.fromPlaceId) ?? [];
    existing.push(segment);
    segmentsByFrom.set(segment.fromPlaceId, existing);
  });

  const entries: DayPlanEntry[] = [];
  const matchedSegmentIds = new Set<string>();
  day.places.forEach((place, index) => {
    // 共享数据中的第一段交通有时从酒店出发。没有对应地点时，把它保留在第一张卡片之前。
    if (index === 0) {
      orderedSegments.filter((segment) => !placeById.has(segment.fromPlaceId)).forEach((segment) => {
        matchedSegmentIds.add(segment.id);
        entries.push({
          type: 'travel',
          id: segment.id,
          mode: segment.mode === 'train' ? '电车' : segment.mode === 'bus' ? '巴士' : segment.mode === 'walk' ? '步行' : segment.mode,
          duration: `${segment.durationMinutes} 分钟`,
          detail: segment.summary,
          from: '住宿',
          to: place.name,
        });
      });
    }

    entries.push({
      type: 'place',
      id: place.id,
      time: place.startTime ?? '待定',
      title: place.name,
      subtitle: `${place.area ?? day.city} · ${place.category === 'food' ? '美食' : place.category === 'shopping' ? '购物' : '京都行程'}`,
      detail: place.note ?? '留出一点时间，按现场情况慢慢探索。',
      status: place.status === 'confirmed' ? 'confirmed' : 'conditional',
      category: place.area ?? day.city,
      duration: place.durationMinutes ? `约 ${place.durationMinutes} 分钟` : undefined,
      note: place.bookingRequired ? `需要预约票${place.note ? ` · ${place.note}` : ''}` : place.note,
      accent: place.status === 'confirmed' ? 'moss' : 'amber',
    });

    (segmentsByFrom.get(place.id) ?? []).forEach((segment) => {
      matchedSegmentIds.add(segment.id);
      entries.push({
        type: 'travel',
        id: segment.id,
        mode: segment.mode === 'train' ? '电车' : segment.mode === 'bus' ? '巴士' : segment.mode === 'walk' ? '步行' : segment.mode,
        duration: `${segment.durationMinutes} 分钟`,
        detail: segment.summary,
        from: place.name,
        to: placeById.get(segment.toPlaceId)?.name ?? day.city,
      });
    });
  });

  // 如果某条交通段引用了尚未导入的地点，仍然保留它，避免路线信息静默丢失。
  orderedSegments.filter((segment) => !matchedSegmentIds.has(segment.id)).forEach((segment) => {
    entries.push({
      type: 'travel',
      id: segment.id,
      mode: segment.mode,
      duration: `${segment.durationMinutes} 分钟`,
      detail: segment.summary,
      from: segment.fromPlaceId,
      to: segment.toPlaceId,
    });
  });

  return {
    dateLabel: formatDateLabel(day.date),
    city: day.city,
    headline: day.focus ?? day.title,
    weather: day.weather,
    temperature: day.weather,
    affectedPlan: day.alert ? { title: '有 1 项安排需要确认', detail: day.alert, actionLabel: '查看变更' } : undefined,
    entries,
  };
}
const defaultDay: DayPlanData = {
  dateLabel: '1 月 22 日 · 周五',
  city: '京都',
  headline: '慢一点，把京都走进心里',
  weather: '晴 · 3–9°C',
  temperature: '3–9°C',
  affectedPlan: {
    title: '有 1 项安排需要确认',
    detail: '任天堂博物馆入场时间还未确定，建议在午餐前完成预约检查。',
    actionLabel: '查看变更',
  },
  entries: [
    {
      type: 'place',
      id: 'fushimi-inari',
      time: '08:30',
      title: '伏见稻荷大社',
      subtitle: 'Fushimi Inari Taisha',
      detail: '清晨人少，沿千本鸟居走到三之峰。',
      status: 'confirmed',
      category: '神社 · 京都南部',
      duration: '约 90 分钟',
      note: '从京都站出发，乘 JR 奈良线约 5 分钟',
      accent: 'vermilion',
    },
    {
      type: 'travel',
      id: 'travel-fushimi-uji',
      mode: '电车',
      duration: '20 分钟',
      detail: 'JR 奈良线 · 伏见稻荷 → 宇治',
      from: '伏见稻荷',
      to: '宇治',
    },
    {
      type: 'place',
      id: 'uji-bridge',
      time: '11:00',
      title: '宇治桥 & 平等院',
      subtitle: 'Uji Bridge & Byodoin',
      detail: '沿宇治川散步，留出时间吃一碗抹茶荞麦面。',
      status: 'confirmed',
      category: '散步 · 宇治',
      duration: '约 2 小时',
      note: '平等院凤凰堂需要单独购买内部参观券',
      accent: 'moss',
    },
    {
      type: 'travel',
      id: 'travel-uji-nintendo',
      mode: '步行 + 电车',
      duration: '35 分钟',
      detail: '宇治 → 小倉 → 任天堂博物馆',
      from: '宇治',
      to: '任天堂博物馆',
    },
    {
      type: 'place',
      id: 'nintendo-museum',
      time: '14:30',
      title: '任天堂博物馆',
      subtitle: 'Nintendo Museum',
      detail: '入场时段待确认，保留 30 分钟的交通缓冲。',
      status: 'conditional',
      category: '展览 · 宇治小仓',
      duration: '约 2 小时',
      note: '需要预约票 · 建议提前 15 分钟到达',
      accent: 'amber',
    },
    {
      type: 'travel',
      id: 'travel-nintendo-nishiki',
      mode: '电车',
      duration: '30 分钟',
      detail: '小倉 → 四条河原町',
      from: '任天堂博物馆',
      to: '锦市场',
    },
    {
      type: 'place',
      id: 'nishiki-market',
      time: '18:30',
      title: '锦市场晚餐',
      subtitle: 'Nishiki Market',
      detail: '先逛市场，再决定附近居酒屋，给晚上留一点弹性。',
      status: 'conditional',
      category: '美食 · 四条',
      duration: '约 90 分钟',
      note: '市场多数店铺 18:00 左右开始收摊',
      accent: 'moss',
    },
  ],
};

function StatusBadge({ status }: { status: DayPlanPlace['status'] }) {
  const isConfirmed = status === 'confirmed';
  return (
    <View
      style={[styles.statusBadge, isConfirmed ? styles.statusBadgeConfirmed : styles.statusBadgeConditional]}
      accessible
      accessibilityLabel={isConfirmed ? '已确认' : '条件安排'}
    >
      <View style={[styles.statusDot, isConfirmed ? styles.statusDotConfirmed : styles.statusDotConditional]} />
      <Text style={[styles.statusText, isConfirmed ? styles.statusTextConfirmed : styles.statusTextConditional]}>
        {isConfirmed ? '已确认' : '条件安排'}
      </Text>
    </View>
  );
}

function MapOverview({ day, width, onOpenMap }: { day: DayPlanData; width: number; onOpenMap?: () => void }) {
  return (
    <Pressable
      style={[styles.mapCard, { width: Math.min(width, 560) }]}
      onPress={onOpenMap}
      accessibilityRole={onOpenMap ? 'button' : undefined}
      accessibilityLabel="打开京都当天路线地图"
    >
      <View style={styles.mapHeader}>
        <View>
          <Text style={styles.eyebrow}>ROUTE OVERVIEW</Text>
          <Text style={styles.mapTitle}>京都南部 → 四条</Text>
        </View>
        <View style={styles.mapMeta}>
          <Text style={styles.mapMetaTop}>4 站</Text>
          <Text style={styles.mapMetaBottom}>约 8.4 km</Text>
        </View>
      </View>
      <View style={styles.mapCanvas}>
        <View style={[styles.mapRoad, styles.mapRoadOne]} />
        <View style={[styles.mapRoad, styles.mapRoadTwo]} />
        <View style={[styles.mapRoad, styles.mapRoadThree]} />
        <View style={[styles.mapRiver, styles.mapRiverOne]} />
        <View style={[styles.routeLine, styles.routeLineOne]} />
        <View style={[styles.routeLine, styles.routeLineTwo]} />
        <View style={[styles.routeLine, styles.routeLineThree]} />
        <MapPin style={styles.pinOne} index="01" color={colors.vermilion} label="伏见稻荷" />
        <MapPin style={styles.pinTwo} index="02" color={colors.moss} label="宇治" />
        <MapPin style={styles.pinThree} index="03" color={colors.amber} label="博物馆" />
        <MapPin style={styles.pinFour} index="04" color={colors.ink} label="锦市场" />
        <View style={styles.mapNorth}><Text style={styles.mapNorthText}>N</Text><View style={styles.mapNorthLine} /></View>
      </View>
      <View style={styles.mapFooter}>
        <View style={styles.mapWeather}><Text style={styles.mapWeatherSymbol}>◒</Text><Text style={styles.mapWeatherText}>{day.weather}</Text></View>
        <Text style={styles.mapOpenText}>查看地图  ›</Text>
      </View>
    </Pressable>
  );
}

function MapPin({ style, index, color, label }: { style: StyleProp<ViewStyle>; index: string; color: string; label: string }) {
  return (
    <View style={[styles.mapPinWrap, style]}>
      <View style={[styles.mapPin, { backgroundColor: color }]}><Text style={styles.mapPinIndex}>{index}</Text></View>
      <Text style={styles.mapPinLabel}>{label}</Text>
    </View>
  );
}

function Legend() {
  return (
    <View style={styles.legend}>
      <Text style={styles.legendTitle}>计划状态</Text>
      <View style={styles.legendItems}>
        <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: colors.moss }]} /><Text style={styles.legendText}>已确认</Text></View>
        <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: colors.amber }]} /><Text style={styles.legendText}>条件安排</Text></View>
        <View style={styles.legendItem}><View style={[styles.legendDash, { backgroundColor: colors.inkFaint }]} /><Text style={styles.legendText}>交通段</Text></View>
      </View>
    </View>
  );
}

function TravelSegment({ entry }: { entry: DayPlanTravel }) {
  return (
    <View style={styles.travelSegment}>
      <View style={styles.travelRail}><View style={styles.travelLine} /><View style={styles.travelArrow}><Text style={styles.travelArrowText}>↓</Text></View></View>
      <View style={styles.travelBody}>
        <View style={styles.travelTopline}>
          <Text style={styles.travelMode}>{entry.mode}</Text>
          <Text style={styles.travelDuration}>{entry.duration}</Text>
        </View>
        <Text style={styles.travelDetail}>{entry.detail}</Text>
      </View>
    </View>
  );
}

function PlaceCard({ entry, onOpenItem, onTogglePlaceStatus }: { entry: DayPlanPlace; onOpenItem?: (id: string) => void; onTogglePlaceStatus?: (id: string) => void }) {
  const accent = entry.accent === 'vermilion' ? colors.vermilion : entry.accent === 'amber' ? colors.amber : colors.moss;
  return (
    <View style={styles.timelineRow}>
      <View style={styles.timelineRail}>
        <View style={[styles.timelineDot, { backgroundColor: accent }]} />
        <View style={styles.timelineLine} />
      </View>
      <Pressable
        style={styles.placeCard}
        onPress={() => onOpenItem?.(entry.id)}
        accessibilityRole={onOpenItem ? 'button' : undefined}
        accessibilityLabel={`打开${entry.title}详情`}
      >
        <View style={styles.placeTopline}>
          <Text style={styles.placeTime}>{entry.time}</Text>
          <StatusBadge status={entry.status} />
        </View>
        <Text style={styles.placeTitle}>{entry.title}</Text>
        <Text style={styles.placeSubtitle}>{entry.subtitle}</Text>
        <Text style={styles.placeDetail}>{entry.detail}</Text>
        {onTogglePlaceStatus ? (
          <Pressable
            onPress={() => onTogglePlaceStatus(entry.id)}
            style={styles.consensusAction}
            accessibilityRole="button"
            accessibilityLabel={entry.status === 'confirmed' ? `将${entry.title}改为条件安排` : `确认${entry.title}`}
          >
            <Text style={styles.consensusActionText}>{entry.status === 'confirmed' ? '已共同确认 · 点击改为条件安排' : '待共同确认 · 点击确认'}</Text>
          </Pressable>
        ) : null}
        <View style={styles.placeMetaRow}>
          <View style={styles.placeMetaItem}><Text style={styles.placeMetaIcon}>◷</Text><Text style={styles.placeMetaText}>{entry.duration}</Text></View>
          <View style={styles.placeMetaItem}><Text style={styles.placeMetaIcon}>⌖</Text><Text style={styles.placeMetaText}>{entry.category}</Text></View>
        </View>
        {entry.note ? <View style={[styles.placeNote, { borderLeftColor: accent }]}><Text style={styles.placeNoteText}>{entry.note}</Text></View> : null}
        <Text style={styles.placeOpen}>查看地点详情  ›</Text>
      </Pressable>
    </View>
  );
}

function AffectedPlan({ affectedPlan, onAdjustPlan }: { affectedPlan: NonNullable<DayPlanData['affectedPlan']>; onAdjustPlan?: () => void }) {
  return (
    <View style={styles.affectedCard}>
      <View style={styles.affectedIcon}><Text style={styles.affectedIconText}>!</Text></View>
      <View style={styles.affectedContent}>
        <View style={styles.affectedTitleRow}><Text style={styles.affectedTitle}>{affectedPlan.title}</Text><Text style={styles.affectedChevron}>⌄</Text></View>
        <Text style={styles.affectedDetail}>{affectedPlan.detail}</Text>
        <Pressable onPress={onAdjustPlan} style={styles.affectedAction} accessibilityRole="button"><Text style={styles.affectedActionText}>{affectedPlan.actionLabel}  →</Text></Pressable>
      </View>
    </View>
  );
}

function NextStop({ next, onOpenNextStop }: { next: DayPlanPlace | undefined; onOpenNextStop?: () => void }) {
  if (!next) return null;
  return (
    <Pressable onPress={onOpenNextStop} style={styles.nextStop} accessibilityRole={onOpenNextStop ? 'button' : undefined} accessibilityLabel="打开下一站详情">
      <View style={styles.nextStopTag}><Text style={styles.nextStopTagText}>NEXT STOP</Text></View>
      <View style={styles.nextStopMain}><View><Text style={styles.nextStopTime}>{next.time} · {next.title}</Text><Text style={styles.nextStopHint}>准备出发 · {next.duration}</Text></View><Text style={styles.nextStopArrow}>→</Text></View>
    </Pressable>
  );
}

export function DayPlanScreen({ day, onBack, onOpenItem, onTogglePlaceStatus, onOpenNextStop, onAdjustPlan, onClearAdjustment, onOpenMap, adjustmentNotice }: DayPlanScreenProps) {
  const { width } = useWindowDimensions();
  const resolvedDay = normaliseDayPlan(day ?? defaultDay);
  const contentWidth = Math.max(0, width - 32);
  const nextPlace = resolvedDay.entries.find((entry): entry is DayPlanEntry & { type: 'place' } => entry.type === 'place');

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable onPress={onBack} style={styles.headerButton} accessibilityRole="button" accessibilityLabel="返回旅行总览"><Text style={styles.headerButtonText}>‹</Text></Pressable>
          <View style={styles.headerCenter}><Text style={styles.headerDate}>{resolvedDay.dateLabel}</Text><Text style={styles.headerCity}>{resolvedDay.city}</Text></View>
          <View style={styles.headerRight}><Pressable style={styles.headerIconButton} accessibilityLabel="打开日历"><Text style={styles.headerIcon}>□</Text></Pressable><Pressable style={styles.headerIconButton} accessibilityLabel="更多操作"><Text style={styles.headerIcon}>•••</Text></Pressable></View>
        </View>

        <View style={styles.titleBlock}>
          <View style={styles.titleRule} />
          <Text style={styles.pageTitle}>{resolvedDay.city}</Text>
          <Text style={styles.pageSubtitle}>{resolvedDay.headline}</Text>
        </View>

        {resolvedDay.affectedPlan ? <AffectedPlan affectedPlan={resolvedDay.affectedPlan} onAdjustPlan={onAdjustPlan} /> : null}
        {adjustmentNotice ? (
          <View style={styles.adjustmentNotice}>
            <View style={styles.adjustmentNoticeCopy}>
              <Text style={styles.adjustmentNoticeTitle}>已生成一份可执行备选</Text>
              <Text style={styles.adjustmentNoticeText}>{adjustmentNotice}</Text>
            </View>
            <Pressable onPress={onClearAdjustment} accessibilityRole="button" accessibilityLabel="恢复原计划" style={styles.adjustmentNoticeAction}>
              <Text style={styles.adjustmentNoticeActionText}>恢复</Text>
            </Pressable>
          </View>
        ) : null}
        <MapOverview day={resolvedDay} width={contentWidth} onOpenMap={onOpenMap} />
        <Legend />

        <View style={styles.timelineHeader}><Text style={styles.sectionLabel}>今日安排</Text><Text style={styles.sectionMeta}>{resolvedDay.entries.filter((entry) => entry.type === 'place').length} 个地点 · {resolvedDay.temperature}</Text></View>
        <View style={styles.timeline}>{resolvedDay.entries.map((entry) => entry.type === 'place' ? <PlaceCard key={entry.id} entry={entry} onOpenItem={onOpenItem} onTogglePlaceStatus={onTogglePlaceStatus} /> : <TravelSegment key={entry.id} entry={entry} />)}</View>
        <NextStop next={nextPlace} onOpenNextStop={onOpenNextStop} />

        <View style={styles.bottomActions}>
          <Pressable onPress={onAdjustPlan} style={styles.secondaryAction} accessibilityRole="button"><Text style={styles.secondaryActionText}>调整今天的路线</Text></Pressable>
          <Pressable onPress={onOpenMap} style={styles.primaryAction} accessibilityRole="button"><Text style={styles.primaryActionText}>开始导航 <Text style={styles.primaryArrow}>→</Text></Text></Pressable>
        </View>
        <Text style={styles.footerHint}>行程会根据预约、天气和现场情况随时调整</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 32, maxWidth: 640, width: '100%', alignSelf: 'center' },
  header: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerButton: { width: 42, height: 42, alignItems: 'flex-start', justifyContent: 'center' },
  headerButtonText: { fontSize: 34, lineHeight: 36, fontWeight: '300', color: colors.ink },
  headerCenter: { alignItems: 'center', flex: 1 },
  headerDate: { color: colors.inkMuted, fontSize: 12, letterSpacing: 0.4 },
  headerCity: { color: colors.ink, fontSize: 16, fontWeight: '700', marginTop: 2 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  headerIconButton: { height: 38, minWidth: 34, alignItems: 'center', justifyContent: 'center' },
  headerIcon: { color: colors.ink, fontSize: 18, letterSpacing: 1 },
  titleBlock: { paddingTop: 12, paddingBottom: 18 },
  titleRule: { width: 28, height: 3, backgroundColor: colors.vermilion, marginBottom: 12 },
  pageTitle: { color: colors.ink, fontSize: 40, lineHeight: 45, fontWeight: '800', letterSpacing: -1.2 },
  pageSubtitle: { color: colors.inkMuted, fontSize: 14, lineHeight: 21, marginTop: 4 },
  affectedCard: { backgroundColor: colors.amberSoft, borderRadius: 16, padding: 14, flexDirection: 'row', marginBottom: 14 },
  affectedIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  affectedIconText: { color: colors.white, fontWeight: '800', fontSize: 16 },
  affectedContent: { flex: 1 },
  affectedTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  affectedTitle: { color: colors.ink, fontWeight: '800', fontSize: 14 },
  affectedChevron: { color: colors.amber, fontSize: 17 },
  affectedDetail: { color: '#7A5A34', fontSize: 12, lineHeight: 18, marginTop: 4, paddingRight: 6 },
  affectedAction: { alignSelf: 'flex-start', marginTop: 8 },
  affectedActionText: { color: colors.amber, fontWeight: '800', fontSize: 12 },
  mapCard: { backgroundColor: colors.surface, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: colors.line, marginBottom: 12, alignSelf: 'center' },
  mapHeader: { paddingHorizontal: 16, paddingTop: 15, paddingBottom: 12, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  eyebrow: { color: colors.inkFaint, fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  mapTitle: { color: colors.ink, fontSize: 16, fontWeight: '800', marginTop: 3 },
  mapMeta: { alignItems: 'flex-end' },
  mapMetaTop: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  mapMetaBottom: { color: colors.inkMuted, fontSize: 11, marginTop: 2 },
  mapCanvas: { height: 190, backgroundColor: '#E9E7DE', overflow: 'hidden', position: 'relative' },
  mapRoad: { position: 'absolute', backgroundColor: '#D6D4CA', height: 1, width: '130%', transformOrigin: 'left center' as never },
  mapRoadOne: { left: -24, top: 45, transform: [{ rotate: '15deg' }] },
  mapRoadTwo: { left: -8, top: 126, transform: [{ rotate: '-11deg' }] },
  mapRoadThree: { left: 160, top: -10, width: '70%', transform: [{ rotate: '80deg' }] },
  mapRiver: { position: 'absolute', width: 14, height: '120%', backgroundColor: '#C6D8D6', opacity: 0.9 },
  mapRiverOne: { right: 72, top: -24, transform: [{ rotate: '20deg' }] },
  routeLine: { position: 'absolute', height: 2, backgroundColor: colors.ink, transformOrigin: 'left center' as never },
  routeLineOne: { left: '23%', top: '37%', width: '22%', transform: [{ rotate: '12deg' }] },
  routeLineTwo: { left: '44%', top: '43%', width: '28%', transform: [{ rotate: '-17deg' }] },
  routeLineThree: { left: '70%', top: '35%', width: '18%', transform: [{ rotate: '27deg' }] },
  mapPinWrap: { position: 'absolute', alignItems: 'center' },
  pinOne: { left: '13%', top: '31%' },
  pinTwo: { left: '36%', top: '47%' },
  pinThree: { left: '65%', top: '24%' },
  pinFour: { left: '82%', top: '48%' },
  mapPin: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.white },
  mapPinIndex: { color: colors.white, fontSize: 9, fontWeight: '800' },
  mapPinLabel: { color: colors.ink, fontSize: 10, fontWeight: '700', marginTop: 4, backgroundColor: 'rgba(255,254,250,0.78)', paddingHorizontal: 4, paddingVertical: 2, borderRadius: 4 },
  mapNorth: { position: 'absolute', right: 14, top: 14, alignItems: 'center' },
  mapNorthText: { color: colors.inkMuted, fontSize: 10, fontWeight: '800' },
  mapNorthLine: { width: 1, height: 13, backgroundColor: colors.inkMuted, marginTop: 2 },
  mapFooter: { minHeight: 44, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mapWeather: { flexDirection: 'row', alignItems: 'center' },
  mapWeatherSymbol: { color: colors.amber, fontSize: 17, marginRight: 6 },
  mapWeatherText: { color: colors.inkMuted, fontSize: 12 },
  mapOpenText: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  legend: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line, marginBottom: 18 },
  legendTitle: { color: colors.inkFaint, fontSize: 10, letterSpacing: 1.1, fontWeight: '800', marginBottom: 8 },
  legendItems: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  legendItem: { flexDirection: 'row', alignItems: 'center', marginRight: 18, marginBottom: 3 },
  legendDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  legendDash: { width: 12, height: 2, marginRight: 6 },
  legendText: { color: colors.inkMuted, fontSize: 11 },
  timelineHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 },
  sectionLabel: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  sectionMeta: { color: colors.inkMuted, fontSize: 11 },
  timeline: { paddingBottom: 4 },
  timelineRow: { flexDirection: 'row', alignItems: 'stretch' },
  timelineRail: { width: 26, alignItems: 'center', position: 'relative' },
  timelineDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 3, borderColor: colors.canvas, zIndex: 1, marginTop: 20 },
  timelineLine: { position: 'absolute', top: 29, bottom: -10, width: 1, backgroundColor: colors.lineStrong },
  placeCard: { flex: 1, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 14, marginBottom: 10 },
  placeTopline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  placeTime: { color: colors.ink, fontSize: 13, fontWeight: '800', letterSpacing: 0.2 },
  statusBadge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4, flexDirection: 'row', alignItems: 'center' },
  statusBadgeConfirmed: { backgroundColor: colors.mossSoft },
  statusBadgeConditional: { backgroundColor: colors.amberSoft },
  statusDot: { width: 6, height: 6, borderRadius: 3, marginRight: 5 },
  statusDotConfirmed: { backgroundColor: colors.moss },
  statusDotConditional: { backgroundColor: colors.amber },
  statusText: { fontSize: 10, fontWeight: '800' },
  statusTextConfirmed: { color: colors.moss },
  statusTextConditional: { color: colors.amber },
  placeTitle: { color: colors.ink, fontSize: 19, lineHeight: 24, fontWeight: '800', marginTop: 10 },
  placeSubtitle: { color: colors.inkFaint, fontSize: 11, marginTop: 2 },
  placeDetail: { color: colors.inkMuted, fontSize: 12, lineHeight: 18, marginTop: 9 },
  consensusAction: { alignSelf: 'flex-start', marginTop: 9, borderRadius: 8, backgroundColor: colors.surfaceMuted, paddingHorizontal: 8, paddingVertical: 5 },
  consensusActionText: { color: colors.moss, fontSize: 10, fontWeight: '800' },
  placeMetaRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 },
  placeMetaItem: { flexDirection: 'row', alignItems: 'center', marginRight: 14, marginBottom: 3 },
  placeMetaIcon: { color: colors.inkFaint, fontSize: 13, marginRight: 4 },
  placeMetaText: { color: colors.inkMuted, fontSize: 11 },
  placeNote: { borderLeftWidth: 2, paddingLeft: 8, marginTop: 11 },
  placeNoteText: { color: colors.inkMuted, fontSize: 11, lineHeight: 16 },
  placeOpen: { color: colors.ink, fontSize: 11, fontWeight: '800', marginTop: 12 },
  travelSegment: { flexDirection: 'row', minHeight: 62 },
  travelRail: { width: 26, alignItems: 'center', position: 'relative' },
  travelLine: { position: 'absolute', top: 0, bottom: 0, width: 1, borderLeftWidth: 1, borderStyle: 'dashed', borderColor: colors.lineStrong },
  travelArrow: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  travelArrowText: { color: colors.inkMuted, fontSize: 13 },
  travelBody: { flex: 1, paddingVertical: 8, paddingLeft: 2, paddingRight: 10 },
  travelTopline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  travelMode: { color: colors.inkMuted, fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.7 },
  travelDuration: { color: colors.inkFaint, fontSize: 11 },
  travelDetail: { color: colors.inkMuted, fontSize: 12, marginTop: 4 },
  nextStop: { backgroundColor: colors.ink, borderRadius: 16, padding: 14, marginTop: 8, marginBottom: 14 },
  nextStopTag: { alignSelf: 'flex-start', borderWidth: 1, borderColor: '#606870', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3 },
  nextStopTagText: { color: '#CBD0D2', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  nextStopMain: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  nextStopTime: { color: colors.white, fontSize: 16, fontWeight: '800' },
  nextStopHint: { color: '#AAB2B5', fontSize: 11, marginTop: 4 },
  nextStopArrow: { color: colors.white, fontSize: 24, fontWeight: '300' },
  bottomActions: { flexDirection: 'row', marginTop: 2 },
  adjustmentNotice: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 14, backgroundColor: colors.mossSoft, padding: 12, marginBottom: 12 },
  adjustmentNoticeCopy: { flex: 1, paddingRight: 10 },
  adjustmentNoticeTitle: { color: colors.moss, fontSize: 12, fontWeight: '900' },
  adjustmentNoticeText: { color: colors.inkMuted, fontSize: 11, lineHeight: 16, marginTop: 3 },
  adjustmentNoticeAction: { borderRadius: 9, backgroundColor: colors.moss, paddingHorizontal: 11, paddingVertical: 8 },
  adjustmentNoticeActionText: { color: colors.white, fontSize: 11, fontWeight: '900' },
  secondaryAction: { flex: 1, minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  secondaryActionText: { color: colors.ink, fontSize: 12, fontWeight: '800' },
  primaryAction: { flex: 1.05, minHeight: 48, borderRadius: 12, backgroundColor: colors.vermilion, alignItems: 'center', justifyContent: 'center' },
  primaryActionText: { color: colors.white, fontSize: 12, fontWeight: '800' },
  primaryArrow: { fontSize: 17 },
  footerHint: { color: colors.inkFaint, fontSize: 10, textAlign: 'center', marginTop: 12 },
});

export default DayPlanScreen;
