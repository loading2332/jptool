import React from 'react'
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'

export type TripCity = {
  id: string
  name: string
  dateLabel: string
  isCurrent?: boolean
}

export type TripTask = {
  id: string
  label: string
  detail: string
  status: '已完成' | '待确认' | '待处理'
}

export type TripOverviewData = {
  title: string
  dateRange: string
  membersLabel: string
  cities: TripCity[]
  currentCity: string
  currentDateLabel: string
  currentDayLabel: string
  currentWeather: string
  routeSummary: string
  tasks: TripTask[]
}

export type TripOverviewScreenProps = {
  trip?: TripOverviewData
  onOpenToday?: () => void
  onNavigate?: (destination: 'overview' | 'day-plan' | 'tasks' | 'map' | 'import') => void
  onToggleTask?: (taskId: string) => void
}

const palette = {
  background: '#F8F7F2',
  surface: '#FFFFFF',
  ink: '#19202A',
  muted: '#6F7780',
  faint: '#A4A7A5',
  line: '#DDDDD6',
  accent: '#C94132',
  accentSoft: '#F6E4E0',
  success: '#2F7E3F',
  successSoft: '#E7F1E7',
  warning: '#AF7414',
  warningSoft: '#FAEED8',
}

const defaultTrip: TripOverviewData = {
  title: '日本旅行',
  dateRange: '2027 年 1 月 12 日 — 1 月 18 日',
  membersLabel: '3 位旅伴',
  cities: [
    { id: 'osaka', name: '大阪', dateLabel: '1/12', isCurrent: false },
    { id: 'kyoto', name: '京都', dateLabel: '1/13', isCurrent: true },
    { id: 'kawaguchiko', name: '河口湖', dateLabel: '1/15', isCurrent: false },
    { id: 'tokyo', name: '东京', dateLabel: '1/16', isCurrent: false },
  ],
  currentCity: '京都',
  currentDateLabel: '1 月 13 日 · 星期三',
  currentDayLabel: '第 2 天，共 7 天',
  currentWeather: '晴 · 8°C',
  routeSummary: '大阪 → 京都 → 河口湖 → 东京',
  tasks: [
    { id: 'rail', label: '交通', detail: '新干线座位待确认', status: '待确认' },
    { id: 'tickets', label: '票券', detail: '清水寺预约已保存', status: '已完成' },
    { id: 'expense', label: 'AA 记账', detail: '还有 2 笔费用待补充', status: '待处理' },
  ],
}

