# jptool 最终技术栈

## 1. 最终选择

jptool 采用 **Expo + React Native + React Native Web**。

Expo 不是另一种 UI 语言。React Native 是把 React 界面渲染到 iOS 和 Android 的运行时，Expo 是围绕 React Native 提供的开发、路由、原生模块、构建和发布工具链。

React Native 官方建议新项目使用 React Native 框架，例如 Expo。Expo 官方定位是用一套主要代码构建 Android、iOS 和 Web 应用。

## 2. 为什么适合 jptool

jptool 的主设备是手机，但朋友可能希望通过链接直接查看旅行计划。因此需要同时具备：

- iOS 应用
- Android 应用
- Web 入口
- 二维码和文件访问
- 系统分享
- 离线资料
- 地图和手势交互
- 快速构建和测试

Expo 可以保留原生移动体验，同时通过 React Native Web 输出 Web 版本。

Flutter 也是成熟的跨端方案，适合需要高度统一视觉、复杂动画和完全自定义绘制的团队。当前 jptool 主要是表单、时间线、地图、任务和协作，React / TypeScript 生态能减少学习和维护成本，因此 Expo 更合适。

Tauri 更适合已有 Web 应用、桌面端优先或需要 Rust 应用核心的项目。jptool 的主要场景是移动端旅行执行，因此不把 Tauri 作为第一版客户端框架。

## 3. 客户端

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

## 4. 包管理和开发运行

- Bun
- Bun workspaces
- `bun.lock`
- `bun install`
- `bun run`
- `bunx`

Bun 是本项目明确采用的 JavaScript / TypeScript 工具链。它负责依赖安装、工作区管理和开发脚本运行。

Expo 官方支持使用 Bun 安装依赖、运行脚本和构建项目。部分 Expo 初始化命令仍需要 Node.js LTS 作为兼容依赖，因此本机保留 Node.js LTS，但项目的默认包管理器使用 Bun。

## 5. 数据和协作

- Supabase PostgreSQL
- Supabase Auth
- Supabase Realtime
- Supabase Storage
- `@supabase/supabase-js`

Supabase 负责数据库、成员身份、实时同步和票券截图存储。第一版不自建业务后端服务器。

## 6. 地图

- iOS 和 Android 使用原生地图适配器
- Web 使用 MapLibre GL JS
- 导航按钮先跳转到 Google Maps 或其他地图应用
- 以后再接入地理编码和公共交通路线服务

地图放在统一接口后面，页面不直接绑定某个地图供应商。

## 7. 测试和质量工具

- Vitest
- React Native Testing Library
- Playwright
- Biome
- GitHub Actions

Vitest 测试数据转换、日程规则和业务模块。React Native Testing Library 测试跨端界面，Playwright 测试 Web 入口的完整流程。

Biome 负责格式化和基础代码检查。它是可替换的开发工具，不是项目架构的前提。

## 8. 代码结构

```text
jptool/
├─ apps/
│  └─ client/                  # Expo iOS / Android / Web 客户端
├─ packages/
│  ├─ contracts/               # 类型和 Zod schema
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

## 9. 当前不做的技术投入

- 不写 Rust 业务后端
- 不引入 Tauri
- 不同时维护 React Native CLI 和 Expo 两套工程
- 不自建实时协作服务器
- 不一开始接入多个地图供应商
- 不为了追求速度替换 Expo 默认 Metro 工具链
- 不在第一版引入复杂 Monorepo 编排工具

## 10. 最终判断

最适合 jptool 的方案是：

```text
Expo
React Native
React Native Web
TypeScript
Bun
Supabase
Vitest
Playwright
```

Biome 作为代码质量工具使用。Rust 不是 jptool 的业务开发要求。
