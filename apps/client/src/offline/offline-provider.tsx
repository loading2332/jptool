import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { OfflineStore, OfflineSyncManager, type OfflineOperation, type OfflineSyncAdapter, type OfflineSyncState } from './offline-sync';

type OfflineContextValue = OfflineSyncState & {
  enqueue: (operation: Omit<OfflineOperation, 'id' | 'createdAt' | 'attempts'>) => Promise<void>;
  flush: () => Promise<void>;
};

const OfflineContext = createContext<OfflineContextValue | null>(null);

export function OfflineProvider({ children, adapter }: { children: React.ReactNode; adapter: OfflineSyncAdapter }) {
  const [state, setState] = useState<OfflineSyncState>({ online: true, pendingCount: 0, flushing: false });
  const store = useMemo(() => new OfflineStore(), []);
  const manager = useMemo(() => new OfflineSyncManager(store, adapter, setState), [adapter, store]);

  const flush = useCallback(async () => {
    await manager.flush(state.online);
  }, [manager, state.online]);

  const enqueue = useCallback(async (operation: Omit<OfflineOperation, 'id' | 'createdAt' | 'attempts'>) => {
    await store.enqueue(operation);
    const queue = await store.listOperations();
    setState((current) => ({ ...current, pendingCount: queue.length }));
    if (state.online) await manager.flush(true);
  }, [manager, state.online, store]);

  useEffect(() => {
    let mounted = true;
    const handleNetwork = (network: NetInfoState) => {
      const online = Boolean(network.isConnected && network.isInternetReachable !== false);
      setState((current) => ({ ...current, online }));
      if (online && mounted) void manager.flush(true);
    };
    const unsubscribe = NetInfo.addEventListener(handleNetwork);
    void manager.flush(true);
    return () => { mounted = false; unsubscribe(); };
  }, [manager]);

  const value = useMemo(() => ({ ...state, enqueue, flush }), [enqueue, flush, state]);
  return <OfflineContext.Provider value={value}>{children}</OfflineContext.Provider>;
}

export function useOfflineSync() {
  const context = useContext(OfflineContext);
  if (!context) throw new Error('useOfflineSync 必须在 OfflineProvider 内使用');
  return context;
}
