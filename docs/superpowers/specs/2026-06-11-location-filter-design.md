# 位置筛选与自动定位 — 设计文档

> 日期: 2026-06-11
> 项目: hotel-watchdog（酒店舆情微信小程序）
> 方案: C — 混合渐进式定位

---

## 1. 目标

为小程序增加位置筛选能力，同时兼顾"附近酒店"和"搜索+位置辅助"两种使用场景。采用渐进式定位策略：默认无需授权获取城市名，用户可主动升级到精确定位以展示距离信息。

---

## 2. 架构

```
utils/location.js          ← 新增：定位封装模块
app.js                     ← 改动：启动时静默定位，globalData 新增 currentCity/currentLocation
pages/index/index.{js,wxml,wxss}  ← 改动：位置标签 + 距离展示 + 城市选择
pages/search/search.{js,wxml,wxss} ← 改动：距离排序 + 距离展示
utils/api.js               ← 改动：searchHotels 新增 lat/lng 参数
```

---

## 3. 新增模块 `utils/location.js`

定位状态机：

```
idle -> fuzzy_loading -> fuzzy_ready（有城市，零授权）
                       -> fuzzy_fail -> 手动选城市
fuzzy_ready -> precise_loading -> precise_ready（有经纬度+距离）
                               -> precise_fail -> 保持 fuzzy_ready
```

对外接口：

- `getFuzzyCity()` -> `Promise<{city, province}>` — 基于 `wx.getFuzzyLocation`，零授权
- `requestPrecise()` -> `Promise<{lat, lng, city}>` — 基于 `wx.getLocation({type:'gcj02'})`，需 `scope.userLocation` 授权
- `calcDistance(lat1, lng1, lat2, lng2)` -> `number(km)` — Haversine 公式
- `formatDistance(km)` -> `string` — `0~1km: "<1km"`, `1~10km: "X.Xkm"`, `>10km: "XXkm"`

---

## 4. 页面改动

### 4.1 `app.js`

- `onLaunch` 中调用 `getFuzzyCity()`，结果写入 `globalData.currentCity`
- `globalData` 新增字段：`currentCity: null`, `currentLocation: null`（精确位置）
- 首页直接读取 `globalData`，无需等待异步

### 4.2 首页 `pages/index/index`

**位置标签行**（搜索栏下方）：

- 左侧显示城市标签（如 `北京`），值来自 `currentCity`，可点击唤起城市选择 bottomSheet
- 若有精确定位，右侧显示距离范围快捷选项（如 `5km内`、`10km内`、`不限`）
- 无模糊定位结果时隐藏城市标签

**搜索结果卡片**：

- `_transformResultItems` 中，若 `currentLocation` 存在且后端返回 `distance` 字段，展示距离文本
- 距离文本位于 `.card-meta` 行末尾，样式为小号灰色文字

**`_performSearch` 参数扩展**：

- 新增 `lat`、`lng` 传给 API（仅 `precise_ready` 状态时传入）

### 4.3 搜索页 `pages/search/search`

**排序选项扩展**（仅在精确定位可用时显示）：

- `distance_asc` — 距离最近

**结果列表距离展示**：同首页卡片

### 4.4 API 层 `utils/api.js`

`searchHotels` 参数扩展：

| 参数 | 类型 | 说明 |
|------|------|------|
| lat | number | 当前纬度（可选，精确定位时传入） |
| lng | number | 当前经度（可选，精确定位时传入） |

---

## 5. 城市选择 BottomSheet

复用现有 `components/bottom-sheet` 组件：

- 顶部提示行：`当前定位：北京`
- "使用当前位置"按钮（调用 `requestPrecise`，触发授权弹窗）
- 城市列表（从 `globalData.hotCities` + 后端配置读取，支持搜索过滤）
- 选中城市后更新首页标签并重新搜索

---

## 6. 授权与降级处理

| 场景 | 行为 |
|------|------|
| `getFuzzyLocation` 成功 | 首页显示城市标签，可正常按城市筛选 |
| `getFuzzyLocation` 失败 | 首页不显示城市标签，用户可手动点击"选择城市" |
| `getLocation` 授权允许 | 获得经纬度，展示精确距离 |
| `getLocation` 授权拒绝 | Toast 提示，保持城市级筛选能力，不反复弹授权 |

---

## 7. 后端配合

后端需要：

1. `GET /api/v1/miniapp/hotels/search` 新增可选参数：`lat`、`lng`
2. 当传入 `lat`/`lng` 时，返回字段新增 `distance`（km，浮点数）
3. 支持 `sort=distance_asc` 按距离排序
4. 支持 `distance_range` 参数（范围过滤，单位 km）

---

## 8. 不做的

- 不接入地图组件（如腾讯地图选点），避免增加包体积
- 不做地址逆解析（即把经纬度转地址），由后端或 `getFuzzyLocation` 返回的城市名覆盖
- 不在首页做"附近的酒店"独立信息流，保持现有搜索为主的交互模式

---

## 9. 文件变更清单

| 文件 | 操作 | 说明 |
|------|------|------|
| `utils/location.js` | 新增 | 定位模块 |
| `app.js` | 改动 | 启动定位 + globalData 扩展 |
| `pages/index/index.js` | 改动 | 位置标签 + 距离展示 + 城市选择 |
| `pages/index/index.wxml` | 改动 | 位置标签行 UI + 城市选择面板 |
| `pages/index/index.wxss` | 改动 | 位置标签 + 距离文本样式 |
| `pages/search/search.js` | 改动 | 距离排序 + 距离展示 |
| `pages/search/search.wxml` | 改动 | 距离排序选项 + 距离展示 |
| `pages/search/search.wxss` | 改动 | 距离文本样式 |
| `utils/api.js` | 改动 | searchHotels 参数扩展 |
