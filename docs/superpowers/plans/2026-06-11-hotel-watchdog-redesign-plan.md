# Hotel Watchdog 全面重设计 — 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将"住了么"微信小程序从当前三页不一致设计的版本重构为两页极简风格设计（首页双状态 + 详情页）。

**Architecture:** 两页纯页面栈导航。首页通过 `isSearching` 状态切换默认视图（搜索框+快捷标签+精选流）和搜索结果视图（筛选栏+卡片流）。新建 `sentiment-card` 组件统一卡片展示。保留优化 `bottom-sheet` 和 `empty-state`。移除 `hotel-card`、`violation-tag` 和独立搜索页。

**Tech Stack:** 微信原生小程序（WXML + WXSS + JS），无第三方框架/库。

---

## 文件结构总览

| 操作 | 文件 |
|---|---|
| **重写** | `utils/design-tokens.wxss` |
| **重写** | `app.wxss` |
| **修改** | `app.json` |
| **修改** | `app.js` |
| **创建** | `components/sentiment-card/sentiment-card.js` |
| **创建** | `components/sentiment-card/sentiment-card.json` |
| **创建** | `components/sentiment-card/sentiment-card.wxml` |
| **创建** | `components/sentiment-card/sentiment-card.wxss` |
| **修改** | `components/bottom-sheet/bottom-sheet.js` |
| **修改** | `components/bottom-sheet/bottom-sheet.wxss` |
| **修改** | `components/empty-state/empty-state.wxss` |
| **重写** | `pages/index/index.js` |
| **重写** | `pages/index/index.wxml` |
| **重写** | `pages/index/index.wxss` |
| **修改** | `pages/index/index.json` |
| **重写** | `pages/detail/detail.js` |
| **重写** | `pages/detail/detail.wxml` |
| **重写** | `pages/detail/detail.wxss` |
| **修改** | `pages/detail/detail.json` |

---

### Task 1: 重写设计令牌文件

**Files:**
- Rewrite: `utils/design-tokens.wxss`

- [ ] **Step 1: 替换为新设计系统的令牌**

```css
/**
 * Hotel Watchdog — 设计 Token 系统 V2
 * 现代极简风格 · Apple News/Notion 美学
 */

page {
  /* ========================================
   * 1. 字体族
   * ======================================== */
  --font-display: 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui, -apple-system, sans-serif;
  --font-mono: 'SF Mono', 'Menlo', 'Consolas', 'Courier New', monospace;

  /* ========================================
   * 2. 品牌/动作色
   * ======================================== */
  --color-accent: #0071E3;
  --color-accent-hover: #0066CC;
  --color-accent-light: #E8F4FD;

  /* ========================================
   * 3. 中性色
   * ======================================== */
  --color-text-primary: #1D1D1F;
  --color-text-secondary: #86868B;
  --color-text-tertiary: #AEAEB2;
  --color-surface: #FFFFFF;
  --color-surface-page: #F5F5F7;
  --color-border: #E5E5EA;
  --color-border-light: #F0F0F0;

  /* ========================================
   * 4. 语义色 — 舆情类型
   * ======================================== */
  --color-safety: #DC2626;
  --color-safety-light: #FEF2F2;
  --color-hygiene: #EA580C;
  --color-hygiene-light: #FFF7ED;
  --color-price: #CA8A04;
  --color-price-light: #FEF9C3;
  --color-positive: #16A34A;
  --color-positive-light: #F0FDF4;

  /* ========================================
   * 5. 阴影
   * ======================================== */
  --shadow-card: 0 1px 3px rgba(0, 0, 0, 0.04);

  /* ========================================
   * 6. 字体层级
   * ======================================== */
  --font-hero: 600 24px/1.2 var(--font-display);
  --font-display: 600 22px/1.3 var(--font-display);
  --font-title: 600 17px/1.35 var(--font-display);
  --font-card-title: 600 15px/1.35 var(--font-display);
  --font-body: 400 14px/1.5 var(--font-display);
  --font-caption: 400 13px/1.5 var(--font-display);
  --font-tag: 400 11px/1.4 var(--font-display);
  --font-nano: 600 11px/1.4 var(--font-display);

  /* ========================================
   * 7. 间距系统 (基数 4px)
   * ======================================== */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;

  /* ========================================
   * 8. 圆角系统
   * ======================================== */
  --radius-tag: 6px;
  --radius-icon-btn: 10px;
  --radius-card: 14px;
  --radius-dialog: 18px;

  /* ========================================
   * 9. Z-index 层级
   * ======================================== */
  --z-base: 0;
  --z-sticky: 50;
  --z-dropdown: 100;
  --z-overlay: 1000;
  --z-modal: 1010;
  --z-toast: 2000;

  /* ========================================
   * 10. 布局
   * ======================================== */
  --container-padding-x: 16px;
  --container-padding-y-section: 24px;

  /* ========================================
   * 11. 导航
   * ======================================== */
  --nav-bg: #FFFFFF;
  --nav-text: #1D1D1F;
  --nav-height: 44px;
}
```

---

### Task 2: 更新全局样式和 app 配置

**Files:**
- Rewrite: `app.wxss`
- Modify: `app.json`
- Modify: `app.js`

- [ ] **Step 1: 重写 app.wxss**

```css
@import './utils/design-tokens.wxss';

/**
 * 全局重置与基础样式 V2
 * 现代极简风格
 */

/* 页面级背景色 */
page {
  background-color: var(--color-surface-page);
  font-family: var(--font-display);
  font-size: 15px;
  color: var(--color-text-primary);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  overflow-x: hidden;
}

/* 安全区适配 */
.safe-area-bottom {
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);
}

/* ========================================
 * 通用工具类
 * ======================================== */

/* 容器 */
.container {
  padding: 0 var(--container-padding-x);
}

/* 文字截断 */
.text-ellipsis {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.text-ellipsis-2 {
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

/* 分割线 */
.divider {
  width: 100%;
  height: 0.5px;
  background: var(--color-border);
}

/* ========================================
 * 语义标签
 * ======================================== */
.tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: var(--radius-tag);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.4;
  white-space: nowrap;
}

.tag-safety { background: var(--color-safety-light); color: var(--color-safety); }
.tag-hygiene { background: var(--color-hygiene-light); color: var(--color-hygiene); }
.tag-price { background: var(--color-price-light); color: var(--color-price); }
.tag-positive { background: var(--color-positive-light); color: var(--color-positive); }

/* ========================================
 * Keyframes
 * ======================================== */
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
```

- [ ] **Step 2: 更新 app.json — 移除搜索页、改导航栏为白色**

将 app.json 的内容替换为：

