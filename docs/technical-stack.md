# jptool 技术栈建议

## 1. 先澄清技术方向

我们要做的是手机上的旅行工具，同时希望朋友可以通过链接从 Web 进入。

因此客户端采用跨端方案，用一套主要代码支持 iOS、Android 和 Web。业务代码仍然使用 TypeScript 和 React 生态。Rust 只用于选择前端开发基础设施，不用于重写 jptool 的业务后端。

Bun 适合这个方向。当前 Bun 官方文档将它描述为 JavaScript / TypeScript 的运行时、包管理器、脚本运行器和打包工具，并说明其运行时和转译器使用 Rust 实现。[Bun 官方文档](https://bun.sh/docs)

## 2. 推荐技术栈

### 客户端

- Expo
- React Native
- React Native Web
- Expo Router
- TypeScript
- NativeWind
- 自建跨端基础组件
- TanStack Query
- Zustand
- React Hook Form
- Zod
- React Native Gesture Handler
- React Native Reanimated
- date-fns
- Lucide React Native

Expo 官方支持使用 Bun 安装依赖、运行 Expo 脚本和构建项目，也支持通过 React Native Web 输出 Web 版本。[Expo 使用 Bun](https://docs.expo.dev/guides/using-bun/)、[Expo Web](https://docs.expo.dev/workflow/web/)

需要注意，Expo 文档仍说明某些初始化或预构建命令需要 Node.js LTS。因此项目的默认包管理器和脚本运行器使用 Bun，Node.js LTS 作为 Expo 工具链的兼容依赖保留。

### 包管理和工作区

- Bun
- Bun workspaces
- `bun.lock`
- `bun run`
- `bunx`

建议的工作区结构：

```text
apps/
├─ client/        # Expo 跨端客户端
└─ web/           # Expo Web 入口，必要时独立部署

packages/
├─ contracts/     # 类型和 Zod schema
├─ ui/             # 跨端基础组件
└─ config/         # 共享配置
```

第一版不引入复杂的 Monorepo 编排工具。Bun workspaces 足够管理两个应用和共享包。

### 数据和协作

- Supabase PostgreSQL
- Supabase Auth
- Supabase Realtime
- Supabase Storage
- `@supabase/supabase-js`

Supabase 是托管后端。托管后端指云服务负责维护数据库、身份、文件和实时连接，第一版不需要自己写一套服务器基础设施。

- PostgreSQL 保存旅行、地点、日程、任务、决定和费用
- Auth 管理成员身份
- Realtime 同步已经提交的计划变化
- Storage 保存二维码和票券截图

### 地图

- iOS 和 Android 使用原生地图适配器
- Web 使用 MapLibre GL JS
- 导航按钮先跳转到 Google Maps 或其他地图应用
- 后续再接入地理编码和公共交通路线服务

地图必须被放在一个统一接口后面。页面只关心地点和路线，具体使用哪家地图服务由适配器决定。

### Rust 实现的前端基础设施

Rust 相关工具放在开发工具链，不放进业务后端。

#### Biome

Biome 用 Rust 实现，负责 JavaScript、TypeScript、JSX、JSON 和 Markdown 的格式化、代码检查和自动修复。它可以替代第一版中的 Prettier 和大部分 ESLint 基础配置。[Biome 官方网站](https://biomejs.dev/)

```bash
bunx biome check --write .
bunx biome ci .
```

#### Rolldown

Rolldown 是 Rust 实现的 JavaScript 打包器，已经成为 Vite 生态的重要基础设施。[Rolldown 官方网站](https://rolldown.rs/)

第一版 Expo 客户端继续使用 Expo 官方 Metro 工具链，不强行替换为 Rolldown。未来如果独立构建 Web 管理端或共享包，再评估 Rolldown-Vite。

#### SWC 和其他底层工具

如果 Expo 或 React Native 工具链已经内置 Rust 实现的编译器，就直接使用其默认配置。没有明确收益时，不额外替换构建链，避免跨端原生模块兼容性增加。

### 测试

- Vitest
- React Native Testing Library
- Playwright
- Expo 设备测试

Vitest 官方支持使用 Bun 安装，并且可以独立于 Vite 使用。[Vitest 官方指南](https://vitest.dev/guide/)

测试职责分开：

- Vitest 测试纯函数、数据转换和日程规则
- React Native Testing Library 测试跨端界面行为
- Playwright 测试 Web 入口的完整用户流程
- 真机测试二维码、文件、系统分享和离线缓存

### 部署

- Expo EAS Build
- Vercel 部署 Web 入口
- Supabase 部署数据服务
- GitHub Actions 执行 `bun install`、Biome、Vitest 和 Playwright

## 3. 推荐代码结构

```text
jptool/
├─ apps/
│  ├─ client/                  # Expo iOS / Android / Web 客户端
│  └─ web/                     # 必要时独立 Web 入口
├─ packages/
│  ├─ contracts/               # 类型、Zod schema 和接口约定
│  ├─ ui/                      # 跨端基础组件
│  ├─ domain/                  # TypeScript 业务规则
│  └─ config/                  # 共享配置
├─ adapters/
│  ├─ maps/                    # 地图和导航适配器
│  ├─ guide-import/            # 攻略导入适配器
│  └─ ai/                      # AI 解析适配器
├─ supabase/
│  ├─ migrations/              # 数据库迁移
│  └─ policies/                # 访问策略
├─ tests/
│  ├─ e2e/                     # Playwright
│  └─ fixtures/                # 测试数据
├─ package.json
├─ bun.lock
└─ biome.json
```

## 4. 业务模块接口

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

这些接口是业务模块之间的最小沟通面。页面不需要知道 PostgreSQL 字段、地图供应商或 AI 供应商的内部格式。

## 5. 为什么不把所有东西都换成 Rust

跨端应用的核心难题是 iOS、Android 和 Web 的界面、权限、地图、文件、二维码和系统分享。React Native 和 Expo 在这些平台能力上有成熟生态。

把业务界面改成 Rust，会增加跨端 UI 和原生模块的实现成本，无法直接改善这次旅行的核心体验。

我们的分工是：

- React Native 和 TypeScript 负责界面、交互和平台能力
- Bun 负责包管理、脚本运行和部分 JavaScript 工具链
- Biome 等 Rust 工具负责格式化和代码检查
- Supabase 负责数据库、身份、文件和实时同步

## 6. 第一版落地顺序

1. Expo 客户端和 Expo Web
2. Bun workspaces 和共享 TypeScript 包
3. Supabase 数据表、身份和实时同步
4. 手动地点、当天计划、共同确认和任务
5. Biome、Vitest、React Native Testing Library 和 Playwright
6. 地图适配器和外部导航
7. 票券缓存和离线资料
8. 需要时再加入 AI 攻略解析
9. Web 管理端复杂到一定程度后，再评估 Rolldown-Vite

## 7. 当前状态

这是一份调整后的跨端技术栈建议。项目目前仍只有产品设计文档和 Git 提交，尚未创建客户端、后端或数据库代码。
