import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

import { mockTrip, type MockTrip, type PlanStatus, type TripExpense } from '@/data/mock-trip';
import { OfflineStore } from '@/offline/offline-sync';
import { useOfflineSync } from '@/offline/offline-provider';
import { isSupabaseConfigured } from '@/infrastructure/supabase/client';
import { supabaseTripRepository } from '@/infrastructure/supabase/repository';

type TripSessionContextValue = {
  trip: MockTrip;
  toggleTask: (taskId: string) => void;
  updateDayAlert: (dayId: string, alert?: string) => void;
  togglePlaceStatus: (dayId: string, placeId: string) => void;
  addExpense: (expense: Omit<TripExpense, 'id'>) => void;
  settleExpense: (expenseId: string) => void;
};

const TripSessionContext = createContext<TripSessionContextValue | null>(null);

export function TripSessionProvider({ children }: { children: React.ReactNode }) {
  const [trip, setTrip] = useState<MockTrip>(mockTrip);
  const offline = useOfflineSync();
  const offlineStore = useMemo(() => new OfflineStore(), []);
  const storageTripId = process.env.EXPO_PUBLIC_TRIP_ID || mockTrip.id;
  const persistTrip = useCallback((nextTrip: MockTrip) => {
    void offlineStore.saveSnapshot(`trip:${nextTrip.id}`, nextTrip);
  }, [offlineStore]);

  React.useEffect(() => {
    void offlineStore.readSnapshot<MockTrip>(`trip:${storageTripId}`).then((snapshot) => {
      if (snapshot) setTrip(snapshot);
    });
  }, [offlineStore, storageTripId]);

  React.useEffect(() => {
    const remoteTripId = process.env.EXPO_PUBLIC_TRIP_ID;
    if (!remoteTripId || !isSupabaseConfigured()) return undefined;
    let active = true;
    const hydrate = async () => {
      try {
        const remoteTrip = await supabaseTripRepository.loadWorkspaceSnapshot(remoteTripId);
        if (!active || !remoteTrip) return;
        setTrip(remoteTrip);
        persistTrip(remoteTrip);
      } catch (error) {
        console.warn('[jptool] Supabase 旅行快照加载失败', error);
      }
    };
    void hydrate();
    const unsubscribe = supabaseTripRepository.subscribeToTrip(remoteTripId, () => {
      void hydrate();
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [persistTrip]);

  const toggleTask = useCallback((taskId: string) => {
    const task = trip.tasks.find((item) => item.id === taskId);
    if (!task) return;
    const nextCompleted = !task.completed;
    const nextTrip: MockTrip = {
      ...trip,
      tasks: trip.tasks.map((item) => item.id === taskId ? { ...item, completed: nextCompleted } : item),
    };
    setTrip(nextTrip);
    persistTrip(nextTrip);
    void offline.enqueue({
      kind: 'update_task',
      entity: 'task',
      entityId: taskId,
      payload: { status: nextCompleted ? 'done' : 'todo' },
    });
  }, [offline, persistTrip, trip]);

  const updateDayAlert = useCallback((dayId: string, alert?: string) => {
    const nextTrip: MockTrip = {
      ...trip,
      dayPlans: trip.dayPlans.map((day) => (day.id === dayId ? { ...day, alert } : day)),
    };
    setTrip(nextTrip);
    persistTrip(nextTrip);
    void offline.enqueue({ kind: 'update_day_alert', entity: 'day_plan', entityId: dayId, payload: { alert: alert ?? null } });
  }, [offline, persistTrip, trip]);

  const togglePlaceStatus = useCallback((dayId: string, placeId: string) => {
    const place = trip.dayPlans.find((day) => day.id === dayId)?.places.find((item) => item.id === placeId);
    const nextStatus: PlanStatus = place?.status === 'confirmed' ? 'conditional' : 'confirmed';
    const nextTrip: MockTrip = {
      ...trip,
      dayPlans: trip.dayPlans.map((day) => day.id !== dayId ? day : {
        ...day,
        places: day.places.map((place) => place.id !== placeId ? place : {
          ...place,
          status: nextStatus,
        }),
      }),
    };
    setTrip(nextTrip);
    persistTrip(nextTrip);
    void offline.enqueue({
      kind: 'update_plan_item',
      entity: 'plan_item',
      entityId: placeId,
      payload: { status: nextStatus },
    });
  }, [offline, persistTrip, trip]);

  const addExpense = useCallback((expense: Omit<TripExpense, 'id'>) => {
    const created: TripExpense = { ...expense, id: createUuid() };
    const nextTrip: MockTrip = { ...trip, expenses: [created, ...(trip.expenses ?? [])] };
    setTrip(nextTrip);
    persistTrip(nextTrip);
    void offline.enqueue({
      kind: 'create_expense',
      entity: 'expense',
      entityId: created.id,
      payload: {
        tripId: nextTrip.id,
        title: created.title,
        amountCents: Math.round(created.amount * 100),
        currency: created.currency,
        payerId: created.payerId,
        participantIds: created.participantIds,
        status: created.status,
        spentAt: created.spentAt,
      },
    });
  }, [offline, persistTrip, trip]);

  const settleExpense = useCallback((expenseId: string) => {
    const nextTrip: MockTrip = {
      ...trip,
      expenses: (trip.expenses ?? []).map((expense) => expense.id === expenseId ? { ...expense, status: 'confirmed' } : expense),
    };
    setTrip(nextTrip);
    persistTrip(nextTrip);
    void offline.enqueue({
      kind: 'settle_expense',
      entity: 'expense',
      entityId: expenseId,
      payload: { status: 'confirmed' },
    });
  }, [offline, persistTrip, trip]);

  const value = useMemo(() => ({ trip, toggleTask, updateDayAlert, togglePlaceStatus, addExpense, settleExpense }), [trip, toggleTask, updateDayAlert, togglePlaceStatus, addExpense, settleExpense]);

  return <TripSessionContext.Provider value={value}>{children}</TripSessionContext.Provider>;
}

function createUuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
    const random = Math.random() * 16 | 0;
    const value = character === 'x' ? random : (random & 0x3 | 0x8);
    return value.toString(16);
  });
}

export function useTripSession() {
  const context = useContext(TripSessionContext);
  if (!context) throw new Error('useTripSession 必须在 TripSessionProvider 内使用');
  return context;
}

