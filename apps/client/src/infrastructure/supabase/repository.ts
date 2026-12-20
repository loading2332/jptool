import type { RealtimeChannel } from '@supabase/supabase-js';

import { getSupabaseClient } from './client';
import type { Database } from './types';

type TripRow = Database['public']['Tables']['trips']['Row'];
type TaskRow = Database['public']['Tables']['tasks']['Row'];
type PlanItemRow = Database['public']['Tables']['plan_items']['Row'];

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
      .subscribe();

    return () => {
      void this.client?.removeChannel(channel);
    };
  }
}

export const supabaseTripRepository = new SupabaseTripRepository();