export function TripOverviewScreen({
  trip = defaultTrip,
  onOpenToday,
  onNavigate,
  onToggleTask,
}: TripOverviewScreenProps) {
  const completedTasks = trip.tasks.filter((task) => task.status === '已完成').length

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>JAPAN TRIP · 2027</Text>
            <Text style={styles.title}>{trip.title}</Text>
            <Text style={styles.dateRange}>{trip.dateRange}</Text>
          </View>
          <View style={styles.memberBadge}>
            <Text style={styles.memberBadgeText}>3</Text>
          </View>
        </View>

        <View style={styles.routeSection}>
          <View style={styles.sectionHeadingRow}>
            <Text style={styles.sectionTitle}>路线</Text>
            <Text style={styles.sectionMeta}>{trip.membersLabel}</Text>
          </View>
          <RouteStrip cities={trip.cities} />
        </View>

        <View style={styles.mapCard}>
          <View style={styles.mapCardHeader}>
            <View>
              <Text style={styles.cardKicker}>ROUTE OVERVIEW</Text>
              <Text style={styles.mapCardTitle}>{trip.routeSummary}</Text>
            </View>
            <View style={styles.mapPinBadge}>
              <Text style={styles.mapPinGlyph}>⌖</Text>
            </View>
          </View>
          <RouteMap cities={trip.cities} />
          <View style={styles.mapFooter}>
            <Text style={styles.mapFooterLabel}>6 个已确认地点</Text>
            <Text style={styles.mapFooterHint}>按城市整理</Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="整理一段新攻略"
          onPress={() => onNavigate?.('import')}
          style={({ pressed }) => [styles.importPrompt, pressed && styles.buttonPressed]}
        >
          <View>
            <Text style={styles.importPromptKicker}>攻略收集</Text>
            <Text style={styles.importPromptTitle}>还有新的攻略？先放进来，再一起决定</Text>
          </View>
          <Text style={styles.importPromptArrow}>→</Text>
        </Pressable>

        <View style={styles.todaySection}>
          <View style={styles.sectionHeadingRow}>
            <Text style={styles.sectionTitle}>今天</Text>
            <Text style={styles.sectionMeta}>{trip.currentDateLabel}</Text>
          </View>
          <View style={styles.todayCard}>
            <View style={styles.todayCardTop}>
              <View style={styles.todayCityRow}>
                <View style={styles.todayCityDot} />
                <Text style={styles.todayCity}>{trip.currentCity}</Text>
              </View>
              <Text style={styles.todayDay}>{trip.currentDayLabel}</Text>
            </View>
            <View style={styles.todayInfoRow}>
              <Text style={styles.todayWeather}>{trip.currentWeather}</Text>
              <Text style={styles.todayInfoDivider}>·</Text>
              <Text style={styles.todayInfo}>3 个安排</Text>
              <Text style={styles.todayInfoDivider}>·</Text>
              <Text style={styles.todayInfo}>步行优先</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="打开今天的计划"
              onPress={onOpenToday}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
            >
              <Text style={styles.primaryButtonLabel}>打开今天的计划</Text>
              <Text style={styles.primaryButtonArrow}>→</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.tasksSection}>
          <View style={styles.sectionHeadingRow}>
            <Text style={styles.sectionTitle}>旅行准备</Text>
            <Text style={styles.sectionMeta}>{completedTasks}/{trip.tasks.length} 已完成</Text>
          </View>
          <View style={styles.taskCard}>
            {trip.tasks.map((task, index) => (
              <Pressable
                key={task.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: task.status === '已完成' }}
                accessibilityLabel={`切换准备事项 ${task.detail}`}
                onPress={() => onToggleTask?.(task.id)}
                style={({ pressed }) => [styles.taskRow, index < trip.tasks.length - 1 && styles.taskRowBorder, pressed && styles.taskRowPressed]}
              >
                <View style={[styles.taskIcon, task.status === '已完成' && styles.taskIconDone]}>
                  <Text style={[styles.taskIconText, task.status === '已完成' && styles.taskIconTextDone]}>
                    {task.status === '已完成' ? '✓' : '•'}
                  </Text>
                </View>
                <View style={styles.taskCopy}>
                  <Text style={styles.taskLabel}>{task.label}</Text>
                  <Text style={styles.taskDetail}>{task.detail}</Text>
                </View>
                <StatusPill status={task.status} />
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
      <BottomNavigation active="overview" onNavigate={onNavigate} />
    </SafeAreaView>
  )
}

type RouteStripProps = {
  cities: TripCity[]
}

function RouteStrip({ cities }: RouteStripProps) {
  return (
    <View style={styles.routeStrip}>
      {cities.map((city, index) => (
        <React.Fragment key={city.id}>
          <View style={styles.routeStop}>
            <View style={[styles.routeDot, city.isCurrent && styles.routeDotCurrent]}>
              {city.isCurrent ? <View style={styles.routeDotInner} /> : null}
            </View>
            <Text style={[styles.routeCity, city.isCurrent && styles.routeCityCurrent]}>{city.name}</Text>
            <Text style={styles.routeDate}>{city.dateLabel}</Text>
          </View>
          {index < cities.length - 1 ? <View style={styles.routeConnector} /> : null}
        </React.Fragment>
      ))}
    </View>
  )
}

