# 架构决策记录

## 决策

jptool 第一版选择 **Expo + React Native + React Native Web**，不选择 Tauri 作为客户端框架。

## 为什么这是一个产品决策

技术框架决定了我们接入手机能力的成本，也决定了第一版能否快速验证真实旅行场景。

jptool 的核心使用场景发生在手机上：

- 查看当天行程
- 打开票券二维码
- 跳转地图导航
- 保存或分享地址
- 在网络不稳定时查看缓存资料
- 接收任务和行程变化

因此，第一版优先选择对移动系统能力支持更直接的方案。

## React Native 和 Expo 的职责

React Native 负责用 React 编写跨端界面。Expo 提供开发、原生模块、构建、更新和 Web 输出能力。

同一套主要代码可以服务：

- iOS
- Android
- Web

移动应用是主体验，Web 版本用于朋友通过链接快速查看或加入。

## Tauri 的特点

Tauri 让网页前端运行在系统 WebView 中，应用核心主要使用 Rust。它适合已有 Web 应用，希望包装成桌面或移动应用，并且需要使用 Rust 处理系统能力的场景。

Tauri 2 已支持桌面和移动平台，但移动端系统能力主要通过 Swift、Kotlin 和 Rust 插件连接。官方文档也说明移动端插件覆盖和开发体验仍在持续完善。

## 为什么这次不选 Tauri

### 1. 主场景是移动端

Tauri 的优势更明显地体现在桌面应用和轻量 WebView 包装。jptool 的主要价值发生在手机上的当天路线、票券、地图和临时调整。

### 2. 我们没有 Rust 业务核心

Tauri 的核心优势之一是 Rust 应用核心。当前 jptool 的业务逻辑主要是旅行计划、协作、任务和数据同步，使用 TypeScript 已经足够表达和测试。

为了使用 Tauri 而引入 Rust 核心，会增加语言、插件和构建链的复杂度。

### 3. 移动系统能力更重要

二维码、文件、系统分享、通知、地图、手势和离线存储属于移动应用的常见能力。Expo SDK 已经提供了较完整的跨端模块和构建流程，能减少我们自己维护原生插件的工作。

### 4. Web 入口仍然保留

选择 React Native 不代表放弃 Web。React Native Web 可以复用大部分界面和业务逻辑，朋友可以直接通过浏览器进入。

## 选择标准

| 维度 | React Native + Expo | Tauri |
| --- | --- | --- |
| 手机端优先 | 强 | 可以支持，但需要更多移动插件判断 |
| iOS / Android | 直接面向 | 支持，但移动能力依赖插件 |
| Web 复用 | React Native Web | Web 前端天然复用 |
| 二维码、文件、分享 | Expo 模块生态 | 通过 Tauri 插件和原生实现 |
| Rust 依赖 | 不要求业务使用 Rust | 应用核心主要围绕 Rust |
| 桌面应用 | 不是重点 | 很强 |
| 第一版验证速度 | 更快 | 需要处理更多跨层配置 |

## 最终方案

```text
客户端
  Expo
  React Native
  React Native Web
  Expo Router
  TypeScript

数据
  Supabase PostgreSQL
  Supabase Auth
  Supabase Realtime
  Supabase Storage

前端基础设施
  Bun
  Vitest
  Biome
  未来视 Web 构建需求评估 Rolldown
```

Rust 继续用于选择前端基础设施，例如 Bun 和 Biome。jptool 的业务层暂时不引入 Rust 服务。

## 什么时候重新考虑 Tauri

只有在以下条件出现时，才重新评估 Tauri：

- 项目明确需要桌面端应用
- 需要大量复用已有 HTML / CSS Web 界面
- 需要 Rust 负责本地数据库、文件处理或系统级能力
- Expo 的移动能力无法满足真实需求

在这些条件出现之前，Tauri 会增加实现路径，而不能直接提升这次旅行的核心体验。