```json
{
  "pages": [
    "pages/index/index",
    "pages/detail/detail"
  ],
  "window": {
    "navigationBarBackgroundColor": "#FFFFFF",
    "navigationBarTextStyle": "black",
    "navigationBarTitleText": "住了么",
    "navigationStyle": "default",
    "backgroundColor": "#F5F5F7",
    "backgroundTextStyle": "dark"
  },
  "style": "v2",
  "sitemapLocation": "sitemap.json",
  "lazyCodeLoading": "requiredComponents"
}
```

- [ ] **Step 3: 更新 app.js — 添加热门品牌数据**

替换 `app.js` 中的 `globalData`，添加 `hotBrands`：

```js
App({
  onLaunch() {
    const systemInfo = wx.getSystemInfoSync()
    this.globalData.systemInfo = systemInfo
  },

  globalData: {
    systemInfo: null,
    apiBaseUrl: 'http://127.0.0.1:8080',
    hotCities: [
      { name: '北京', id: 'beijing' },
      { name: '上海', id: 'shanghai' },
      { name: '广州', id: 'guangzhou' },
      { name: '深圳', id: 'shenzhen' },
      { name: '成都', id: 'chengdu' },
      { name: '杭州', id: 'hangzhou' },
      { name: '三亚', id: 'sanya' },
      { name: '丽江', id: 'lijiang' },
      { name: '厦门', id: 'xiamen' }
    ],
    hotBrands: [
      { name: '希尔顿' },
      { name: '万豪' },
      { name: '洲际' },
      { name: '凯悦' },
      { name: '四季' },
      { name: '文华东方' },
      { name: '君悦' },
      { name: '丽思卡尔顿' }
    ],
    sentimentCategories: {
      negative: { label: '负面舆情', color: '#DC2626' },
      neutral: { label: '中性舆情', color: '#CA8A04' },
      positive: { label: '正面舆情', color: '#16A34A' }
    }
  }
})
```

---

### Task 3: 创建 sentiment-card 组件

**Files:**
- Create: `components/sentiment-card/sentiment-card.js`
- Create: `components/sentiment-card/sentiment-card.json`
- Create: `components/sentiment-card/sentiment-card.wxml`
- Create: `components/sentiment-card/sentiment-card.wxss`

- [ ] **Step 1: 创建组件 JS**

`components/sentiment-card/sentiment-card.js`:

```js
const categoryColorMap = {
  safety: 'safety',
  hygiene: 'hygiene',
  price: 'price',
  positive: 'positive'
}

Component({
  properties: {
    sentiment: {
      type: Object,
      value: {
        id: '',
        hotelName: '',
        category: 'safety',
        categoryLabel: '安全',
        summary: '',
        source: '',
        sourceIcon: '📎',
        publishTime: '',
        city: '',
        influence: 0
      }
    },
    compact: {
      type: Boolean,
      value: false
    }
  },

  methods: {
    onTap() {
      this.triggerEvent('tap', { id: this.properties.sentiment.id })
    }
  }
})
```

- [ ] **Step 2: 创建组件 JSON**

`components/sentiment-card/sentiment-card.json`:

```json
{
  "component": true,
  "usingComponents": {}
}
```

- [ ] **Step 3: 创建组件 WXML**

`components/sentiment-card/sentiment-card.wxml`:

```xml
<view class="sentiment-card" bind:tap="onTap">
  <view class="sentiment-card__bar sentiment-card__bar--{{sentiment.category}}"></view>
  <view class="sentiment-card__body">
    <view class="sentiment-card__header">
      <text class="sentiment-card__hotel text-ellipsis">{{sentiment.hotelName}}</text>
      <text class="tag tag-{{sentiment.category}}">{{sentiment.categoryLabel}}</text>
    </view>
    <text class="sentiment-card__summary text-ellipsis-2">{{sentiment.summary}}</text>
    <view class="sentiment-card__footer">
      <text class="sentiment-card__time">{{sentiment.publishTime}}{{sentiment.city && compact ? ' · ' + sentiment.city : ''}}</text>
      <text class="sentiment-card__source">{{sentiment.sourceIcon}} {{sentiment.source}}</text>
    </view>
  </view>
</view>
```

- [ ] **Step 4: 创建组件 WXSS**

`components/sentiment-card/sentiment-card.wxss`:

```css
.sentiment-card {
  display: flex;
  background: var(--color-surface);
  border-radius: var(--radius-card);
  overflow: hidden;
  box-shadow: var(--shadow-card);
}

.sentiment-card:active {
  opacity: 0.85;
}

/* 左侧语义色条 */
.sentiment-card__bar {
  width: 4px;
  flex-shrink: 0;
  align-self: stretch;
}

.sentiment-card__bar--safety { background: var(--color-safety); }
.sentiment-card__bar--hygiene { background: var(--color-hygiene); }
.sentiment-card__bar--price { background: var(--color-price); }
.sentiment-card__bar--positive { background: var(--color-positive); }

/* 卡片主体 */
.sentiment-card__body {
  flex: 1;
  padding: 14px 14px 14px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

/* 头部：酒店名 + 标签 */
.sentiment-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.sentiment-card__hotel {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-primary);
  line-height: 1.35;
  flex: 1;
  min-width: 0;
}

/* 摘要 */
.sentiment-card__summary {
  font-size: 13px;
  font-weight: 400;
  color: #48484A;
  line-height: 1.45;
}

/* 底栏：时间 + 来源 */
.sentiment-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.sentiment-card__time {
  font-size: 11px;
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}

.sentiment-card__source {
  font-size: 11px;
  color: var(--color-text-tertiary);
  text-align: right;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
```

---

### Task 4: 优化 bottom-sheet 组件

**Files:**
- Modify: `components/bottom-sheet/bottom-sheet.js`
- Modify: `components/bottom-sheet/bottom-sheet.wxss`

- [ ] **Step 1: 添加 title 属性**

替换 `components/bottom-sheet/bottom-sheet.js`:

```js
Component({
  properties: {
    visible: {
      type: Boolean,
      value: false
    },
    title: {
      type: String,
      value: ''
    }
  },

  methods: {
    onClose() {
      this.triggerEvent('close')
    },

    preventScroll() {
      return
    }
  }
})
```

- [ ] **Step 2: 更新遮罩透明度和圆角**

替换 `components/bottom-sheet/bottom-sheet.wxss`:

