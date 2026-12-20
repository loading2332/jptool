import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { MockTrip } from '@/data/mock-trip';

export type PrepTaskStatus = '已完成' | '待确认' | '待处理';

export type PrepTask = {
  id: string;
  title: string;
  detail: string;
  category: string;
  owner: string;
  ownerInitial: string;
  ownerColor: string;
  dueLabel?: string;
  resourceLabel?: string;
  status: PrepTaskStatus;
};

export type Expense = {
  id: string;
  title: string;
  category: string;
  payer: string;
  payerInitial: string;
  payerColor: string;
  amount: number;
  splitLabel: string;
  status: '已平分' | '待确认';
  dateLabel: string;
};

export type PrepExpenseData = {
  travelers: Array<{ id: string; name: string; initial: string; color: string }>;
  tasks: PrepTask[];
  expenses: Expense[];
};

export type PrepExpenseScreenProps = {
  initialTab?: 'prep' | 'expense';
  data?: PrepExpenseData;
  onBack?: () => void;
  onNavigate?: (destination: 'overview' | 'day-plan' | 'tasks' | 'map') => void;
  onAddExpense?: (expense: Expense) => void;
  onSettleExpense?: (expenseId: string) => void;
  onOpenTaskResource?: (taskId: string) => void;
};

const palette = {
  canvas: '#F8F7F2',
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
  navy: '#243B53',
};

const defaultData: PrepExpenseData = {
  travelers: [
    { id: 'traveler-1', name: '你', initial: '你', color: '#147D68' },
    { id: 'traveler-2', name: '小林', initial: '林', color: '#D98B5F' },
    { id: 'traveler-3', name: '阿泽', initial: '泽', color: '#6879B7' },
  ],
  tasks: [
    { id: 'task-1', title: '确认清水寺预约方式', detail: '需要在 12 月 25 日前决定预约入口', category: '预约', owner: '小林', ownerInitial: '林', ownerColor: '#D98B5F', dueLabel: '12/25 前', resourceLabel: '预约入口', status: '待处理' },
    { id: 'task-2', title: '整理三个人的护照信息', detail: '已放进共享资料夹', category: '资料', owner: '你', ownerInitial: '你', ownerColor: '#147D68', status: '已完成' },
    { id: 'task-3', title: '决定京都午餐候选店', detail: '现场看排队情况，保留两家备选', category: '讨论', owner: '全员', ownerInitial: '3', ownerColor: '#6879B7', dueLabel: '出发前', status: '待确认' },
    { id: 'task-4', title: '购买河口湖交通票', detail: '确认巴士班次后再付款', category: '票券', owner: '阿泽', ownerInitial: '泽', ownerColor: '#6879B7', dueLabel: '12/28 前', status: '待处理' },
  ],
  expenses: [
    { id: 'expense-1', title: '大阪住宿定金', category: '住宿', payer: '你', payerInitial: '你', payerColor: '#147D68', amount: 1680, splitLabel: '每人 ¥560', status: '已平分', dateLabel: '12/18' },
    { id: 'expense-2', title: '关西机场到京都车票', category: '交通', payer: '小林', payerInitial: '林', payerColor: '#D98B5F', amount: 450, splitLabel: '每人 ¥150', status: '待确认', dateLabel: '12/18' },
    { id: 'expense-3', title: '清水寺预约费', category: '票券', payer: '阿泽', payerInitial: '泽', payerColor: '#6879B7', amount: 900, splitLabel: '每人 ¥300', status: '已平分', dateLabel: '12/20' },
  ],
};

/**
 * 把共享行程模型转换成准备页需要的展示模型。
 * 这样页面接入真实协作数据时，任务仍然只维护一份来源。
 */
