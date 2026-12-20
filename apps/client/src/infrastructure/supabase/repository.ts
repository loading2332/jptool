import type { RealtimeChannel } from '@supabase/supabase-js';

import { getSupabaseClient } from './client';
import type { Database } from './types';
import type { MockTrip, PlanStatus, TravelMode, TripExpense, TripPlace, TripTask } from '@/data/mock-trip';

type TripRow = Database['public']['Tables']['trips']['Row'];
type TaskRow = Database['public']['Tables']['tasks']['Row'];
type PlanItemRow = Database['public']['Tables']['plan_items']['Row'];
type DayPlanRow = Database['public']['Tables']['day_plans']['Row'];
type PlaceRow = Database['public']['Tables']['places']['Row'];
type TravelSegmentRow = Database['public']['Tables']['travel_segments']['Row'];
type MemberRow = Database['public']['Tables']['trip_members']['Row'];
type ExpenseRow = Database['public']['Tables']['expenses']['Row'];

export class SupabaseTripRepository {
  private readonly client = getSupabaseClient();

  isAvailable() {
    return this.client !== null;
  }

  async getTrip(tripId: string): Promise<TripRow | null> {
    if (!this.client) return null;
    const { data, error } = await this.client.from('trips').select('*').eq('id', tripId).maybeSingle();
    if (error) throw error;
    return data;
  }

  async listTasks(tripId: string): Promise<TaskRow[]> {
    if (!this.client) return [];
    const { data, error } = await this.client.from('tasks').select('*').eq('trip_id', tripId).order('due_at', { ascending: true, nullsFirst: false });
    if (error) throw error;
    return data ?? [];
  }

  /**
   * 将关系型表中的一趟旅行还原成客户端当前使用的旅行快照。
   * 这样 UI 不需要知道 Supabase 的表拆成了几张，也能继续支持本地快照和离线模式。
   */
  async loadWorkspaceSnapshot(tripId: string): Promise<MockTrip | null> {
    if (!this.client) return null;
    const dayPlanIds = await this.listDayPlanIds(tripId);

    const [tripResult, membersResult, daysResult, placesResult, itemsResult, segmentsResult, tasksResult, expensesResult] = await Promise.all([
      this.client.from('trips').select('*').eq('id', tripId).maybeSingle(),
      this.client.from('trip_members').select('*').eq('trip_id', tripId).order('created_at', { ascending: true }),
      this.client.from('day_plans').select('*').eq('trip_id', tripId).order('day_number', { ascending: true }),
      this.client.from('places').select('*').eq('trip_id', tripId),
      this.client.from('plan_items').select('*').in('day_plan_id', dayPlanIds),
      this.client.from('travel_segments').select('*').in('day_plan_id', dayPlanIds),
      this.client.from('tasks').select('*').eq('trip_id', tripId).order('due_at', { ascending: true, nullsFirst: false }),
      this.client.from('expenses').select('*').eq('trip_id', tripId).order('spent_at', { ascending: false }),
    ]);

    const firstError = [tripResult, membersResult, daysResult, placesResult, itemsResult, segmentsResult, tasksResult, expensesResult]
      .map((result) => result.error)
      .find(Boolean);
    if (firstError) throw firstError;
    const trip = tripResult.data as TripRow | null;
    if (!trip) return null;
    const members = (membersResult.data ?? []) as MemberRow[];
    const days = (daysResult.data ?? []) as DayPlanRow[];
    const places = (placesResult.data ?? []) as PlaceRow[];
    const items = (itemsResult.data ?? []) as Database['public']['Tables']['plan_items']['Row'][];
    const segments = (segmentsResult.data ?? []) as TravelSegmentRow[];
    const tasks = (tasksResult.data ?? []) as TaskRow[];
    const expenses = (expensesResult.data ?? []) as ExpenseRow[];
    const placeById = new Map(places.map((place) => [place.id, place]));
    const memberById = new Map(members.map((member) => [member.id, member]));

    const dayPlans = days.map((day) => {
      const dayItems = items
        .filter((item) => item.day_plan_id === day.id)
        .sort((left, right) => left.position - right.position);
      const dayItemIds = new Set(dayItems.map((item) => item.id));
      const daySegments = segments.filter((segment) => segment.day_plan_id === day.id);
      return {
        id: day.id,
        date: day.date,
        dayNumber: day.day_number,
        city: day.city,
        title: day.title,
        focus: day.focus ?? '',
        weather: day.weather ?? '待补充',
        alert: day.alert ?? undefined,
        places: dayItems.map((item) => toTripPlace(item, placeById.get(item.place_id ?? ''))),
        travelSegments: daySegments
          .filter((segment) => !segment.from_item_id || dayItemIds.has(segment.from_item_id))
          .map((segment) => ({
            id: segment.id,
            fromPlaceId: segment.from_item_id ?? '',
            toPlaceId: segment.to_item_id ?? '',
            mode: toTravelMode(segment.mode),
            durationMinutes: segment.duration_minutes,
            summary: segment.summary,
            status: toPlanStatus(segment.status),
          })),
      };
    });

    return {
      id: trip.id,
      name: trip.name,
      subtitle: trip.subtitle ?? `${dayPlans.map((day) => day.city).join(' → ')}`,
      startDate: trip.start_date,
      endDate: trip.end_date,
      travelers: members.map((member) => ({
        id: member.user_id,
        name: member.display_name,
        initials: member.initials,
        color: member.avatar_color,
      })),
      route: [...new Set(dayPlans.map((day) => day.city))],
      dayPlans,
      tasks: tasks.map((task) => toTripTask(task, memberById)),
      expenses: expenses.map((expense) => toTripExpense(expense, memberById)),
    };
  }

