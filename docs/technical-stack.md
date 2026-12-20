# jptool 技术栈建议

## 1. 选择原则

jptool 第一版要验证的是三件事：

- 手机端是否能快速看懂当天路线
- 三个人的修改是否能及时同步
- 改动一个安排后，系统是否能解释受影响的内容

因此，技术栈优先支持移动网页、关系数据和实时协作。第一版不为了完整而自建地图、交通和预订基础设施。

## 2. 推荐技术栈

### 前端

- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- TanStack Query
- Zustand
- React Hook Form
- Zod
- dnd-kit
- date-fns
- Lucide React

### 后端和数据

- Supabase PostgreSQL
- Supabase Auth
- Supabase Realtime
- Supabase Storage
- Supabase Edge Functions

### 地图和外部服务

- MapLibre GL JS
- 一个兼容 MapLibre 的地图瓦片服务
- Google Maps 或其他地图应用的外部导航链接
- 后续再接入地理编码和公共交通路线服务

### AI 和攻略导入

第一版先支持手动添加和文字粘贴。需要自动解析时，使用服务端调用的 OpenAI Responses API，并通过 Zod 校验结构化结果。

AI 只负责提取地点、日期、时间和备注。地点是否正确、是否进入计划，由用户确认。

### 测试和部署

- Vitest
- React Testing Library
- Playwright
- GitHub Actions
- Vercel
- Supabase
- pnpm

## 3. 每个技术的职责

### Next.js

Next.js 是前端页面和服务端请求的应用框架。它负责页面路由、服务端渲染和部署入口，适合先做一个移动优先网页应用。

### TypeScript

TypeScript 为数据对象规定形状。jptool 有旅行、地点、日程、任务、投票和费用等关系数据，明确的数据类型可以减少页面和数据库之间的误用。

### Supabase

Supabase 是托管后端。托管后端指由云服务负责维护数据库、登录、文件存储和实时连接，第一版不用自己维护服务器。

- PostgreSQL 保存关系数据
- Auth 管理成员身份
- Realtime 同步三个人的修改
- Storage 保存二维码和票券截图
- Edge Functions 放置服务端解析和外部 API 调用

### TanStack Query

它负责从服务器读取数据、缓存数据和刷新数据。页面不需要自己处理重复请求和缓存失效。

### Zustand

它只保存页面短暂状态，例如当前打开的日期、地图和时间线的显示模式、临时编辑内容。旅行计划的真实数据仍然保存在 Supabase 中。

### Zod

Zod 用来检查外部输入。攻略解析结果、表单数据和服务端返回值都要先通过校验，避免错误数据直接进入日程。

### MapLibre

MapLibre 负责在页面内显示地图和地点关系。第一版不自己实现完整导航，用户点击导航按钮后打开外部地图应用。

### Playwright

Playwright 用来测试完整用户流程，例如创建旅行、加入成员、添加地点、调整路线和查看改动影响。这个项目的价值发生在多个页面和成员协作之间，只测单个函数不够。

## 4. 推荐的代码结构

```text
jptool/
├─ app/                         # 页面路由
│  ├─ page.tsx                  # 旅行入口
│  ├─ trip/[tripId]/page.tsx    # 旅行总览
│  ├─ trip/[tripId]/day/[date]/ # 当天计划
│  └─ trip/[tripId]/tasks/      # 任务和票券
├─ modules/                     # 业务模块
│  ├─ trip-planning/            # 旅行和日程
│  ├─ place-resolution/         # 地点核对
│  ├─ schedule-validation/      # 冲突检查
│  ├─ change-impact/            # 改动影响
│  ├─ collaboration/            # 投票和共同确认
│  ├─ task-booking/             # 任务和预约
│  └─ expense-ledger/           # 费用结算
├─ adapters/                    # 外部服务适配器
│  ├─ maps/
│  ├─ guide-import/
│  └─ ai/
├─ lib/                         # 数据库客户端和通用工具
├─ components/                  # 可复用界面
├─ tests/                       # 单元和端到端测试
└─ supabase/                    # 数据库迁移和策略
```

## 5. 关键设计约束

### 5.1 页面不直接写数据库

页面只调用模块提供的接口。这样数据库字段变化时，不需要在每个页面里重复修改逻辑。

### 5.2 外部服务通过适配器接入

地图、AI 和攻略导入都可能更换供应商。页面和核心日程逻辑不应该直接依赖某个供应商的字段格式。

### 5.3 解析结果必须经过用户确认

AI 可能把同名地点、分店或车站识别错误。解析结果先进入待核对状态，确认后才成为正式地点。

### 5.4 实时同步只同步事实数据

成员正在输入的临时内容不需要实时广播。旅行、日程、决定、任务和费用这些已经提交的数据才进入实时同步。

## 6. 当前不采用的技术方案

- 不先做原生移动应用
- 不先做微服务
- 不先接入多个地图和交通供应商
- 不把 AI 聊天作为主界面
- 不把所有状态塞进前端全局状态
- 不在第一版引入事件驱动架构

第一版的复杂度应该放在计划和改动影响的业务逻辑里，而不是放在基础设施上。

## 7. 当前状态

这是一份技术栈建议。项目目前只有产品设计文档，尚未创建前端、后端或数据库代码。
