import type { OfflineSyncAdapter } from '@/offline/offline-sync';

import { getSupabaseClient } from './client';

/**
 * 把本地操作队列翻译成 Supabase 更新。
 * 没有配置远程项目时，操作会在本地视为已应用，应用仍能作为纯本地旅行工具运行。
 */
export const supabaseOfflineAdapter: OfflineSyncAdapter = {
  async apply(operation) {
    const client = getSupabaseClient();
    if (!client) return { status: 'applied' };

    if (operation.kind === 'update_task') {
      const status = String(operation.payload.status ?? 'todo');
      const { error } = await client.from('tasks').update({ status } as never).eq('id', operation.entityId);
      if (error) return { status: 'retry', reason: error.message };
      return { status: 'applied' };
    }

    if (operation.kind === 'update_plan_item') {
      const status = String(operation.payload.status ?? 'candidate');
      const { error } = await client.from('plan_items').update({ status } as never).eq('id', operation.entityId);
      if (error) return { status: 'retry', reason: error.message };
      return { status: 'applied' };
    }

    if (operation.kind === 'update_day_alert') {
      const alert = operation.payload.alert == null ? null : String(operation.payload.alert);
      const { error } = await client.from('day_plans').update({ alert } as never).eq('id', operation.entityId);
      if (error) return { status: 'retry', reason: error.message };
      return { status: 'applied' };
    }
    if (operation.kind === 'create_expense') {
      const payload = operation.payload;
      const { error } = await client.from('expenses').upsert({
        id: operation.entityId,
        trip_id: String(payload.tripId),
        title: String(payload.title),
        amount_cents: Number(payload.amountCents),
        currency: String(payload.currency ?? 'JPY'),
        payer_id: String(payload.payerId),
        participant_ids: Array.isArray(payload.participantIds) ? payload.participantIds.map(String) : [],
        status: String(payload.status ?? 'pending'),
        spent_at: String(payload.spentAt),
      } as never);
      if (error) return { status: 'retry', reason: error.message };
      return { status: 'applied' };
    }
    if (operation.kind === 'settle_expense') {
      const { error } = await client.from('expenses').update({ status: String(operation.payload.status ?? 'confirmed') } as never).eq('id', operation.entityId);
      if (error) return { status: 'retry', reason: error.message };
      return { status: 'applied' };
    }

    return { status: 'retry', reason: `未知同步操作 ${operation.kind}` };
  },
};
