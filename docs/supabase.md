# Supabase 多人同步配置

## 1. 创建项目

在 Supabase 控制台创建项目，打开 SQL Editor，执行 `supabase/migrations/20261220090000_initial.sql`。

这份迁移会创建旅行、成员、日计划、地点、行程安排、交通段、任务、费用和活动建议表，并启用 RLS。所有业务表都要求当前用户是旅行成员才能读取或修改。

## 2. 配置客户端

复制 `.env.example` 为 `.env.local`，填写以下变量。

```text
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

客户端入口位于 `apps/client/src/infrastructure/supabase/client.ts`。没有配置变量时，客户端继续使用本地 mock 数据，方便开发和演示。

## 3. 代码入口

- `client.ts` 创建持久化 Supabase 客户端
- `repository.ts` 提供旅行、任务、行程状态读取与更新
- `repository.ts` 的 `subscribeToTrip` 订阅任务、计划和费用的 Realtime 变化
- `types.ts` 保存数据库表类型，后续可以由 Supabase CLI 生成并替换

## 4. 三个人如何加入同一趟旅行

生产版本应该使用 Supabase Auth 登录。创建旅行后，向 `trip_members` 写入三个人的 `user_id`，客户端根据 `trip_id` 加载同一份数据。RLS 会阻止不属于旅行的用户读取数据。

当前仓库没有写入真实账号或密钥。配置完成后即可把本地 `TripSessionProvider` 的读写动作替换为 repository 调用。

## 5. Realtime 使用原则

Realtime 只负责通知变化，页面收到事件后重新从 repository 拉取受影响的对象。这样可以避免把数据库事件 payload 当成完整业务状态，也能处理断线重连后的补偿读取。
