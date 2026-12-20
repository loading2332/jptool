# 架构决策记录

## 决策

jptool 第一版选择 **Expo + React Native + React Native Web**，不选择 Tauri 或 Flutter 作为第一版客户端框架。

## 为什么这是一个产品决策

技术框架决定了我们接入手机能力的成本，也决定了第一版能否快速验证真实旅行场景。

jptool 的核心使用场景发生在手机上：

- 查看当天行程
- 打开票券二维码
- 跳转地图导航
- 保存或分享地址
- 在网络不稳定时查看缓存资料
- 接收任务和行程变化

因此，第一版优先选择对移动系统能力支持直接、同时有 Web 入口的方案。

## Expo 和 React Native 的关系

React Native 是把 React 界面渲染到原生移动平台的运行时。

Expo 是围绕 React Native 提供的开发框架和工具链，包含原生模块、路由、构建、发布和 Web 支持。Expo 官方文档支持使用同一套主要代码构建 Android、iOS 和 Web 应用。

Expo 不是 WebView 包装器。移动端界面使用 React Native 原生组件，Web 端使用 React Native Web 映射到浏览器元素。

## 为什么这次选 Expo

### 1. 手机是主场景

二维码、文件、系统分享、通知、地图、手势和离线存储都属于旅行中会用到的手机能力。Expo 的模块和构建流程可以减少我们自己维护原生工程的工作。

### 2. Web 入口仍然保留

朋友可以先通过浏览器链接查看或加入。需要长期使用时，再安装 iOS 或 Android 应用。

### 3. 与 TypeScript 生态一致

当前项目已经选择 Bun，说明我们希望使用 JavaScript / TypeScript 生态。Expo 可以复用 React、TypeScript、Supabase、Vitest 和现有 Web 开发知识。

### 4. 第一版更容易验证

第一版的重点是当天计划、地图、共同确认、任务和改动影响。Expo 能让我们把时间放在这些产品逻辑上，而不是先处理桌面壳、移动 WebView 和原生插件桥接。

## 为什么不是 Tauri

Tauri 让网页前端运行在系统 WebView 中，应用核心主要使用 Rust。它适合已有 Web 应用、桌面端优先或需要 Rust 应用核心的项目。

Tauri 2 支持移动端，但移动能力主要通过 Swift、Kotlin 和 Rust 插件连接。jptool 当前没有 Rust 业务核心，主场景也不在桌面端，因此 Tauri 会增加实现路径。

## 为什么不是 Flutter

Flutter 是成熟的跨端方案，适合像素级统一的视觉系统、复杂动画和自绘界面。它使用 Dart，界面由 Flutter 自己绘制。

jptool 目前的核心是时间线、地图、任务、表单和多人协作。React / TypeScript 生态与现有工具链的衔接更自然，因此第一版选择 Expo。

## 最终技术方案

```text
客户端
  Expo
  React Native
  React Native Web
  Expo Router
  TypeScript

包管理和开发
  Bun
  Vitest
  Biome

数据
  Supabase PostgreSQL
  Supabase Auth
  Supabase Realtime
  Supabase Storage
```

本项目不要求 Rust 业务代码。Bun 是明确保留的工具链选择，其他技术以产品实现效率、生态成熟度和维护成本为判断标准。

## 什么时候重新考虑 Tauri

只有在以下条件出现时，才重新评估 Tauri：

- 项目明确需要桌面端应用
- 需要大量复用已有 HTML / CSS Web 界面
- 需要 Rust 负责本地数据库、文件处理或系统级能力
- Expo 的移动能力无法满足真实需求

在这些条件出现之前，Expo 更适合 jptool 的移动旅行场景。