  private async listDayPlanIds(tripId: string): Promise<string[]> {
    if (!this.client) return [];
    const { data, error } = await this.client.from('day_plans').select('id').eq('trip_id', tripId);
    if (error) throw error;
    return ((data ?? []) as Pick<DayPlanRow, 'id'>[]).map((row) => row.id);
  }

  async updateTaskStatus(taskId: string, status: TaskRow['status']) {
    if (!this.client) return null;
    const { data, error } = await this.client.from('tasks').update({ status } as never).eq('id', taskId).select('*').single();
    if (error) throw error;
    return data;
  }

  async updatePlanItemStatus(planItemId: string, status: PlanItemRow['status']) {
    if (!this.client) return null;
    const { data, error } = await this.client.from('plan_items').update({ status } as never).eq('id', planItemId).select('*').single();
    if (error) throw error;
    return data;
  }

  subscribeToTrip(tripId: string, onChange: (payload: unknown) => void): () => void {
    if (!this.client) return () => undefined;
    const channel: RealtimeChannel = this.client
      .channel(`trip:${tripId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks', filter: `trip_id=eq.${tripId}` }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'day_plans', filter: `trip_id=eq.${tripId}` }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses', filter: `trip_id=eq.${tripId}` }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'trip_members', filter: `trip_id=eq.${tripId}` }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'plan_items' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'places', filter: `trip_id=eq.${tripId}` }, onChange)
      .subscribe();

    return () => {
      void this.client?.removeChannel(channel);
    };
  }
}

export const supabaseTripRepository = new SupabaseTripRepository();

function toTripPlace(
  item: Database['public']['Tables']['plan_items']['Row'],
  place: PlaceRow | undefined,
): TripPlace {
  return {
    id: item.id,
    name: item.title,
    city: place?.city ?? '',
    area: place?.area ?? '',
    category: toPlaceCategory(place?.category),
    status: toPlanStatus(item.status),
    startTime: item.start_time?.slice(0, 5) ?? undefined,
    endTime: item.end_time?.slice(0, 5) ?? undefined,
    durationMinutes: item.duration_minutes ?? undefined,
    note: item.note ?? place?.source_text ?? undefined,
    coordinates: place?.latitude != null && place.longitude != null
      ? { latitude: place.latitude, longitude: place.longitude }
      : undefined,
  };
}

function toTripTask(task: TaskRow, memberById?: Map<string, MemberRow>): TripTask {
  return {
    id: task.id,
    title: task.title,
    category: ['booking', 'document', 'packing', 'discussion'].includes(task.category)
      ? task.category as TripTask['category']
      : 'discussion',
    dueDate: task.due_at?.slice(0, 10) ?? undefined,
    completed: task.status === 'done',
    ownerId: task.assignee_id ? memberById?.get(task.assignee_id)?.user_id : undefined,
  };
}

function toTripExpense(expense: ExpenseRow, memberById: Map<string, MemberRow>): TripExpense {
  return {
    id: expense.id,
    title: expense.title,
    amount: expense.amount_cents / 100,
    currency: expense.currency,
    payerId: memberById.get(expense.payer_id)?.user_id ?? expense.payer_id,
    participantIds: expense.participant_ids.map((id) => memberById.get(id)?.user_id ?? id),
    status: expense.status,
    spentAt: expense.spent_at,
  };
}

function toPlanStatus(value: string): PlanStatus {
  return value === 'confirmed' || value === 'conditional' || value === 'candidate' || value === 'backup'
    ? value
    : 'backup';
}

function toTravelMode(value: string): TravelMode {
  return value === 'walk' || value === 'train' || value === 'bus' || value === 'taxi' || value === 'flight'
    ? value
    : 'train';
}

function toPlaceCategory(value: string | undefined): TripPlace['category'] {
  if (value === 'food' || value === 'hotel' || value === 'transport' || value === 'shopping') return value;
  return 'attraction';
}