function RouteMap({ cities }: RouteStripProps) {
  const positions = ['9%', '34%', '62%', '87%']

  return (
    <View style={styles.mapCanvas}>
      <View style={styles.mapGridHorizontalOne} />
      <View style={styles.mapGridHorizontalTwo} />
      <View style={styles.mapGridVerticalOne} />
      <View style={styles.mapGridVerticalTwo} />
      <View style={styles.mapCoastline} />
      <View style={styles.mapRouteSegmentOne} />
      <View style={styles.mapRouteSegmentTwo} />
      <View style={styles.mapRouteSegmentThree} />
      {cities.map((city, index) => (
        <View key={city.id} style={[styles.mapStop, { left: positions[index] }]}>
          <View style={[styles.mapStopDot, city.isCurrent && styles.mapStopDotCurrent]} />
          <Text style={[styles.mapStopLabel, city.isCurrent && styles.mapStopLabelCurrent]}>{city.name}</Text>
        </View>
      ))}
      <View style={styles.mapCompass}>
        <Text style={styles.mapCompassText}>N</Text>
      </View>
    </View>
  )
}

function StatusPill({ status }: { status: TripTask['status'] }) {
  const isDone = status === '已完成'
  const isPending = status === '待确认'
  return (
    <View style={[styles.statusPill, isDone ? styles.statusDone : isPending ? styles.statusPending : styles.statusTodo]}>
      <Text style={[styles.statusPillText, isDone ? styles.statusDoneText : isPending ? styles.statusPendingText : styles.statusTodoText]}>
        {status}
      </Text>
    </View>
  )
}

type BottomNavigationProps = {
  active: 'overview' | 'day-plan' | 'tasks' | 'map'
  onNavigate?: (destination: 'overview' | 'day-plan' | 'tasks' | 'map') => void
}

