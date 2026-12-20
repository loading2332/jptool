import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

import { mockTrip, type MockTrip } from '@/data/mock-trip';

type TripSessionContextValue = {
  trip: MockTrip;
  toggleTask: (taskId: string) => void;
  updateDayAlert: (dayId: string, alert?: string) => void;
  togglePlaceStatus: (dayId: string, placeId: string) => void;
};

const TripSessionContext = createContext<TripSessionContextValue | null>(null);

export function TripSessionProvider({ children }: { children: React.ReactNode }) {
  const [trip, setTrip] = useState<MockTrip>(mockTrip);

  const toggleTask = useCallback((taskId: string) => {
    setTrip((current) => ({
      ...current,
      tasks: current.tasks.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task,
      ),
    }));
  }, []);

  const updateDayAlert = useCallback((dayId: string, alert?: string) => {
    setTrip((current) => ({
      ...current,
      dayPlans: current.dayPlans.map((day) => (day.id === dayId ? { ...day, alert } : day)),
    }));
  }, []);

  const togglePlaceStatus = useCallback((dayId: string, placeId: string) => {
    setTrip((current) => ({
      ...current,
      dayPlans: current.dayPlans.map((day) => day.id !== dayId ? day : {
        ...day,
        places: day.places.map((place) => place.id !== placeId ? place : {
          ...place,
          status: place.status === 'confirmed' ? 'conditional' : 'confirmed',
        }),
      }),
    }));
  }, []);

  const value = useMemo(() => ({ trip, toggleTask, updateDayAlert, togglePlaceStatus }), [trip, toggleTask, updateDayAlert, togglePlaceStatus]);

  return <TripSessionContext.Provider value={value}>{children}</TripSessionContext.Provider>;
}

export function useTripSession() {
  const context = useContext(TripSessionContext);
  if (!context) throw new Error('useTripSession 必须在 TripSessionProvider 内使用');
  return context;
}
