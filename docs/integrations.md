# 地图与活动数据接入

## 地图

页面通过 `apps/client/src/integrations/maps.ts` 调用外部地图。

默认使用 Google Maps 路线链接，也可以设置以下环境变量切换 provider。

```env
EXPO_PUBLIC_MAP_PROVIDER=google
```

可选值包括 `google`、`apple` 和 `amap`。

当前策略优先保证跨端可用。手机端会打开系统中可用的地图应用或浏览器，Web 端会打开对应的地图网页。后续需要嵌入地图时，可以在同一个 provider 接口内增加 Web SDK 或原生地图组件，不需要修改行程页面。

## 活动和附近地点

页面通过 `apps/client/src/integrations/activities.ts` 查询附近内容。

未配置后端时使用本地 fallback 数据，确保旅行计划在离线或开发环境里仍然可用。生产环境建议配置自己的服务端代理。

```env
EXPO_PUBLIC_ACTIVITIES_API_URL=https://your-api.example.com/activities
```

客户端只调用 `/nearby`，请求参数包含城市、日期、坐标和半径。服务端可以在这里接入 Klook、Google Places、当地活动平台或自建活动数据库，第三方密钥不会进入客户端包。

## 为什么使用服务端代理

活动平台和地图平台通常需要密钥、限流和缓存。把这些逻辑放在客户端会泄露密钥，也会让旅行中的网络失败直接影响页面。provider 先在客户端统一数据形状，服务端负责来源编排和缓存，页面只关心可展示的活动结果。
