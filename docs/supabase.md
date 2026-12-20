# Supabase 多人同步配置

## 1. 创建项目

在 Supabase 控制台创建项目，打开 SQL Editor，执行 `supabase/migrations/20261220090000_initial.sql`。

这份迁移会创建旅行、成员、日计划、地点、行程安排、交通段、任务、费用和活动建议表，并启用 RLS。所有业务表都要求当前用户是旅行成员才能读取或修改。

## 2. 配置客户端

复制 `apps/client/.env.example` 为 `apps/client/.env.local`，填写以下变量。

```text
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
EXPO_PUBLIC_TRIP_ID=your-trip-uuid
```

客户端入口位于 `apps/client/src/infrastructure/supabase/client.ts`。没有配置变量时，客户端继续使用本地 mock 数据，方便开发和演示。配置完成后，根布局会先显示邮箱登录和注册页，登录成功后 `TripSessionProvider` 会先读取本地快照，再从 Supabase 加载同一趟旅行，实时事件到达后重新拉取完整快照。

## 3. 代码入口

- `client.ts` 创建持久化 Supabase 客户端
- `repository.ts` 提供旅行、任务、行程状态读取与更新，并将关系表还原成客户端旅行快照
- `repository.ts` 的 `subscribeToTrip` 订阅任务、计划、地点、成员和费用的 Realtime
- `offline-adapter.ts` 把任务、计划状态和日计划提醒写回 Supabase
- `types.ts` 保存数据库表类型，后续可以由 Supabase CLI 生成并替换

## 4. 三个人如何加入同一趟旅行

生产版本应该使用 Supabase Auth 登录。创建旅行后，向 `trip_members` 写入三个人的 `user_id`，客户端根据 `EXPO_PUBLIC_TRIP_ID` 加载同一份数据。RLS 会阻止不属于旅行的用户读取数据。当前代码已经准备好成员权限校验和同步，但仓库没有代替你创建真实账号或写入成员关系。首次配置时需要在 Supabase Auth 中创建三个账号，再把三个用户 ID 写入同一个 `trip_members.trip_id`。

当前仓库没有写入真实账号或密钥。配置完成后，任务、计划状态和日计划提醒会先乐观更新本地快照，再进入离线队列。网络恢复后由 Supabase adapter 顺序写回。

## 5. 首次上线检查

1. 在 Supabase 项目中执行迁移文件。
2. 在 Authentication 中打开你选择的登录方式，并创建三个人的账号。
3. 插入一条 `trips` 记录和三条 `trip_members` 记录，成员的 `user_id` 必须来自 Auth 用户。
4. 在三个客户端的 `.env.local` 中填写相同的 URL、anon key 和 `EXPO_PUBLIC_TRIP_ID`。
5. 打开三个客户端，分别修改任务或计划状态，确认另外两台在几秒内刷新。
6. 关闭其中一台的网络，修改任务，再恢复网络，确认待同步操作清零。

## 6. Realtime 使用原则

Realtime 只负责通知变化，页面收到事件后重新从 repository 拉取受影响的对象。这样可以避免把数据库事件 payload 当成完整业务状态，也能处理断线重连后的补偿读取。
