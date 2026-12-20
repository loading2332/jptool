import AsyncStorage from '@react-native-async-storage/async-storage';

export type OfflineOperation = {
  id: string;
  kind: string;
  entity: string;
  entityId: string;
  payload: Record<string, unknown>;
  createdAt: string;
  baseVersion?: string;
  attempts: number;
  lastError?: string;
};

export type SyncResult =
  | { status: 'applied'; serverVersion?: string }
  | { status: 'conflict'; reason: string; serverVersion?: string }
  | { status: 'retry'; reason: string };

export type OfflineSyncAdapter = {
  apply: (operation: OfflineOperation) => Promise<SyncResult>;
};

export type OfflineSyncState = {
  online: boolean;
  pendingCount: number;
  flushing: boolean;
  lastSyncedAt?: string;
  lastError?: string;
};

const QUEUE_KEY = '@jptool/offline-queue/v1';
const SNAPSHOT_PREFIX = '@jptool/snapshot/v1/';

function createOperationId() {
  return `op_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export class OfflineStore {
  async saveSnapshot<T>(key: string, value: T) {
    await AsyncStorage.setItem(`${SNAPSHOT_PREFIX}${key}`, JSON.stringify(value));
  }

  async readSnapshot<T>(key: string): Promise<T | undefined> {
    const raw = await AsyncStorage.getItem(`${SNAPSHOT_PREFIX}${key}`);
    if (!raw) return undefined;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return undefined;
    }
  }

  async enqueue(input: Omit<OfflineOperation, 'id' | 'createdAt' | 'attempts'>) {
    const operation: OfflineOperation = {
      ...input,
      id: createOperationId(),
      createdAt: new Date().toISOString(),
      attempts: 0,
    };
    const queue = await this.listOperations();
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify([...queue, operation]));
    return operation;
  }

  async listOperations(): Promise<OfflineOperation[]> {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw) as OfflineOperation[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  async replaceOperations(operations: OfflineOperation[]) {
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(operations));
  }

  async clear() {
    const keys = await AsyncStorage.getAllKeys();
    const ownedKeys = keys.filter((key) => key === QUEUE_KEY || key.startsWith(SNAPSHOT_PREFIX));
    if (ownedKeys.length > 0) await AsyncStorage.multiRemove(ownedKeys);
  }
}

export class OfflineSyncManager {
  private flushing = false;

  constructor(
    private readonly store: OfflineStore,
    private readonly adapter: OfflineSyncAdapter,
    private readonly onStateChange?: (state: OfflineSyncState) => void,
  ) {}

  async flush(isOnline = true): Promise<OfflineSyncState> {
    const queue = await this.store.listOperations();
    if (!isOnline || this.flushing || queue.length === 0) {
      const state = { online: isOnline, pendingCount: queue.length, flushing: this.flushing };
      this.onStateChange?.(state);
      return state;
    }

    this.flushing = true;
    this.onStateChange?.({ online: true, pendingCount: queue.length, flushing: true });
    const remaining: OfflineOperation[] = [];
    let lastError: string | undefined;
    let lastSyncedAt: string | undefined;

    for (const operation of queue) {
      try {
        const result = await this.adapter.apply(operation);
        if (result.status === 'applied') {
          lastSyncedAt = new Date().toISOString();
          continue;
        }
        if (result.status === 'conflict') {
          // 冲突操作保留在队列中，等待上层展示并让用户选择覆盖或采用服务端版本。
          remaining.push({ ...operation, attempts: operation.attempts + 1, lastError: result.reason });
          lastError = `冲突：${result.reason}`;
          continue;
        }
        remaining.push({ ...operation, attempts: operation.attempts + 1, lastError: result.reason });
        lastError = result.reason;
      } catch (error) {
        const reason = error instanceof Error ? error.message : '同步失败';
        remaining.push({ ...operation, attempts: operation.attempts + 1, lastError: reason });
        lastError = reason;
      }
    }

    await this.store.replaceOperations(remaining);
    this.flushing = false;
    const state: OfflineSyncState = {
      online: true,
      pendingCount: remaining.length,
      flushing: false,
      lastSyncedAt,
      lastError,
    };
    this.onStateChange?.(state);
    return state;
  }
}