```css
.bottom-sheet {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: var(--z-overlay);
  pointer-events: none;
}

.bottom-sheet--visible {
  pointer-events: auto;
}

/* 遮罩层 */
.bottom-sheet__overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.3);
  opacity: 0;
  transition: opacity 0.2s ease;
}

.bottom-sheet--visible .bottom-sheet__overlay {
  opacity: 1;
}

/* 内容区 */
.bottom-sheet__content {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: var(--color-surface);
  border-radius: 18px 18px 0 0;
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);
  transform: translateY(100%);
  transition: transform 0.2s cubic-bezier(0.32, 0.72, 0, 1);
}

.bottom-sheet__content--visible {
  transform: translateY(0);
}

/* 拖拽手柄 */
.bottom-sheet__handle {
  display: flex;
  justify-content: center;
  padding: 12px 0 8px;
}

.bottom-sheet__handle-bar {
  width: 36px;
  height: 4px;
  background: var(--color-border);
  border-radius: 2px;
}

/* 面板标题 */
.bottom-sheet__title {
  font-size: 17px;
  font-weight: 600;
  color: var(--color-text-primary);
  text-align: center;
  padding: 0 20px 12px;
}

/* 内容区域 */
.bottom-sheet__body {
  padding: 0 20px 24px;
}
```

---

### Task 5: 更新 empty-state 组件样式

**Files:**
- Modify: `components/empty-state/empty-state.wxss`

- [ ] **Step 1: 对齐新设计系统**

替换 `components/empty-state/empty-state.wxss`:

```css
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 64px 32px;
  text-align: center;
}

/* 圆形图标区域 */
.empty-state__icon {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--color-surface-page);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
}

.empty-state__icon-text {
  font-size: 24px;
  line-height: 1;
}

/* 主标题 */
.empty-state__title {
  font-size: 17px;
  font-weight: 600;
  color: var(--color-text-primary);
  line-height: 1.35;
  margin-bottom: 6px;
}

/* 副标题 */
.empty-state__desc {
  font-size: 13px;
  font-weight: 400;
  color: var(--color-text-secondary);
  line-height: 1.6;
  max-width: 260px;
  margin-bottom: 20px;
}

/* 按钮区域 */
.empty-state__action {
  margin-top: 4px;
}

.empty-state .btn-ghost {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  padding: 8px 16px;
  background: transparent;
  color: var(--color-text-secondary);
  font-size: 13px;
  font-weight: 500;
  border-radius: 8px;
  border: none;
  line-height: 1;
}

.empty-state .btn-ghost:active {
  background: var(--color-border-light);
}
```

---

### Task 6: 重写首页 — 双状态设计

**Files:**
- Rewrite: `pages/index/index.js`
- Rewrite: `pages/index/index.wxml`
- Rewrite: `pages/index/index.wxss`
- Modify: `pages/index/index.json`

- [ ] **Step 1: 更新页面 JSON — 注册组件 + 白色导航栏**

替换 `pages/index/index.json`:

```json
{
  "usingComponents": {
    "sentiment-card": "/components/sentiment-card/sentiment-card",
    "empty-state": "/components/empty-state/empty-state",
    "bottom-sheet": "/components/bottom-sheet/bottom-sheet"
  },
  "navigationBarTitleText": "住了么",
  "navigationBarBackgroundColor": "#FFFFFF",
  "navigationBarTextStyle": "black"
}
```

- [ ] **Step 2: 重写页面 JS — 双状态 + 搜索逻辑迁移**

替换 `pages/index/index.js`:

```js
const api = require('../../utils/api')

const app = getApp()

Page({
  data: {
    // 视图状态
    isSearching: false,

    // 搜索
    searchKeyword: '',
    searchFocused: false,
    hasSearched: false,

    // 首页默认：精选流
    feedList: [],
    lastUpdateTime: '',

    // 首页默认：品牌快捷标签
    hotBrands: [],

    // 搜索结果
    resultList: [],
    totalCount: 0,
    hasMore: false,
    page: 1,
    loading: false,

    // 筛选
    filterCategories: [
      { label: '全部', value: 'all' },
      { label: '负面', value: 'negative' },
      { label: '中性', value: 'neutral' },
      { label: '正面', value: 'positive' }
    ],
    activeCategory: 'all',
    categoryLabel: '类型',

    sortOptions: [
      { label: '综合排序', value: 'default' },
      { label: '热度最高', value: 'influence_desc' },
      { label: '热度最低', value: 'influence_asc' },
      { label: '最近发布', value: 'recent' }
    ],
    activeSort: 'default',
    sortLabel: '排序',
    sortPanelVisible: false,

    selectedRegion: [],
    regionDisplay: '地区',
    categoryPanelVisible: false
  },

  onLoad() {
    this.setData({
      hotBrands: (app.globalData.hotBrands || []).slice(0, 6)
    })
    this._loadFeed()
  },

  onShow() {
    this._updateTime()
  },

  // ========================================
  // 精选流
  // ========================================
  _loadFeed() {
    api.getNegativeSentiments({ page: 1 }).then(data => {
      const items = this._transformFeedItems(data.items || data || [])
      if (items.length > 0) {
        this.setData({ feedList: items })
      }
    }).catch(() => {})
    this._updateTime()
  },

  _transformFeedItems(rawItems) {
    const categoryMap = {
      safety: 'safety', hygiene: 'hygiene', price: 'price', positive: 'positive'
    }
    const labelMap = {
      safety: '安全', hygiene: '卫生', price: '价格', positive: '正面'
    }
    const iconMap = {
      微博: '🐦', 小红书: '📕', 抖音: '🎵', 黑猫投诉: '📱',
      大众点评: '🍽', 携程: '📘', 美团: '🟢', 飞猪: '🐷'
    }

    return (rawItems || []).map((s, i) => {
      const cat = categoryMap[s.sentiment] || 'safety'
      const sourceName = s.source || '公开平台'
      return {
        id: s.hotel_id || s.id || String(i),
        hotelName: s.hotel_name || s.title || '',
        category: cat,
        categoryLabel: s.sentiment_label || labelMap[cat] || cat,
        summary: s.summary || s.title || '',
        source: sourceName,
        sourceIcon: iconMap[sourceName] || '📎',
        publishTime: this._formatTime(s.published_at || s.created_at),
        city: s.city || ''
      }
    })
  },

  _updateTime() {
    const now = new Date()
    const min = now.getMinutes()
    this.setData({ lastUpdateTime: min + '分钟前更新' })
  },

  _formatTime(dateStr) {
    if (!dateStr) return ''
    const now = new Date()
    const d = new Date(dateStr)
    const diff = Math.floor((now - d) / 60000)
    if (diff < 1) return '刚刚'
    if (diff < 60) return diff + '分钟前'
    if (diff < 1440) return Math.floor(diff / 60) + '小时前'
    if (diff < 43200) return Math.floor(diff / 1440) + '天前'
    return (d.getMonth() + 1) + '月' + d.getDate() + '日'
  },

  // ========================================
  // 搜索
  // ========================================
  onSearchFocus() {
    this.setData({ searchFocused: true, isSearching: true, hasSearched: false })
  },

  onSearchInput(e) {
    this.setData({ searchKeyword: e.detail.value })
  },

  onSearchConfirm() {
    const kw = this.data.searchKeyword.trim()
    if (!kw) {
      wx.showToast({ title: '请输入酒店名称或品牌', icon: 'none' })
      return
    }
    this.setData({
      searchFocused: false,
      hasSearched: true,
      page: 1,
      resultList: [],
      totalCount: 0
    })
    this._saveSearchHistory(kw)
    this._performSearch()
  },

  onClearSearch() {
    this.setData({
      searchKeyword: '',
      searchFocused: true,
      hasSearched: false,
      resultList: [],
      totalCount: 0
    })
  },

  onBackToHome() {
    this.setData({
      isSearching: false,
      searchKeyword: '',
      searchFocused: false,
      hasSearched: false,
      resultList: [],
      totalCount: 0,
      activeCategory: 'all',
      categoryLabel: '类型',
      activeSort: 'default',
      sortLabel: '排序',
      selectedRegion: [],
      regionDisplay: '地区'
    })
  },

  // ========================================
  // 品牌快捷入口
  // ========================================
  onTapBrand(e) {
    const brand = e.currentTarget.dataset.brand
    this.setData({
      isSearching: true,
      searchKeyword: brand,
      searchFocused: false,
      hasSearched: true,
      page: 1,
      resultList: [],
      totalCount: 0
    })
    this._saveSearchHistory(brand)
    this._performSearch()
  },

  // ========================================
  // 筛选
  // ========================================
  onToggleCategory() {
    this.setData({ categoryPanelVisible: true, sortPanelVisible: false })
  },

  onSelectCategory(e) {
    const value = e.currentTarget.dataset.value
    const item = this.data.filterCategories.find(c => c.value === value)
    this.setData({
      activeCategory: value,
      categoryLabel: item ? item.label : '类型',
      categoryPanelVisible: false,
      page: 1,
      resultList: []
    })
    this._performSearch()
  },

  onRegionChange(e) {
    const region = e.detail.value || []
    const display = region.filter(Boolean).join(' ') || '地区'
    this.setData({
      selectedRegion: region,
      regionDisplay: display,
      page: 1,
      resultList: []
    })
    this._performSearch()
  },

  onToggleSort() {
    this.setData({ sortPanelVisible: true, categoryPanelVisible: false })
  },

  onSelectSort(e) {
    const value = e.currentTarget.dataset.value
    const option = this.data.sortOptions.find(o => o.value === value)
    this.setData({ activeSort: value, sortLabel: option ? option.label : '排序' })
  },

  onConfirmSort() {
    this.setData({
      sortPanelVisible: false,
      page: 1,
      resultList: []
    })
    this._performSearch()
  },

  onClosePanels() {
    this.setData({
      sortPanelVisible: false,
      categoryPanelVisible: false
    })
  },

  onResetFilter() {
    this.setData({
      activeCategory: 'all',
      categoryLabel: '类型',
      activeSort: 'default',
      sortLabel: '排序',
      selectedRegion: [],
      regionDisplay: '地区',
      page: 1,
      resultList: []
    })
    this._performSearch()
  },

  // ========================================
  // 结果页
  // ========================================
  onTapResult(e) {
    const id = e.detail.id
    if (id) {
      wx.navigateTo({ url: `/pages/detail/detail?id=${id}` })
    }
  },

  onLoadMore() {
    if (!this.data.hasMore || this.data.loading) return
    this.setData({ page: this.data.page + 1 })
    this._performSearch(true)
  },

  // ========================================
  // Footer
  // ========================================
  onTapDisclaimer() {
    wx.showModal({
      title: '免责声明',
      content: '本小程序仅展示公开舆情数据，数据来源于微博、小红书、抖音、新闻媒体、点评网站等公开平台。查询结果仅供参考，不构成任何法律意义上的酒店安全认证或背书。',
      showCancel: false,
      confirmText: '我知道了'
    })
  },

  // ========================================
  // 搜索请求
  // ========================================
  _performSearch(append = false) {
    this.setData({ loading: true })

    const params = {
      keyword: this.data.searchKeyword,
      page: this.data.page,
      category: this.data.activeCategory
    }

    if (this.data.selectedRegion.length > 0) {
      params.city = this.data.selectedRegion[1] || this.data.selectedRegion[0]
      params.province = this.data.selectedRegion[0]
    }

    if (this.data.activeSort !== 'default') {
      params.sort = this.data.activeSort
    }

    api.searchHotels(params)
      .then(data => {
        const newItems = this._transformResultItems(data.hotels || [])
        this.setData({
          loading: false,
          resultList: append
            ? [...this.data.resultList, ...newItems]
            : newItems,
          totalCount: data.total || 0,
          hasMore: data.hasMore || false
        })
      })
      .catch(err => {
        console.error('搜索失败:', err)
        this.setData({ loading: false })
        wx.showToast({ title: err.message || '搜索失败，请重试', icon: 'none' })
      })
  },

  _transformResultItems(hotels) {
    const iconMap = {
      微博: '🐦', 小红书: '📕', 抖音: '🎵', 黑猫投诉: '📱',
      大众点评: '🍽', 携程: '📘', 美团: '🟢', 飞猪: '🐷'
    }

    const items = []
    hotels.forEach(hotel => {
      if (hotel.tags && hotel.tags.length > 0) {
        hotel.tags.forEach(tag => {
          items.push({
            id: hotel.id,
            hotelName: hotel.name,
            category: tag.category || 'safety',
            categoryLabel: tag.label || '舆情',
            summary: hotel.name + ' — ' + (tag.label || '存在舆情记录'),
            source: hotel.source || '公开平台',
            sourceIcon: iconMap[hotel.source] || '📎',
            publishTime: '',
            city: hotel.address ? hotel.address.slice(0, 3) : ''
          })
        })
      } else {
        items.push({
          id: hotel.id,
          hotelName: hotel.name,
          category: 'safety',
          categoryLabel: '舆情',
          summary: hotel.name + ' 共有' + (hotel.violationCount || 0) + '条舆情记录',
          source: hotel.source || '公开平台',
          sourceIcon: iconMap[hotel.source] || '📎',
          publishTime: '',
          city: hotel.address ? hotel.address.slice(0, 3) : ''
        })
      }
    })
    return items
  },

  // ========================================
  // 搜索历史存储
  // ========================================
  _saveSearchHistory(keyword) {
    let searches = wx.getStorageSync('recentSearches') || []
    searches = searches.filter(item => item !== keyword)
    searches.unshift(keyword)
    searches = searches.slice(0, 10)
    wx.setStorageSync('recentSearches', searches)
  }
})
```

