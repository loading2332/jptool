# 离线同步

`OfflineStore` 负责保存旅行快照和待同步操作。`OfflineSyncManager` 按创建顺序重放操作，成功后移除，网络错误和冲突会保留在队列中。

页面或 Supabase repository 只需要实现 `OfflineSyncAdapter.apply`。冲突不会静默覆盖，调用方可以读取 `lastError` 并让用户选择服务端版本或重新提交。

`OfflineProvider` 监听 NetInfo。网络从离线恢复时会自动尝试重放队列。
