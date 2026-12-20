# jptool

## 产品定位

jptool 是给三人日本旅行使用的跨端旅行执行工具。它把飞书、小红书、聊天记录和地图中的攻略整理成三个人都能看懂、共同维护、按路线执行的旅行计划。

## 当前交付目标

当前版本围绕一次真实三人旅行运行，重点是共同维护行程、处理临时变化、保持离线可用，并在网络恢复后同步。

明确不做直接购买票券、完整公共交通搜索引擎、泛化旅游聊天机器人、实时内容社区、完整离线地图和复杂多币种结算。客户端统一使用 Expo + React Native + React Native Web。

## 页面

- 总览页：`/overview`
- 当天计划页：`/day-plan`
- 准备与票券：`/tasks`
- AA 记账：`/expenses`
- 附近发现：`/discover`
- 攻略收集：`/import`

## 当前状态

跨端客户端位于 `apps/client`，已接入本地快照、网络状态、离线写入队列、Supabase Realtime 仓储、地图链接和活动代理适配器。

没有 Supabase 凭据时，项目继续使用本地 mock 数据。配置 URL、anon key、trip UUID，并按 [Supabase 配置说明](docs/supabase.md) 建立三个成员后，才会启用真实多人同步。

## 运行与检查

```bash
bun install
bun run web
bun run typecheck
bun test
bun --cwd apps/client expo export --platform web
```

## 代码结构

- `apps/client/app` 页面路由
- `apps/client/src/state/trip-session.tsx` 旅行会话状态、远程快照加载和实时刷新
- `apps/client/src/offline` 本地快照、网络状态和离线写入队列
- `apps/client/src/infrastructure/supabase` Supabase 客户端、仓储、Realtime 和写入适配器
- `apps/client/src/integrations` 地图链接和活动数据适配器
- `apps/client/src/data` 旅行模型、示例数据和规划规则

地图使用系统地图或网页路线链接。活动数据通过服务端代理接入，未配置代理时使用本地 fallback。
