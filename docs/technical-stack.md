# jptool 技术栈建议

## 1. 先解释为什么改成跨端

移动网页和跨端应用解决的是两个不同问题。

移动网页的优点是打开链接就能用，适合验证产品和邀请朋友加入。它对系统分享、离线缓存、二维码、文件和通知的能力受浏览器限制。

跨端应用使用一套主要代码支持 iOS 和 Android，也可以输出 Web 版本。它更适合长期放在手机里使用，并且更容易接入系统分享、文件、相机、通知和离线能力。

jptool 需要在旅行中快速打开票券、二维码、地址和当天计划，因此采用跨端客户端。为了保持低门槛，仍然保留 Web 入口。

## 2. 推荐技术栈

### 客户端

- Expo
- React Native
- React Native Web
- Expo Router
- TypeScript
- Tailwind CSS 方案 NativeWind
- shadcn/ui 风格的跨端基础组件
- TanStack Query
- Zustand
- React Hook Form
- Zod
- dnd-kit 或 React Native Gesture Handler
- date-fns
- Lucide React Native

Expo 是 React Native 的开发和构建工具链。React Native 负责把 React 界面渲染为 iOS 和 Android 的原生界面，React Native Web 负责复用大部分界面逻辑到浏览器。

### 地图

- iOS 和 Android 使用原生地图适配器
- Web 使用 MapLibre GL JS
- 导航按钮先跳转到 Google Maps 或其他地图应用
- 未来需要完整路线时，再接入地理编码和公共交通服务

地图必须被放在一个统一的地图接口后面。页面只关心显示地点和路线，具体使用哪家地图服务由适配器决定。

### 数据和身份

- Supabase PostgreSQL
- Supabase Auth
- Supabase Realtime
- Supabase Storage

Supabase 是托管后端。托管后端指云服务负责维护数据库、身份、文件和实时连接，第一版不需要自己维护这些基础设施。

- PostgreSQL 保存旅行、地点、日程、任务、决定和费用
- Auth 管理成员身份
- Realtime 同步已经提交的计划变化
- Storage 保存二维码和票券截图

### Rust 基建

- Rust
- Axum
- Tokio
- SQLx
- Serde
- Tracing
- PostgreSQL

Rust 用于和界面无关、需要稳定约束和充分测试的领域逻辑，不强行替代所有 TypeScript 代码。

第一阶段优先使用 Rust 实现：

- 日程时间冲突检查
- 移动时间和营业时间约束检查
- 删除、延后或替换安排后的改动影响计算
- 费用分摊计算
- 攻略解析后的结构化数据校验

这些能力放在 `crates/domain`，由 Rust API 通过 Axum 暴露给客户端。后续如果需要在客户端提前预览结果，再把稳定的领域模块编译为 WebAssembly。

### TypeScript 服务端和脚本

- Bun 作为包管理器和 JavaScript / TypeScript 脚本运行时
- Bun workspaces 管理跨端应用和共享包
- `apps/client` 保存 Expo 客户端
- `apps/web` 保存 Web 入口，或者由 Expo Web 输出
- `packages/contracts` 保存 TypeScript 端的接口类型和 Zod schema
- `services/api` 如果需要轻量的边缘接口，可使用 Bun + Hono

核心领域计算优先放在 Rust。Bun 负责前端依赖、开发脚本和轻量接口，不与 Rust 服务重复实现同一套规则。

### AI 和攻略导入

第一版先支持手动添加和文字粘贴。需要自动解析时，从 Rust 或 Bun 服务端调用模型，并使用 Zod 校验结果。

AI 只负责提取地点、日期、时间和备注。地点是否正确、是否进入计划，由用户确认。

### 测试和部署

- Vitest
- React Native Testing Library
- Playwright
- cargo test
- cargo clippy
- cargo fmt --check
- GitHub Actions
- Expo EAS Build
- Vercel
- Supabase
- Rust 服务部署到 Fly.io、Railway 或同类容器平台

Vitest 负责 TypeScript 端测试，`cargo test` 负责 Rust 领域模块测试，Playwright 负责 Web 入口的完整流程测试。

## 3. 推荐的代码结构

```text
jptool/
├─ apps/
│  ├─ client/                  # Expo 跨端客户端
│  └─ web/                     # Web 入口，可由 Expo Web 输出
├─ packages/
│  ├─ contracts/               # TypeScript 接口、Zod schema
│  ├─ ui/                      # 跨端基础界面
│  └─ config/                  # 共享配置
├─ services/
│  └─ api/                     # Bun 轻量接口或 Rust API 的代理层
├─ crates/
│  ├─ domain/                  # 日程、改动影响、费用等核心逻辑
│  └─ api/                     # Axum HTTP 服务
├─ supabase/
│  ├─ migrations/              # 数据库迁移
│  └─ policies/                # 访问策略
├─ tests/
│  ├─ e2e/                     # Playwright
│  └─ fixtures/                # 测试数据
├─ package.json
├─ bun.lock
└─ Cargo.toml
```

## 4. 模块接口

页面不直接写数据库，也不直接调用具体地图或模型供应商。

```text
GuideIngestor.import(input) -> SourceDocument + PlaceDraft[]
PlaceResolver.resolve(placeDraft) -> PlaceCandidate
TripPlanner.addItem(dayPlanId, placeId, position) -> PlanItem
TripPlanner.moveItem(itemId, newPosition) -> DayPlan
ScheduleValidator.validate(dayPlan) -> Conflict[]
ChangeImpact.calculate(changeCommand) -> ImpactReport
DecisionManager.resolve(decisionId, optionId) -> DecisionResult
ExpenseLedger.calculate(tripId) -> Settlement
MapAdapter.getRoute(from, to, mode) -> RouteSummary
```

这些接口是业务模块之间的最小沟通面。页面不需要知道 PostgreSQL 字段、地图供应商或 Rust 内部实现。

## 5. 为什么不把所有东西都用 Rust

Rust 很适合稳定的领域逻辑、并发任务和基础服务，但界面仍然需要 React Native 的生态来处理 iOS、Android 和 Web 的交互。

如果把所有客户端界面也改成 Rust，二维码、系统分享、地图、无障碍和跨端 UI 的实现成本都会上升，第一版验证会变慢。

因此采用分工：

- React Native 和 TypeScript 负责界面、交互和平台能力
- Rust 负责可复用、可测试、与界面无关的核心计算
- Supabase 负责成熟的数据库、身份、文件和实时连接
- Bun 负责 JavaScript / TypeScript 的包管理和开发脚本

## 6. 第一版的实际落地顺序

第一版不需要一开始启动所有服务。

1. Expo 客户端 + Supabase 数据库
2. 手动地点、当天计划、共同确认和任务
3. Rust `domain` crate 实现冲突检查和改动影响
4. Axum API 接入 Rust 领域逻辑
5. MapLibre 或原生地图适配器
6. 票券缓存和离线资料
7. 需要时再加入 AI 攻略解析

这样能让跨端体验先跑起来，同时保留 Rust 作为核心业务逻辑的稳定实现。

## 7. 当前状态

这是一份已经调整为跨端和 Rust 方向的技术栈建议。项目目前仍只有产品设计文档和 Git 提交，尚未创建客户端、Rust 服务或数据库代码。
