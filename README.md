# jptool

## 产品定位

jptool 是给三人日本旅行使用的跨端旅行执行工具。

它的核心作用是把分散在飞书、小红书、聊天记录和地图中的攻略，整理成三个人都能看懂、共同确认、按路线执行，并且可以在临时变化后继续使用的旅行计划。

## 第一版目标

第一版只验证两个问题：

1. 导入已有攻略后，能否明显减少整理路线和同步信息的时间。
2. 临时删除或替换一个安排后，能否快速恢复一份可执行的路线。

## 第一版不做

- 直接购买机票、门票或交通票
- 完整公共交通搜索引擎
- 泛化的 AI 旅游聊天机器人
- 实时旅游内容社区
- 完整离线地图
- 复杂的多币种结算
- 原生 iOS 或 Android 应用

## 文档

- [MVP 设计](docs/mvp-design.md)
- [数据关系](docs/data-model.md)
- [开发优先级](docs/development-plan.md)
- [最终产品形态](docs/final-product.md)
- [地图与活动接入](docs/integrations.md)

## 当前状态

P0 已开始实现，客户端位于 `apps/client`。

- 总览页：`/overview`
- 当天计划页：`/day-plan`
- 准备与票券：`/tasks`
- AA 记账：`/expenses`
- 附近发现：`/discover`
- 攻略收集：`/import`
- 根路由会自动进入旅行总览

本地运行：

```bash
bun install
bun run web
```

类型检查：

```bash
bun run typecheck
```