export function mapTripToPrepExpenseData(trip: MockTrip): PrepExpenseData {
  const travelerById = new Map(trip.travelers.map((traveler) => [traveler.id, traveler]));
  const tasks = trip.tasks.map((task) => {
    const owner = task.ownerId ? travelerById.get(task.ownerId) : undefined;
    return {
      id: task.id,
      title: task.title,
      detail: task.dueDate ? `需要在 ${task.dueDate} 前完成` : '由三个人共同确认',
      category: task.category === 'booking' ? '预约' : task.category === 'document' ? '资料' : task.category === 'packing' ? '行李' : '讨论',
      owner: owner?.name ?? '全员',
      ownerInitial: owner?.initials ?? '3',
      ownerColor: owner?.color ?? '#6879B7',
      dueLabel: task.dueDate?.slice(5).replace('-', '/'),
      resourceLabel: task.category === 'booking' ? '打开预约入口' : undefined,
      status: task.completed ? '已完成' as const : task.category === 'discussion' ? '待确认' as const : '待处理' as const,
    };
  });
  return {
    travelers: trip.travelers.map((traveler) => ({ id: traveler.id, name: traveler.name, initial: traveler.initials, color: traveler.color })),
    tasks,
    expenses: trip.expenses?.map((expense) => {
      const payer = travelerById.get(expense.payerId);
      const participantCount = Math.max(expense.participantIds.length, 1);
      return {
        id: expense.id,
        title: expense.title,
        category: '共同支出',
        payer: payer?.name ?? '旅伴',
        payerInitial: payer?.initials ?? '?',
        payerColor: payer?.color ?? '#6879B7',
        amount: expense.amount,
        splitLabel: `每人 ${formatMoney(Math.round(expense.amount / participantCount))}`,
        status: expense.status === 'pending' ? '待确认' : '已平分',
        dateLabel: expense.spentAt.slice(5).replace('-', '/'),
      };
    }) ?? defaultData.expenses,
  };
}

function formatMoney(amount: number) {
  return `¥${amount.toLocaleString('zh-CN')}`;
}

export function PrepExpenseScreen({
  initialTab = 'prep',
  data = defaultData,
  onBack,
  onNavigate,
  onAddExpense,
  onSettleExpense,
  onOpenTaskResource,
}: PrepExpenseScreenProps) {
  const [tab, setTab] = useState<'prep' | 'expense'>(initialTab);
  const [taskState, setTaskState] = useState<Record<string, PrepTaskStatus>>(
    Object.fromEntries(data.tasks.map((task) => [task.id, task.status])),
  );
  const [expenseState, setExpenseState] = useState(data.expenses);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftAmount, setDraftAmount] = useState('');

  useEffect(() => {
    setTaskState(Object.fromEntries(data.tasks.map((task) => [task.id, task.status])));
    setExpenseState(data.expenses);
  }, [data]);

  const completedCount = Object.values(taskState).filter((status) => status === '已完成').length;
  const totalExpense = expenseState.reduce((sum, expense) => sum + expense.amount, 0);
  const pendingExpenses = expenseState.filter((expense) => expense.status === '待确认');
  const averageExpense = Math.round(totalExpense / data.travelers.length);

  const balanceHint = useMemo(() => {
    if (pendingExpenses.length === 0) return '三个人已经对齐，当前没有待确认费用';
    return `${pendingExpenses.length} 笔费用需要确认，确认后再结算最省心`;
  }, [pendingExpenses.length]);

  const toggleTask = (task: PrepTask) => {
    const nextStatus: PrepTaskStatus = taskState[task.id] === '已完成' ? '待处理' : '已完成';
    setTaskState((current) => ({ ...current, [task.id]: nextStatus }));
  };

  const settleExpense = (expense: Expense) => {
    setExpenseState((current) => current.map((item) => item.id === expense.id ? { ...item, status: '已平分' } : item));
    onSettleExpense?.(expense.id);
  };

  const addExpense = () => {
    const amount = Number(draftAmount);
    if (!draftTitle.trim() || !Number.isFinite(amount) || amount <= 0) return;
    const expense: Expense = {
      id: `expense-${Date.now()}`,
      title: draftTitle.trim(),
      category: '其他',
      payer: '你',
      payerInitial: '你',
      payerColor: '#147D68',
      amount,
      splitLabel: `每人 ${formatMoney(Math.round(amount / data.travelers.length))}`,
      status: '待确认',
      dateLabel: '今天',
    };
    setExpenseState((current) => [expense, ...current]);
    onAddExpense?.(expense);
    setDraftTitle('');
    setDraftAmount('');
    setShowExpenseForm(false);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.page}>
        <View style={styles.header}>
          <Pressable onPress={onBack} style={styles.backButton} accessibilityRole="button" accessibilityLabel="返回旅行总览">
            <Text style={styles.backButtonText}>‹</Text>
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>TRIP CONTROL · JAPAN 2027</Text>
            <Text style={styles.title}>准备与记账</Text>
          </View>
          <View style={styles.avatarStack}>
            {data.travelers.map((traveler) => <View key={traveler.id} style={[styles.avatar, { backgroundColor: traveler.color }]}><Text style={styles.avatarText}>{traveler.initial}</Text></View>)}
          </View>
        </View>

        <View style={styles.tabBar}>
          <Pressable onPress={() => setTab('prep')} style={[styles.tab, tab === 'prep' && styles.tabActive]} accessibilityRole="tab" accessibilityState={{ selected: tab === 'prep' }}>
            <Text style={[styles.tabText, tab === 'prep' && styles.tabTextActive]}>准备事项</Text>
            <Text style={[styles.tabMeta, tab === 'prep' && styles.tabTextActive]}>{data.tasks.length}</Text>
          </Pressable>
          <Pressable onPress={() => setTab('expense')} style={[styles.tab, tab === 'expense' && styles.tabActive]} accessibilityRole="tab" accessibilityState={{ selected: tab === 'expense' }}>
            <Text style={[styles.tabText, tab === 'expense' && styles.tabTextActive]}>AA 记账</Text>
            <Text style={[styles.tabMeta, tab === 'expense' && styles.tabTextActive]}>{expenseState.length}</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {tab === 'prep' ? (
            <PrepContent tasks={data.tasks} taskState={taskState} completedCount={completedCount} onToggleTask={toggleTask} onOpenTaskResource={onOpenTaskResource} />
          ) : (
            <ExpenseContent
              expenses={expenseState}
              travelers={data.travelers}
              totalExpense={totalExpense}
              averageExpense={averageExpense}
              balanceHint={balanceHint}
              showExpenseForm={showExpenseForm}
              draftTitle={draftTitle}
              draftAmount={draftAmount}
              onShowExpenseForm={() => setShowExpenseForm((current) => !current)}
              onDraftTitle={setDraftTitle}
              onDraftAmount={setDraftAmount}
              onAddExpense={addExpense}
              onSettleExpense={settleExpense}
            />
          )}
        </ScrollView>

        <BottomNavigation active={tab === 'prep' ? 'tasks' : 'tasks'} onNavigate={onNavigate} />
      </View>
    </SafeAreaView>
  );
}