- [ ] **Step 3: 重写页面 WXML**

替换 `pages/index/index.wxml`:

```xml
<view class="page">
  <!-- ==========================================
       状态A：默认首页
       ========================================== -->
  <view wx:if="{{!isSearching}}" class="home-view">
    <!-- 搜索框 -->
    <view class="home-search" bind:tap="onSearchFocus">
      <view class="home-search__box">
        <text class="home-search__icon">🔍</text>
        <text class="home-search__placeholder">搜索酒店名称、品牌...</text>
      </view>
    </view>

    <!-- 品牌快捷标签 -->
    <view class="home-brands">
      <text
        wx:for="{{hotBrands}}"
        wx:key="name"
        class="home-brand-tag"
        bind:tap="onTapBrand"
        data-brand="{{item.name}}"
      >{{item.name}}</text>
    </view>

    <!-- 精选流 -->
    <view class="home-feed-header">
      <text class="home-feed-title">最新舆情</text>
      <text class="home-feed-time">{{lastUpdateTime}}</text>
    </view>

    <view class="home-feed">
      <sentiment-card
        wx:for="{{feedList}}"
        wx:key="id"
        sentiment="{{item}}"
        bind:tap="onTapResult"
      />
    </view>

    <!-- Footer -->
    <view class="footer">
      <text class="footer-text">数据来源公开平台 · 仅供参考</text>
      <text class="footer-link" bind:tap="onTapDisclaimer">关于数据来源 & 免责声明</text>
    </view>
  </view>

  <!-- ==========================================
       状态B：搜索界面
       ========================================== -->
  <view wx:else class="search-view">
    <!-- 搜索栏 -->
    <view class="search-bar">
      <text class="search-bar__back" bind:tap="onBackToHome">←</text>
      <view class="search-bar__input-box {{searchFocused ? 'search-bar__input-box--focused' : ''}}">
        <text class="search-bar__icon">🔍</text>
        <input
          class="search-bar__input"
          value="{{searchKeyword}}"
          placeholder="搜索酒店名称、品牌..."
          placeholder-style="color:#AEAEB2;"
          focus="{{true}}"
          bindinput="onSearchInput"
          bindconfirm="onSearchConfirm"
        />
        <text
          wx:if="{{searchKeyword}}"
          class="search-bar__clear"
          bind:tap="onClearSearch"
        >✕</text>
      </view>
    </view>

    <!-- 搜索结果：筛选栏 + 列表 -->
    <block wx:if="{{hasSearched}}">
      <!-- 筛选栏 -->
      <view class="filter-bar">
        <text class="filter-bar__count">{{totalCount}} 条结果</text>
        <view class="filter-bar__chips">
          <text class="filter-chip" bind:tap="onToggleCategory">{{categoryLabel}} ▾</text>
          <picker mode="region" value="{{selectedRegion}}" bindchange="onRegionChange">
            <text class="filter-chip">{{regionDisplay}} ▾</text>
          </picker>
          <text class="filter-chip" bind:tap="onToggleSort">{{sortLabel}} ▾</text>
        </view>
      </view>

      <!-- 加载中 -->
      <view wx:if="{{loading && resultList.length === 0}}" class="loading-state">
        <text class="loading-text">查询中...</text>
      </view>

      <!-- 结果列表 -->
      <view wx:elif="{{resultList.length > 0}}" class="result-list">
        <sentiment-card
          wx:for="{{resultList}}"
          wx:key="id"
          sentiment="{{item}}"
          compact="{{true}}"
          bind:tap="onTapResult"
        />

        <!-- 加载更多 -->
        <view wx:if="{{loading}}" class="loading-more">
          <text class="loading-text">加载更多...</text>
        </view>
        <view wx:elif="{{hasMore}}" class="load-more-btn" bind:tap="onLoadMore">
          <text>加载更多</text>
        </view>
        <view wx:else class="load-more-end">
          <text>已显示全部结果</text>
        </view>
      </view>

      <!-- 无结果空状态 -->
      <view wx:else class="empty-wrap">
        <empty-state
          title="没有找到相关舆情"
          description="换个关键词试试，或尝试搜索酒店品牌名"
        />
        <view class="empty-suggestions">
          <text
            wx:for="{{hotBrands}}"
            wx:key="name"
            class="empty-suggestion-tag"
            bind:tap="onTapBrand"
            data-brand="{{item.name}}"
          >{{item.name}}</text>
        </view>
      </view>
    </block>
  </view>

  <!-- 类型筛选面板 (bottom-sheet) -->
  <bottom-sheet
    visible="{{categoryPanelVisible}}"
    title="选择舆情类型"
    bind:close="onClosePanels"
  >
    <view class="panel-options">
      <view
        wx:for="{{filterCategories}}"
        wx:key="value"
        class="panel-option {{activeCategory === item.value ? 'panel-option--active' : ''}}"
        bind:tap="onSelectCategory"
        data-value="{{item.value}}"
      >
        <text>{{item.label}}</text>
        <text wx:if="{{activeCategory === item.value}}" class="panel-option__check">✓</text>
      </view>
    </view>
  </bottom-sheet>

  <!-- 排序面板 (bottom-sheet) -->
  <bottom-sheet
    visible="{{sortPanelVisible}}"
    title="排序方式"
    bind:close="onClosePanels"
  >
    <view class="panel-options">
      <view
        wx:for="{{sortOptions}}"
        wx:key="value"
        class="panel-option {{activeSort === item.value ? 'panel-option--active' : ''}}"
        bind:tap="onSelectSort"
        data-value="{{item.value}}"
      >
        <text>{{item.label}}</text>
        <text wx:if="{{activeSort === item.value}}" class="panel-option__check">✓</text>
      </view>
    </view>
    <view class="panel-confirm">
      <button class="panel-confirm-btn" bind:tap="onConfirmSort">确定</button>
    </view>
  </bottom-sheet>
</view>
```

- [ ] **Step 4: 重写页面 WXSS**

替换 `pages/index/index.wxss`:

```css
/* ============================================
   首页 — V2 现代极简风格
   ============================================ */

.page {
  min-height: 100vh;
  background: var(--color-surface-page);
}

/* ============================================
   状态A：默认首页
   ============================================ */
.home-view {
  padding-top: 20px;
  display: flex;
  flex-direction: column;
  gap: 0;
}

/* 搜索框 */
.home-search {
  padding: 0 var(--container-padding-x);
}

.home-search__box {
  display: flex;
  align-items: center;
  height: 44px;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  padding: 0 14px;
  gap: 10px;
  box-shadow: var(--shadow-card);
}

.home-search__icon {
  font-size: 16px;
  line-height: 1;
  flex-shrink: 0;
}

.home-search__placeholder {
  flex: 1;
  font-size: 15px;
  color: var(--color-text-tertiary);
}

/* 品牌快捷标签 */
.home-brands {
  padding: 16px var(--container-padding-x) 0;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.home-brand-tag {
  padding: 6px 14px;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 18px;
  font-size: 13px;
  color: var(--color-text-primary);
  line-height: 1.4;
}

.home-brand-tag:active {
  background: var(--color-border-light);
}

/* 精选流 */
.home-feed-header {
  padding: 24px var(--container-padding-x) 12px;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.home-feed-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.home-feed-time {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.home-feed {
  padding: 0 var(--container-padding-x);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* Footer */
.footer {
  text-align: center;
  padding: 32px var(--container-padding-x) 24px;
}

.footer-text {
  display: block;
  font-size: 11px;
  color: var(--color-text-tertiary);
  line-height: 1.6;
  margin-bottom: 6px;
}

.footer-link {
  font-size: 11px;
  color: var(--color-accent);
}

/* ============================================
   状态B：搜索界面
   ============================================ */
.search-view {
  display: flex;
  flex-direction: column;
}

/* 搜索栏 */
.search-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px var(--container-padding-x);
  background: var(--color-surface);
  border-bottom: 0.5px solid var(--color-border);
}

.search-bar__back {
  font-size: 18px;
  color: var(--color-accent);
  padding: 4px;
  flex-shrink: 0;
}

.search-bar__input-box {
  flex: 1;
  display: flex;
  align-items: center;
  height: 38px;
  background: var(--color-surface-page);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  padding: 0 12px;
  gap: 8px;
}

.search-bar__input-box--focused {
  border-color: var(--color-accent);
  background: var(--color-surface);
}

.search-bar__icon {
  font-size: 14px;
  flex-shrink: 0;
}

.search-bar__input {
  flex: 1;
  font-size: 15px;
  color: var(--color-text-primary);
  height: 100%;
}

.search-bar__clear {
  font-size: 14px;
  color: var(--color-text-tertiary);
  padding: 2px;
  flex-shrink: 0;
}

/* 筛选栏 */
.filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px var(--container-padding-x);
  background: var(--color-surface);
  border-bottom: 0.5px solid var(--color-border-light);
}

.filter-bar__count {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.filter-bar__chips {
  display: flex;
  gap: 6px;
}

.filter-chip {
  padding: 5px 10px;
  background: var(--color-surface-page);
  border-radius: 8px;
  font-size: 12px;
  color: var(--color-text-primary);
}

.filter-chip:active {
  opacity: 0.7;
}

/* 结果列表 */
.result-list {
  padding: 8px var(--container-padding-x);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* 加载状态 */
.loading-state {
  padding: 64px 0;
  text-align: center;
}

.loading-text {
  font-size: 13px;
  color: var(--color-text-secondary);
}

.loading-more {
  padding: 20px 0;
  text-align: center;
}

.load-more-btn {
  padding: 14px 0;
  text-align: center;
  font-size: 13px;
  color: var(--color-accent);
  font-weight: 500;
}

.load-more-end {
  padding: 14px 0;
  text-align: center;
  font-size: 12px;
  color: var(--color-text-tertiary);
}

/* 空状态 */
.empty-wrap {
  padding-top: 20px;
}

.empty-suggestions {
  display: flex;
  justify-content: center;
  gap: 8px;
  padding: 0 var(--container-padding-x);
  flex-wrap: wrap;
}

.empty-suggestion-tag {
  padding: 5px 12px;
  background: var(--color-surface-page);
  border-radius: 14px;
  font-size: 12px;
  color: var(--color-text-primary);
}

.empty-suggestion-tag:active {
  background: var(--color-border);
}

/* ============================================
   Panel 选项（类型筛选 / 排序共用）
   ============================================ */
.panel-options {
  display: flex;
  flex-direction: column;
}

.panel-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 0;
  font-size: 15px;
  color: var(--color-text-primary);
  border-bottom: 0.5px solid var(--color-border-light);
}

.panel-option--active {
  color: var(--color-accent);
}

.panel-option__check {
  font-size: 16px;
  color: var(--color-accent);
}

.panel-confirm {
  padding-top: 16px;
}

.panel-confirm-btn {
  width: 100%;
  height: 48px;
  background: var(--color-accent);
  color: #FFFFFF;
  font-size: 15px;
  font-weight: 600;
  border-radius: var(--radius-card);
  border: none;
  line-height: 48px;
  text-align: center;
}

.panel-confirm-btn:active {
  background: var(--color-accent-hover);
}
```

---

### Task 7: 重写详情页

**Files:**
- Rewrite: `pages/detail/detail.js`
- Rewrite: `pages/detail/detail.wxml`
- Rewrite: `pages/detail/detail.wxss`
- Modify: `pages/detail/detail.json`

- [ ] **Step 1: 更新页面 JSON — 注册组件 + 白色导航栏**

替换 `pages/detail/detail.json`:

```json
{
  "usingComponents": {
    "empty-state": "/components/empty-state/empty-state"
  },
  "navigationBarTitleText": "舆情详情",
  "navigationBarBackgroundColor": "#FFFFFF",
  "navigationBarTextStyle": "black"
}
```

- [ ] **Step 2: 重写页面 JS**

替换 `pages/detail/detail.js`:

```js
const api = require('../../utils/api')

Page({
  data: {
    hotelId: '',
    hotel: { name: '', address: '', brand: '' },
    stats: { negative: 0, neutral: 0, positive: 0 },
    timeline: [],
    isFollowed: false,
    loading: true
  },

  onLoad(options) {
    const id = options.id || ''
    this.setData({ hotelId: id })
    this._loadDetail(id)
  },

  onShareAppMessage() {
    const { hotel, stats } = this.data
    return {
      title: `${hotel.name} — ${stats.negative}条负面 · ${stats.neutral}条中性 · ${stats.positive}条正面`,
      path: `/pages/detail/detail?id=${this.data.hotelId}`
    }
  },

  onFollow() {
    const isFollowed = !this.data.isFollowed
    this.setData({ isFollowed })
    // 持久化关注列表
    let followed = wx.getStorageSync('followedHotels') || []
    if (isFollowed) {
      followed.push(this.data.hotelId)
    } else {
      followed = followed.filter(id => id !== this.data.hotelId)
    }
    wx.setStorageSync('followedHotels', [...new Set(followed)])
    wx.showToast({
      title: isFollowed ? '已关注' : '已取消关注',
      icon: 'none',
      duration: 1500
    })
  },

  onOpenSource(e) {
    const url = e.currentTarget.dataset.url
    if (url) {
      wx.showModal({
        title: '外部链接',
        content: '即将打开舆情来源页面',
        confirmText: '打开',
        success: (res) => {
          if (res.confirm) {
            wx.setClipboardData({
              data: url,
              success: () => {
                wx.showToast({ title: '链接已复制', icon: 'none' })
              }
            })
          }
        }
      })
    }
  },

  _loadDetail(id) {
    wx.showLoading({ title: '加载中...' })

    api.getHotelDetail(id)
      .then(data => {
        wx.hideLoading()
        const catMap = { negative: 'safety', neutral: 'price', positive: 'positive' }
        const labelMap = { negative: '负面', neutral: '中性', positive: '正面' }
        const iconMap = {
          微博: '🐦', 小红书: '📕', 抖音: '🎵', 黑猫投诉: '📱',
          大众点评: '🍽', 携程: '📘', 美团: '🟢', 飞猪: '🐷'
        }

        const timeline = (data.sentiments || []).map(s => ({
          id: s.id,
          date: s.publishedAt || '',
          category: catMap[s.sentiment] || 'safety',
          categoryLabel: labelMap[s.sentiment] || s.sentiment,
          summary: s.summary || s.title || '',
          source: s.source || '公开平台',
          sourceIcon: iconMap[s.source] || '📎',
          sourceUrl: s.sourceUrl || '',
          author: s.author || '',
          influence: s.influence || 0
        }))

        // 从 data.hotel 提取地区信息
        const city = data.hotel.address ? data.hotel.address.slice(0, 3) : ''

        this.setData({
          loading: false,
          hotel: {
            ...data.hotel,
            city: city,
            brand: data.hotel.brand || ''
          },
          stats: data.sentimentCounts || { negative: 0, neutral: 0, positive: 0 },
          timeline
        })

        // 检查是否已关注
        const followed = wx.getStorageSync('followedHotels') || []
        if (followed.includes(id)) {
          this.setData({ isFollowed: true })
        }
      })
      .catch(err => {
        wx.hideLoading()
        console.error('加载详情失败:', err)
        this.setData({ loading: false })
        wx.showToast({ title: err.message || '加载失败', icon: 'none' })
      })
  }
})
```

- [ ] **Step 3: 重写页面 WXML**

替换 `pages/detail/detail.wxml`:

```xml
<view class="page">
  <block wx:if="{{!loading && hotel.name}}">
    <!-- 酒店信息 -->
    <view class="hotel-info">
      <text class="hotel-info__name">{{hotel.name}}</text>
      <view class="hotel-info__tags">
        <text wx:if="{{hotel.brand}}" class="hotel-info__tag">{{hotel.brand}}</text>
        <text wx:if="{{hotel.city}}" class="hotel-info__tag">{{hotel.city}}</text>
      </view>
      <text wx:if="{{hotel.address}}" class="hotel-info__address">📍 {{hotel.address}}</text>
    </view>

    <!-- 统计 -->
    <view class="stats-bar">
      <view class="stat-item">
        <text class="stat-item__num stat-item__num--negative">{{stats.negative}}</text>
        <text class="stat-item__label">负面</text>
      </view>
      <view class="stat-item">
        <text class="stat-item__num stat-item__num--neutral">{{stats.neutral}}</text>
        <text class="stat-item__label">中性</text>
      </view>
      <view class="stat-item">
        <text class="stat-item__num stat-item__num--positive">{{stats.positive}}</text>
        <text class="stat-item__label">正面</text>
      </view>
    </view>

    <!-- 时间线 -->
    <view class="timeline-section">
      <view wx:for="{{timeline}}" wx:key="id" class="timeline-item">
        <view class="timeline-node">
          <view class="timeline-dot timeline-dot--{{item.category}}"></view>
          <view
            wx:if="{{index < timeline.length - 1}}"
            class="timeline-line"
          ></view>
        </view>
        <view class="timeline-content">
          <view class="timeline-content__header">
            <text class="timeline-date">{{item.date}}</text>
            <text class="tag tag-{{item.category}}">{{item.categoryLabel}}</text>
          </view>
          <text class="timeline-summary">{{item.summary}}</text>
          <view class="timeline-meta">
            <text>{{item.sourceIcon}} {{item.source}}</text>
            <text wx:if="{{item.influence > 0}}">影响力 {{item.influence >= 1000 ? (item.influence >= 10000 ? (item.influence / 10000).toFixed(1) + 'w' : (item.influence / 1000).toFixed(1) + 'k') : item.influence}}</text>
          </view>
          <view
            wx:if="{{item.sourceUrl}}"
            class="timeline-link"
            bind:tap="onOpenSource"
            data-url="{{item.sourceUrl}}"
          >
            <text>查看原文 →</text>
          </view>
        </view>
      </view>

      <!-- 无舆情记录 -->
      <view wx:if="{{timeline.length === 0}}">
        <empty-state
          title="暂无舆情记录"
          description="此结果仅反映公开舆情数据，不代表酒店无风险"
        />
      </view>
    </view>

    <!-- 底部占位 -->
    <view class="bottom-placeholder"></view>

    <!-- 底部固定栏 -->
    <view class="bottom-bar safe-area-bottom">
      <button class="bottom-bar__follow {{isFollowed ? 'bottom-bar__follow--active' : ''}}" bind:tap="onFollow">
        {{isFollowed ? '★ 已关注' : '☆ 关注'}}
      </button>
      <button class="bottom-bar__share" open-type="share">
        ↗ 分享
      </button>
    </view>
  </block>

  <!-- 加载失败空状态 -->
  <empty-state
    wx:if="{{!loading && !hotel.name}}"
    title="加载失败"
    description="请返回重试"
  />
</view>
```

- [ ] **Step 4: 重写页面 WXSS**

替换 `pages/detail/detail.wxss`:

```css
/* ============================================
   详情页 — V2 现代极简风格
   ============================================ */

.page {
  min-height: 100vh;
  background: var(--color-surface-page);
  padding-bottom: 96px;
}

/* ============================================
   酒店信息
   ============================================ */
.hotel-info {
  padding: 20px var(--container-padding-x) 16px;
  background: var(--color-surface);
  border-bottom: 0.5px solid var(--color-border-light);
}

.hotel-info__name {
  display: block;
  font-size: 22px;
  font-weight: 600;
  color: var(--color-text-primary);
  line-height: 1.3;
}

.hotel-info__tags {
  display: flex;
  gap: 6px;
  margin-top: 8px;
}

.hotel-info__tag {
  display: inline-block;
  padding: 3px 10px;
  background: var(--color-surface-page);
  border-radius: var(--radius-tag);
  font-size: 11px;
  color: var(--color-text-primary);
}

.hotel-info__address {
  display: block;
  font-size: 12px;
  color: var(--color-text-tertiary);
  margin-top: 6px;
}

/* ============================================
   统计栏
   ============================================ */
.stats-bar {
  display: flex;
  padding: 12px var(--container-padding-x);
  background: var(--color-surface);
  border-bottom: 0.5px solid var(--color-border-light);
}

.stat-item {
  flex: 1;
  text-align: center;
  padding: 8px 0;
}

.stat-item + .stat-item {
  border-left: 1px solid var(--color-border-light);
}

.stat-item__num {
  font-size: 24px;
  font-weight: 600;
  line-height: 1.2;
}

.stat-item__num--negative { color: var(--color-safety); }
.stat-item__num--neutral { color: var(--color-price); }
.stat-item__num--positive { color: var(--color-positive); }

.stat-item__label {
  display: block;
  font-size: 11px;
  color: var(--color-text-secondary);
  margin-top: 2px;
}

/* ============================================
   时间线
   ============================================ */
.timeline-section {
  padding: 20px var(--container-padding-x);
}

.timeline-item {
  display: flex;
  gap: 14px;
}

/* 时间线节点 */
.timeline-node {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 10px;
  flex-shrink: 0;
}

.timeline-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
  margin-top: 4px;
  border: 2px solid transparent;
}

.timeline-dot--safety { background: var(--color-safety); border-color: var(--color-safety-light); }
.timeline-dot--hygiene { background: var(--color-hygiene); border-color: var(--color-hygiene-light); }
.timeline-dot--price { background: var(--color-price); border-color: var(--color-price-light); }
.timeline-dot--positive { background: var(--color-positive); border-color: var(--color-positive-light); }

.timeline-line {
  width: 1.5px;
  flex: 1;
  background: var(--color-border);
  margin-top: 6px;
  min-height: 20px;
}

/* 时间线内容 */
.timeline-content {
  flex: 1;
  padding-bottom: 20px;
  min-width: 0;
}

.timeline-content__header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.timeline-date {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.timeline-summary {
  display: block;
  font-size: 14px;
  color: var(--color-text-primary);
  line-height: 1.5;
  margin-bottom: 6px;
}

.timeline-meta {
  display: flex;
  gap: 12px;
  font-size: 11px;
  color: var(--color-text-tertiary);
}

.timeline-link {
  margin-top: 6px;
  font-size: 11px;
  color: var(--color-accent);
  padding: 4px 0;
}

/* ============================================
   底部固定栏
   ============================================ */
.bottom-placeholder {
  height: 80px;
}

.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  gap: 12px;
  padding: 12px var(--container-padding-x);
  padding-bottom: calc(12px + constant(safe-area-inset-bottom));
  padding-bottom: calc(12px + env(safe-area-inset-bottom));
  background: var(--color-surface);
  border-top: 0.5px solid var(--color-border-light);
}

.bottom-bar__follow {
  flex: 1;
  height: 48px;
  background: var(--color-surface);
  color: var(--color-text-primary);
  font-size: 15px;
  font-weight: 500;
  border-radius: var(--radius-card);
  border: 1px solid var(--color-border);
  line-height: 48px;
  text-align: center;
}

.bottom-bar__follow:active {
  background: var(--color-border-light);
}

.bottom-bar__follow--active {
  color: var(--color-accent);
  border-color: var(--color-accent);
}

.bottom-bar__share {
  flex: 1;
  height: 48px;
  background: var(--color-accent);
  color: #FFFFFF;
  font-size: 15px;
  font-weight: 600;
  border-radius: var(--radius-card);
  border: none;
  line-height: 48px;
  text-align: center;
}

.bottom-bar__share:active {
  background: var(--color-accent-hover);
}
```

---

### Task 8: 清理旧文件

**Files:**
- Modify: `app.json` (已在 Task 2 中移除 search 注册)
- Delete references to unused components (保留源文件不删除，仅解除引用)

- [ ] **Step 1: 确认 app.json 已移除 search 页注册**

检查 `app.json` 的 `pages` 数组只包含 `pages/index/index` 和 `pages/detail/detail`。

- [ ] **Step 2: 添加 .gitignore 规则**

在项目根目录的 `.gitignore` 中添加（如果不存在则创建）：

```
.superpowers/
```

---

### Task 9: 验证

- [ ] **Step 1: 在微信开发者工具中打开项目**

确保 `app.json` 中的页面配置正确，编译无报错。

- [ ] **Step 2: 测试首页默认状态**

验证：搜索框 + 品牌快捷标签 + 精选流卡片正常展示，点击品牌标签跳转搜索。

- [ ] **Step 3: 测试搜索功能**

验证：点击搜索框进入搜索状态，输入关键词搜索，结果卡片展示四维信息（色条/摘要/时间/来源），筛选栏（类型/地区/排序）可用。

- [ ] **Step 4: 测试详情页**

验证：从搜索结果点击进入详情页，酒店信息 + 统计数字 + 时间线正常展示，关注/分享按钮可用。

- [ ] **Step 5: 测试空状态**

验证：搜索无结果时 empty-state 组件正常展示推荐搜索词，详情页无数据时展示空状态。

- [ ] **Step 6: 测试底部弹出面板**

验证：类型筛选和排序面板的 bottom-sheet 正常弹出和关闭。

---

## Spec 覆盖自检

| 规格要求 | 对应任务 |
|---|---|
| 两页架构（首页双状态 + 详情页） | Task 6, 7 |
| 首页默认：搜索框 + 品牌标签 + 精选流 | Task 6, Step 2-3 |
| 首页搜索：筛选栏 + 卡片流 | Task 6, Step 2-3 |
| 卡片：左4px色条 + 四维信息 | Task 3 |
| 详情页：酒店信息 + 统计 + 时间线 | Task 7, Step 2-3 |
| 新配色系统 | Task 1 |
| 字体/间距/圆角 | Task 1 |
| 白色导航栏 | Task 2, Step 2 |
| sentiment-card 组件 | Task 3 |
| bottom-sheet 优化 | Task 4 |
| empty-state 统一使用 | Task 5, 6, 7 |
| 移除 search 页 | Task 2 (app.json), Task 8 |
| 搜索历史迁移 | Task 6, Step 2 (_saveSearchHistory) |
| app.js hotBrands | Task 2, Step 3 |