function BottomNavigation({ active, onNavigate }: BottomNavigationProps) {
  const items: Array<{ id: BottomNavigationProps['active']; label: string; glyph: string }> = [
    { id: 'overview', label: '总览', glyph: '◉' },
    { id: 'day-plan', label: '计划', glyph: '☷' },
    { id: 'tasks', label: '准备', glyph: '□' },
    { id: 'map', label: '地图', glyph: '⌖' },
  ]

  return (
    <View style={styles.bottomNavigation}>
      {items.map((item) => {
        const isActive = item.id === active
        return (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={`切换到${item.label}`}
            onPress={() => onNavigate?.(item.id)}
            style={({ pressed }) => [styles.navItem, pressed && styles.navItemPressed]}
          >
            <Text style={[styles.navGlyph, isActive && styles.navGlyphActive]}>{item.glyph}</Text>
            <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>{item.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: palette.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 28,
  },
  eyebrow: {
    color: palette.accent,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.6,
    marginBottom: 8,
  },
  title: {
    color: palette.ink,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  dateRange: {
    color: palette.muted,
    fontSize: 13,
    marginTop: 7,
  },
  memberBadge: {
    alignItems: 'center',
    backgroundColor: palette.ink,
    borderRadius: 18,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  memberBadgeText: {
    color: palette.surface,
    fontSize: 14,
    fontWeight: '700',
  },
  routeSection: {
    marginBottom: 22,
  },
  sectionHeadingRow: {
    alignItems: 'baseline',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    color: palette.ink,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.25,
  },
  sectionMeta: {
    color: palette.muted,
    fontSize: 12,
  },
  routeStrip: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  routeStop: {
    alignItems: 'center',
    minWidth: 47,
  },
  routeDot: {
    alignItems: 'center',
    backgroundColor: palette.background,
    borderColor: palette.ink,
    borderRadius: 8,
    borderWidth: 1.5,
    height: 16,
    justifyContent: 'center',
    marginBottom: 8,
    width: 16,
  },
  routeDotCurrent: {
    backgroundColor: palette.accent,
    borderColor: palette.accent,
  },
  routeDotInner: {
    backgroundColor: palette.surface,
    borderRadius: 3,
    height: 5,
    width: 5,
  },
  routeCity: {
    color: palette.ink,
    fontSize: 12,
    fontWeight: '600',
  },
  routeCityCurrent: {
    color: palette.accent,
  },
  routeDate: {
    color: palette.faint,
    fontSize: 10,
    marginTop: 3,
  },
  routeConnector: {
    backgroundColor: palette.line,
    flex: 1,
    height: 1,
    marginHorizontal: 2,
    marginTop: 8,
  },
  mapCard: {
    backgroundColor: palette.surface,
    borderColor: palette.line,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 28,
    overflow: 'hidden',
  },
  importPrompt: {
    alignItems: 'center',
    backgroundColor: palette.accentSoft,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 28,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  importPromptKicker: {
    color: palette.accent,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  importPromptTitle: {
    color: palette.ink,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
  },
  importPromptArrow: {
    color: palette.accent,
    fontSize: 24,
    fontWeight: '700',
  },
  mapCardHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 17,
    paddingTop: 16,
  },
  cardKicker: {
    color: palette.faint,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
    marginBottom: 6,
  },
  mapCardTitle: {
    color: palette.ink,
    fontSize: 15,
    fontWeight: '700',
  },
  mapPinBadge: {
    alignItems: 'center',
    backgroundColor: palette.accentSoft,
    borderRadius: 15,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  mapPinGlyph: {
    color: palette.accent,
    fontSize: 17,
    lineHeight: 19,
  },
  mapCanvas: {
    backgroundColor: '#F0F1ED',
    height: 150,
    marginTop: 15,
    overflow: 'hidden',
    position: 'relative',
  },
  mapGridHorizontalOne: {
    backgroundColor: '#E0E3DD',
    height: 1,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 45,
  },
  mapGridHorizontalTwo: {
    backgroundColor: '#E0E3DD',
    height: 1,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 104,
  },
  mapGridVerticalOne: {
    backgroundColor: '#E0E3DD',
    bottom: 0,
    left: '31%',
    position: 'absolute',
    top: 0,
    width: 1,
  },
  mapGridVerticalTwo: {
    backgroundColor: '#E0E3DD',
    bottom: 0,
    left: '70%',
    position: 'absolute',
    top: 0,
    width: 1,
  },
  mapCoastline: {
    borderColor: '#D0D6CC',
    borderRadius: 100,
    borderWidth: 2,
    height: 160,
    left: '24%',
    position: 'absolute',
    top: -28,
    transform: [{ rotate: '-14deg' }],
    width: 250,
  },
  mapRouteSegmentOne: {
    backgroundColor: palette.accent,
    height: 2,
    left: '12%',
    position: 'absolute',
    top: 81,
    transform: [{ rotate: '-12deg' }],
    width: '24%',
  },
  mapRouteSegmentTwo: {
    backgroundColor: palette.accent,
    height: 2,
    left: '35%',
    position: 'absolute',
    top: 67,
    transform: [{ rotate: '17deg' }],
    width: '29%',
  },
  mapRouteSegmentThree: {
    backgroundColor: palette.accent,
    height: 2,
    left: '62%',
    position: 'absolute',
    top: 75,
    transform: [{ rotate: '-8deg' }],
    width: '26%',
  },
  mapStop: {
    alignItems: 'center',
    position: 'absolute',
    top: 65,
    width: 60,
  },
  mapStopDot: {
    backgroundColor: palette.surface,
    borderColor: palette.accent,
    borderRadius: 6,
    borderWidth: 2,
    height: 12,
    width: 12,
  },
  mapStopDotCurrent: {
    backgroundColor: palette.accent,
  },
  mapStopLabel: {
    color: palette.muted,
    fontSize: 10,
    marginTop: 6,
  },
  mapStopLabelCurrent: {
    color: palette.accent,
    fontWeight: '700',
  },
  mapCompass: {
    alignItems: 'center',
    borderColor: '#C5CAC1',
    borderRadius: 11,
    borderWidth: 1,
    height: 22,
    justifyContent: 'center',
    position: 'absolute',
    right: 12,
    top: 12,
    width: 22,
  },
  mapCompassText: {
    color: palette.muted,
    fontSize: 10,
    fontWeight: '700',
  },
  mapFooter: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 17,
    paddingVertical: 13,
  },
  mapFooterLabel: {
    color: palette.ink,
    fontSize: 12,
    fontWeight: '600',
  },
  mapFooterHint: {
    color: palette.muted,
    fontSize: 12,
  },
  todaySection: {
    marginBottom: 28,
  },
  todayCard: {
    backgroundColor: palette.ink,
    borderRadius: 18,
    padding: 18,
  },
  todayCardTop: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  todayCityRow: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  todayCityDot: {
    backgroundColor: palette.accent,
    borderRadius: 4,
    height: 8,
    marginRight: 8,
    width: 8,
  },
  todayCity: {
    color: palette.surface,
    fontSize: 23,
    fontWeight: '800',
    letterSpacing: -0.35,
  },
  todayDay: {
    color: '#B7BEC5',
    fontSize: 11,
  },
  todayInfoRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginTop: 13,
  },
  todayWeather: {
    color: '#D6D9D7',
    fontSize: 12,
  },
  todayInfo: {
    color: '#AEB6BC',
    fontSize: 12,
  },
  todayInfoDivider: {
    color: '#707980',
    fontSize: 12,
    marginHorizontal: 7,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: palette.accent,
    borderRadius: 11,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 19,
    minHeight: 46,
    paddingHorizontal: 15,
  },
  buttonPressed: {
    opacity: 0.82,
  },
  primaryButtonLabel: {
    color: palette.surface,
    fontSize: 13,
    fontWeight: '700',
  },
  primaryButtonArrow: {
    color: palette.surface,
    fontSize: 20,
    lineHeight: 20,
  },
  tasksSection: {
    marginBottom: 12,
  },
  taskCard: {
    backgroundColor: palette.surface,
    borderColor: palette.line,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 15,
  },
  taskRow: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 68,
    paddingVertical: 11,
  },
  taskRowBorder: {
    borderBottomColor: palette.line,
    borderBottomWidth: 1,
  },
  taskRowPressed: {
    opacity: 0.72,
  },
  taskIcon: {
    alignItems: 'center',
    backgroundColor: palette.warningSoft,
    borderRadius: 14,
    height: 28,
    justifyContent: 'center',
    marginRight: 11,
    width: 28,
  },
  taskIconDone: {
    backgroundColor: palette.successSoft,
  },
  taskIconText: {
    color: palette.warning,
    fontSize: 15,
    fontWeight: '800',
  },
  taskIconTextDone: {
    color: palette.success,
  },
  taskCopy: {
    flex: 1,
    minWidth: 0,
  },
  taskLabel: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  taskDetail: {
    color: palette.muted,
    fontSize: 11,
    marginTop: 3,
  },
  statusPill: {
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  statusDone: {
    backgroundColor: palette.successSoft,
  },
  statusPending: {
    backgroundColor: palette.warningSoft,
  },
  statusTodo: {
    backgroundColor: palette.accentSoft,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  statusDoneText: {
    color: palette.success,
  },
  statusPendingText: {
    color: palette.warning,
  },
  statusTodoText: {
    color: palette.accent,
  },
  bottomNavigation: {
    backgroundColor: palette.surface,
    borderTopColor: palette.line,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingBottom: 7,
    paddingTop: 8,
  },
  navItem: {
    alignItems: 'center',
    minWidth: 58,
    paddingHorizontal: 11,
    paddingVertical: 2,
  },
  navItemPressed: {
    opacity: 0.7,
  },
  navGlyph: {
    color: palette.faint,
    fontSize: 19,
    height: 23,
    lineHeight: 21,
  },
  navGlyphActive: {
    color: palette.accent,
  },
  navLabel: {
    color: palette.faint,
    fontSize: 10,
    marginTop: 2,
  },
  navLabelActive: {
    color: palette.ink,
    fontWeight: '700',
  },
})

export default TripOverviewScreen