function PrepContent({ tasks, taskState, completedCount, onToggleTask, onOpenTaskResource }: {
  tasks: PrepTask[];
  taskState: Record<string, PrepTaskStatus>;
  completedCount: number;
  onToggleTask: (task: PrepTask) => void;
  onOpenTaskResource?: (taskId: string) => void;
}) {
  const remaining = tasks.length - completedCount;
  return (
    <>
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View>
            <Text style={styles.heroKicker}>出发前准备</Text>
            <Text style={styles.heroTitle}>{remaining === 0 ? '可以出发了' : `还有 ${remaining} 件事`}</Text>
            <Text style={styles.heroSubtitle}>{completedCount}/{tasks.length} 已完成 · 事情分给具体的人，讨论会少很多</Text>
          </View>
          <View style={styles.progressRing}><Text style={styles.progressNumber}>{Math.round((completedCount / tasks.length) * 100)}%</Text></View>
        </View>
        <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${(completedCount / tasks.length) * 100}%` }]} /></View>
      </View>

      <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>按负责人查看</Text><Text style={styles.sectionHint}>点一下即可标记完成</Text></View>
      <View style={styles.taskList}>
        {tasks.map((task) => {
          const status = taskState[task.id];
          const completed = status === '已完成';
          return (
            <Pressable key={task.id} onPress={() => onToggleTask(task)} style={({ pressed }) => [styles.taskRow, completed && styles.taskRowCompleted, pressed && styles.pressed]} accessibilityRole="checkbox" accessibilityState={{ checked: completed }} accessibilityLabel={`${task.title}，${status}`}>
              <View style={[styles.check, completed && styles.checkCompleted]}><Text style={styles.checkMark}>{completed ? '✓' : ''}</Text></View>
              <View style={styles.taskCopy}><View style={styles.taskTitleRow}><Text style={[styles.taskTitle, completed && styles.taskTitleCompleted]}>{task.title}</Text><Text style={[styles.statusPill, status === '待确认' ? styles.statusWarning : status === '已完成' ? styles.statusSuccess : styles.statusPending]}>{status}</Text></View><Text style={styles.taskDetail}>{task.detail}</Text><View style={styles.taskMeta}><View style={[styles.ownerDot, { backgroundColor: task.ownerColor }]}><Text style={styles.ownerDotText}>{task.ownerInitial}</Text></View><Text style={styles.taskMetaText}>{task.owner}</Text>{task.dueLabel ? <><Text style={styles.metaDivider}>·</Text><Text style={styles.taskMetaText}>{task.dueLabel}</Text></> : null}<Text style={styles.metaDivider}>·</Text><Text style={styles.taskMetaText}>{task.category}</Text></View>{task.resourceLabel ? <Pressable onPress={() => onOpenTaskResource?.(task.id)} style={styles.resourceLink} accessibilityRole="link"><Text style={styles.resourceLinkText}>↗ {task.resourceLabel}</Text><Text style={styles.resourceLinkHint}>共享给三个人的入口</Text></Pressable> : null}</View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.collabCard}><Text style={styles.collabIcon}>✦</Text><View style={styles.collabCopy}><Text style={styles.collabTitle}>协作提示</Text><Text style={styles.collabText}>每个待办只需要一个负责人，其他人可以直接看到进度，避免在聊天里反复问“谁来做”。</Text></View></View>
    </>
  );
}

function ExpenseContent({ expenses, travelers, totalExpense, averageExpense, balanceHint, showExpenseForm, draftTitle, draftAmount, onShowExpenseForm, onDraftTitle, onDraftAmount, onAddExpense, onSettleExpense }: {
  expenses: Expense[];
  travelers: PrepExpenseData['travelers'];
  totalExpense: number;
  averageExpense: number;
  balanceHint: string;
  showExpenseForm: boolean;
  draftTitle: string;
  draftAmount: string;
  onShowExpenseForm: () => void;
  onDraftTitle: (value: string) => void;
  onDraftAmount: (value: string) => void;
  onAddExpense: () => void;
  onSettleExpense: (expense: Expense) => void;
}) {
  const pending = expenses.filter((expense) => expense.status === '待确认');
  return (
    <>
      <View style={styles.balanceHero}>
        <View><Text style={styles.heroKicker}>目前共同支出</Text><Text style={styles.balanceAmount}>{formatMoney(totalExpense)}</Text><Text style={styles.balanceSubtitle}>平均每人 {formatMoney(averageExpense)}</Text></View>
        <View style={styles.balanceAvatars}>{travelers.map((traveler) => <View key={traveler.id} style={[styles.balanceAvatar, { backgroundColor: traveler.color }]}><Text style={styles.avatarText}>{traveler.initial}</Text></View>)}</View>
      </View>

      <View style={styles.settlementCard}><View style={styles.settlementIcon}><Text>¥</Text></View><View style={styles.settlementCopy}><Text style={styles.settlementTitle}>{pending.length ? `还有 ${pending.length} 笔需要确认` : '费用已经对齐'}</Text><Text style={styles.settlementText}>{balanceHint}</Text></View><Text style={styles.settlementArrow}>›</Text></View>

      <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>费用明细</Text><Pressable onPress={onShowExpenseForm} accessibilityRole="button"><Text style={styles.addLink}>{showExpenseForm ? '收起' : '+ 记一笔'}</Text></Pressable></View>
      {showExpenseForm ? <View style={styles.expenseForm}><TextInput value={draftTitle} onChangeText={onDraftTitle} placeholder="例如：京都站寄存行李" placeholderTextColor={palette.faint} style={styles.input} /><TextInput value={draftAmount} onChangeText={onDraftAmount} placeholder="金额（人民币）" placeholderTextColor={palette.faint} keyboardType="numeric" style={styles.input} /><Pressable onPress={onAddExpense} style={styles.formButton} accessibilityRole="button"><Text style={styles.formButtonText}>保存这笔费用</Text></Pressable></View> : null}
      <View style={styles.expenseList}>
        {expenses.map((expense) => <View key={expense.id} style={styles.expenseRow}><View style={[styles.expenseIcon, { backgroundColor: expense.payerColor }]}><Text style={styles.expenseIconText}>{expense.payerInitial}</Text></View><View style={styles.expenseCopy}><View style={styles.expenseTitleRow}><Text style={styles.expenseTitle}>{expense.title}</Text><Text style={styles.expenseAmount}>{formatMoney(expense.amount)}</Text></View><Text style={styles.expenseMeta}>{expense.category} · {expense.dateLabel} · {expense.payer} 垫付</Text><View style={styles.expenseBottom}><Text style={styles.expenseSplit}>{expense.splitLabel}</Text>{expense.status === '待确认' ? <Pressable onPress={() => onSettleExpense(expense)} style={styles.confirmButton} accessibilityRole="button"><Text style={styles.confirmButtonText}>确认</Text></Pressable> : <Text style={styles.settledText}>已平分</Text>}</View></View></View>)}
      </View>
      <View style={styles.collabCard}><Text style={styles.collabIcon}>⌁</Text><View style={styles.collabCopy}><Text style={styles.collabTitle}>记账的目标</Text><Text style={styles.collabText}>先记录谁垫了多少钱，再确认是否平分。旅行中不需要当场算清每个人的最终转账。</Text></View></View>
    </>
  );
}

function BottomNavigation({ active, onNavigate }: { active: 'overview' | 'day-plan' | 'tasks' | 'map'; onNavigate?: (destination: 'overview' | 'day-plan' | 'tasks' | 'map') => void }) {
  const items: Array<{ id: 'overview' | 'day-plan' | 'tasks' | 'map'; label: string; glyph: string }> = [
    { id: 'overview', label: '总览', glyph: '◉' },
    { id: 'day-plan', label: '计划', glyph: '☷' },
    { id: 'tasks', label: '准备', glyph: '□' },
    { id: 'map', label: '地图', glyph: '⌖' },
  ];
  return <View style={styles.bottomNav}>{items.map((item) => <Pressable key={item.id} onPress={() => onNavigate?.(item.id)} style={styles.navItem} accessibilityRole="button" accessibilityLabel={`切换到${item.label}`}><Text style={[styles.navGlyph, active === item.id && styles.navActive]}>{item.glyph}</Text><Text style={[styles.navLabel, active === item.id && styles.navActive]}>{item.label}</Text></Pressable>)}</View>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.canvas },
  page: { flex: 1, backgroundColor: palette.canvas },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  backButton: { width: 34, height: 34, borderRadius: 17, backgroundColor: palette.surface, alignItems: 'center', justifyContent: 'center' },
  backButtonText: { color: palette.ink, fontSize: 30, lineHeight: 30, marginTop: -3 },
  headerCopy: { flex: 1 },
  eyebrow: { color: palette.accent, fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  title: { color: palette.ink, fontSize: 26, fontWeight: '800', marginTop: 3 },
  avatarStack: { flexDirection: 'row', paddingLeft: 8 },
  avatar: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: palette.canvas, marginLeft: -6 },
  avatarText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  tabBar: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: palette.line, paddingHorizontal: 20, backgroundColor: palette.canvas },
  tab: { paddingVertical: 14, marginRight: 24, flexDirection: 'row', gap: 7, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: palette.accent },
  tabText: { color: palette.muted, fontSize: 15, fontWeight: '700' },
  tabTextActive: { color: palette.accent },
  tabMeta: { color: palette.faint, fontSize: 12, fontWeight: '800' },
  scrollContent: { padding: 20, paddingBottom: 110, gap: 16 },
  heroCard: { backgroundColor: palette.ink, borderRadius: 20, padding: 20 },
  heroTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroKicker: { color: '#C7D0D8', fontSize: 12, fontWeight: '700' },
  heroTitle: { color: '#FFFFFF', fontSize: 28, fontWeight: '800', marginTop: 6 },
  heroSubtitle: { color: '#C7D0D8', fontSize: 13, lineHeight: 19, marginTop: 5, maxWidth: 260 },
  progressRing: { width: 62, height: 62, borderRadius: 31, borderWidth: 5, borderColor: palette.accent, alignItems: 'center', justifyContent: 'center' },
  progressNumber: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  progressTrack: { height: 7, borderRadius: 4, backgroundColor: '#3C4651', marginTop: 18, overflow: 'hidden' },
  progressFill: { height: 7, borderRadius: 4, backgroundColor: '#E16A58' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  sectionTitle: { color: palette.ink, fontSize: 17, fontWeight: '800' },
  sectionHint: { color: palette.faint, fontSize: 12 },
  addLink: { color: palette.accent, fontSize: 14, fontWeight: '800' },
  taskList: { backgroundColor: palette.surface, borderRadius: 18, overflow: 'hidden' },
  taskRow: { flexDirection: 'row', alignItems: 'flex-start', padding: 15, borderBottomWidth: 1, borderBottomColor: palette.line, gap: 12 },
  taskRowCompleted: { backgroundColor: '#FBFCFA' },
  pressed: { opacity: 0.72 },
  check: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: '#BAC2BD', alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  checkCompleted: { borderColor: palette.success, backgroundColor: palette.success },
  checkMark: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  taskCopy: { flex: 1 },
  taskTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  taskTitle: { color: palette.ink, fontSize: 15, fontWeight: '800', flex: 1 },
  taskTitleCompleted: { color: palette.muted, textDecorationLine: 'line-through' },
  statusPill: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, fontSize: 11, fontWeight: '800', overflow: 'hidden' },
  statusWarning: { color: palette.warning, backgroundColor: palette.warningSoft },
  statusSuccess: { color: palette.success, backgroundColor: palette.successSoft },
  statusPending: { color: palette.accent, backgroundColor: palette.accentSoft },
  taskDetail: { color: palette.muted, fontSize: 12, marginTop: 5, lineHeight: 17 },
  taskMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 9, gap: 5 },
  ownerDot: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  ownerDotText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  taskMetaText: { color: palette.faint, fontSize: 11 },
  metaDivider: { color: palette.faint, fontSize: 11 },
  resourceLink: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10, paddingVertical: 2 },
  resourceLinkText: { color: palette.accent, fontSize: 12, fontWeight: '800' },
  resourceLinkHint: { color: palette.faint, fontSize: 11 },
  chevron: { color: palette.faint, fontSize: 25, lineHeight: 25, marginTop: 2 },
  collabCard: { flexDirection: 'row', gap: 12, backgroundColor: '#FFFDF7', borderColor: '#F0E5C8', borderWidth: 1, borderRadius: 16, padding: 15 },
  collabIcon: { color: palette.warning, fontSize: 22, fontWeight: '800' },
  collabCopy: { flex: 1 },
  collabTitle: { color: palette.ink, fontSize: 14, fontWeight: '800' },
  collabText: { color: palette.muted, fontSize: 12, lineHeight: 18, marginTop: 4 },
  balanceHero: { backgroundColor: palette.ink, borderRadius: 20, padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  balanceAmount: { color: '#FFFFFF', fontSize: 34, fontWeight: '800', marginTop: 4 },
  balanceSubtitle: { color: '#C7D0D8', fontSize: 13, marginTop: 3 },
  balanceAvatars: { flexDirection: 'row', alignSelf: 'flex-start' },
  balanceAvatar: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: palette.ink, marginLeft: -6 },
  settlementCard: { backgroundColor: palette.accentSoft, borderRadius: 16, padding: 15, flexDirection: 'row', alignItems: 'center', gap: 11 },
  settlementIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: palette.accent, alignItems: 'center', justifyContent: 'center' },
  settlementIconText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  settlementCopy: { flex: 1 },
  settlementTitle: { color: palette.ink, fontSize: 14, fontWeight: '800' },
  settlementText: { color: palette.muted, fontSize: 12, lineHeight: 17, marginTop: 3 },
  settlementArrow: { color: palette.accent, fontSize: 26 },
  expenseList: { backgroundColor: palette.surface, borderRadius: 18, overflow: 'hidden' },
  expenseRow: { flexDirection: 'row', gap: 12, padding: 15, borderBottomWidth: 1, borderBottomColor: palette.line },
  expenseIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  expenseIconText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  expenseCopy: { flex: 1 },
  expenseTitleRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  expenseTitle: { color: palette.ink, fontSize: 15, fontWeight: '800', flex: 1 },
  expenseAmount: { color: palette.ink, fontSize: 15, fontWeight: '800' },
  expenseMeta: { color: palette.muted, fontSize: 12, marginTop: 4 },
  expenseBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  expenseSplit: { color: palette.accent, fontSize: 12, fontWeight: '800' },
  confirmButton: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, backgroundColor: palette.accent },
  confirmButtonText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  settledText: { color: palette.success, fontSize: 12, fontWeight: '800' },
  expenseForm: { backgroundColor: palette.surface, borderRadius: 16, padding: 14, gap: 10 },
  input: { height: 44, borderRadius: 10, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 12, color: palette.ink, fontSize: 14, backgroundColor: '#FCFCFA' },
  formButton: { height: 44, borderRadius: 10, backgroundColor: palette.accent, alignItems: 'center', justifyContent: 'center' },
  formButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  bottomNav: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 76, backgroundColor: palette.surface, borderTopWidth: 1, borderTopColor: palette.line, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  navItem: { alignItems: 'center', justifyContent: 'center', gap: 3, minWidth: 64 },
  navGlyph: { color: palette.faint, fontSize: 18 },
  navLabel: { color: palette.faint, fontSize: 11 },
  navActive: { color: palette.accent, fontWeight: '800' },
});

export default PrepExpenseScreen;
