# Location Filter & Auto-Location — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add progressive location filtering to the hotel watchdog mini program — fuzzy city detection (zero friction) with optional precise GPS upgrade, distance display in results, and city selector UI.

**Architecture:** New `utils/location.js` module wraps WeChat location APIs with graceful degradation. Backend resolves coordinates to city names via a new `/api/v1/miniapp/location/resolve` endpoint. `app.js` fetches fuzzy location on launch; pages consume `globalData.currentCity` and `globalData.currentLocation`. Distance display uses backend-returned `distance` field, with client-side Haversine as fallback.

**Tech Stack:** WeChat mini program (native), wx.getFuzzyLocation, wx.getLocation, Haversine formula

---

### Task 1: Create `utils/location.js` — Location Utility Module

**Files:**
- Create: `utils/location.js`

- [ ] **Step 1: Write the complete module**

```javascript
/**
 * 定位工具模块
 *
 * 混合渐进式定位策略:
 *   1. getFuzzyCity() — 模糊定位，调用 wx.getFuzzyLocation，低授权门槛
 *   2. requestPrecise() — 精确定位，调用 wx.getLocation，需显式授权
 *   3. calcDistance() / formatDistance() — 距离计算与展示
 *
 * 注意: getFuzzyLocation 仅返回坐标，城市名需通过后端逆地理接口解析。
 */

// ========================================
// 距离计算（Haversine 公式）
// ========================================

function toRad(deg) {
  return deg * Math.PI / 180
}

/**
 * 计算两点间距离 (km)
 */
function calcDistance(lat1, lng1, lat2, lng2) {
  if (lat1 == null || lng1 == null || lat2 == null || lng2 == null) return null
  var R = 6371
  var dLat = toRad(lat2 - lat1)
  var dLng = toRad(lng2 - lng1)
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2)
  var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

/**
 * 格式化距离文本
 */
function formatDistance(km) {
  if (km == null || isNaN(km)) return ''
  if (km < 1) return '<1km'
  if (km < 10) return km.toFixed(1) + 'km'
  return Math.round(km) + 'km'
}

// ========================================
// 模糊定位（零授权 or 低授权门槛）
// ========================================

/**
 * 获取模糊城市位置
 * 调用 wx.getFuzzyLocation 获取大致坐标，
 * 再通过后端逆地理接口解析为城市名。
 *
 * 返回: Promise<{lat, lng, city, province}>
 * 失败: Promise.reject(err)
 */
function getFuzzyCity() {
  return new Promise(function (resolve, reject) {
    wx.getFuzzyLocation({
      type: 'wgs84',
      success: function (res) {
        var api = require('./api')
        api.resolveLocation(res.latitude, res.longitude)
          .then(function (geoData) {
            resolve({
              lat: res.latitude,
              lng: res.longitude,
              city: geoData.city || '',
              province: geoData.province || ''
            })
          })
          .catch(function () {
            // 逆地理失败时仍返回坐标，城市名由调用方兜底
            resolve({
              lat: res.latitude,
              lng: res.longitude,
              city: '',
              province: ''
            })
          })
      },
      fail: function (err) {
        reject(err)
      }
    })
  })
}

// ========================================
// 精确定位（需显式授权）
// ========================================

/**
 * 请求精确定位
 * 调用 wx.getLocation，需 scope.userLocation 授权。
 * 成功后通过后端逆地理接口解析城市名。
 *
 * 返回: Promise<{lat, lng, city, province}>
 * 失败: Promise.reject(err)
 */
function requestPreciseLocation() {
  return new Promise(function (resolve, reject) {
    wx.getLocation({
      type: 'gcj02',
      success: function (res) {
        var api = require('./api')
        api.resolveLocation(res.latitude, res.longitude)
          .then(function (geoData) {
            resolve({
              lat: res.latitude,
              lng: res.longitude,
              city: geoData.city || '',
              province: geoData.province || ''
            })
          })
          .catch(function () {
            resolve({
              lat: res.latitude,
              lng: res.longitude,
              city: '',
              province: ''
            })
          })
      },
      fail: function (err) {
        reject(err)
      }
    })
  })
}

module.exports = {
  calcDistance: calcDistance,
  formatDistance: formatDistance,
  getFuzzyCity: getFuzzyCity,
  requestPreciseLocation: requestPreciseLocation
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/liuyaguang/hotel-watchdog && git add utils/location.js && git commit -m "feat: add location utility module"
```

---

### Task 2: Extend `utils/api.js` — Add resolveLocation + Extend searchHotels

**Files:**
- Modify: `utils/api.js:127-135`

- [ ] **Step 1: Add `resolveLocation` function**

Add this function in the exports section (before `module.exports`). Insert after the `checkServiceHealth` function (after line 125):

```javascript
// ========================================
// 位置逆地理编码
// GET /api/v1/miniapp/location/resolve
// ========================================
function resolveLocation(lat, lng) {
  return request('/api/v1/miniapp/location/resolve' + buildQuery({ lat: lat, lng: lng }))
}
```

- [ ] **Step 2: Extend `searchHotels` to pass lat/lng**

Modify the `searchHotels` function (lines 83-95) to accept and pass through `lat`/`lng`:

Replace the existing function body (keep signature) — change the query construction inside:

```javascript
function searchHotels(params) {
  params = params || {}
  var query = {
    keyword: params.keyword || '',
    city: params.city || '',
    sentiment: params.category || '',
    sort: params.sort || 'default',
    page: params.page || 1,
    page_size: 15,
    lat: params.lat || '',
    lng: params.lng || ''
  }
  return request('/api/v1/miniapp/hotels/search' + buildQuery(query))
}
```

- [ ] **Step 3: Add `resolveLocation` to module exports**

Modify the `module.exports` block (line 127-135) to include `resolveLocation`:

```javascript
module.exports = {
  getBaseUrl: getBaseUrl,
  searchHotels: searchHotels,
  getHotelDetail: getHotelDetail,
  getFeed: getFeed,
  getNegativeSentiments: getNegativeSentiments,
  getMiniappConfig: getMiniappConfig,
  checkServiceHealth: checkServiceHealth,
  resolveLocation: resolveLocation
}
```

- [ ] **Step 4: Commit**

```bash
cd /Users/liuyaguang/hotel-watchdog && git add utils/api.js && git commit -m "feat: add resolveLocation API + extend searchHotels with lat/lng params"
```

---

### Task 3: Modify `app.js` — Startup Location + GlobalData

**Files:**
- Modify: `app.js`

- [ ] **Step 1: Add location fields to `globalData`**

In the `onLaunch` method, after the call to `this._loadRemoteConfig()`, add fuzzy location fetch. Also add `currentCity` and `currentLocation` to `globalData`.

Replace `app.js` entirely:

```javascript
App({
  onLaunch() {
    const systemInfo = wx.getSystemInfoSync()
    this.globalData.systemInfo = systemInfo
    // 从后台加载配置（品牌、城市列表等）
    this._loadRemoteConfig()
    // 静默获取模糊位置
    this._loadFuzzyLocation()
  },

  _loadRemoteConfig() {
    const api = require('./utils/api')
    api.getMiniappConfig().then(config => {
      if (config) {
        const brands = (config.hot_brands || []).map(b => ({ name: b }))
        const cities = (config.hot_cities || []).map((c, i) => ({ name: c, id: 'city_' + i }))
        if (brands.length > 0) {
          this.globalData.hotBrands = brands
        }
        if (cities.length > 0) {
          this.globalData.hotCities = cities
        }
        if (config.sentiment_categories) {
          const cats = {}
          for (const key in config.sentiment_categories) {
            const item = config.sentiment_categories[key]
            cats[key] = { label: item.label, color: item.color }
          }
          this.globalData.sentimentCategories = cats
        }
      }
    }).catch(() => {
      // 保留默认值，加载失败不影响使用
    })
  },

  _loadFuzzyLocation() {
    const location = require('./utils/location')
    location.getFuzzyCity()
      .then(data => {
        if (data.city) {
          this.globalData.currentCity = data.city
        }
        if (data.lat && data.lng) {
          this.globalData.currentLocation = {
            lat: data.lat,
            lng: data.lng,
            city: data.city || '',
            province: data.province || '',
            precise: false
          }
        }
      })
      .catch(() => {
        // 模糊定位失败，不影响使用，用户可手动选城市
      })
  },

  globalData: {
    systemInfo: null,
    apiBaseUrl: 'http://127.0.0.1:8080',
    currentCity: null,
    currentLocation: null,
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

- [ ] **Step 2: Commit**

```bash
cd /Users/liuyaguang/hotel-watchdog && git add app.js && git commit -m "feat: add startup fuzzy location to app globalData"
```

---

### Task 4: Modify `pages/index/index.js` — Location State, City Selector, Distance in Cards

**Files:**
- Modify: `pages/index/index.js`

- [ ] **Step 1: Rewrite the complete `pages/index/index.js`**

```javascript
const api = require('../../utils/api')
const location = require('../../utils/location')

const app = getApp()

Page({
  data: {
    // 搜索
    searchKeyword: '',
    searchFocused: false,
    inputFocus: false,
    hasSearched: false,

    // 位置
    currentCity: '',
    currentLocation: null,
    hasPreciseLocation: false,
    citySelectorVisible: false,
    allCities: [],
    filteredCities: [],
    citySearchKeyword: '',

    // 快捷入口
    hotBrands: [],
    hotCities: [],
    recentSearches: [],

    // 情感筛选
    filterCategories: [
      { label: '全部', value: 'all' },
      { label: '负面', value: 'negative' },
      { label: '中性', value: 'neutral' },
      { label: '正面', value: 'positive' }
    ],
    activeCategory: 'all',

    // 城市快捷搜索
    searchCity: '',

    // 搜索结果
    resultList: [],
    totalCount: 0,
    hasMore: false,
    page: 1,
    loading: false,

    // 排序
    sortOptions: [
      { label: '综合排序', value: 'default' },
      { label: '热度最高', value: 'influence_desc' },
      { label: '热度最低', value: 'influence_asc' },
      { label: '最近发布', value: 'recent' }
    ],
    activeSort: 'default',
    sortLabel: '综合排序',
    sortPanelVisible: false,
  },

  onLoad() {
    // 同步 globalData 中的位置信息
    const loc = app.globalData.currentLocation
    const city = app.globalData.currentCity || ''
    this.setData({
      hotBrands: (app.globalData.hotBrands || []).slice(0, 8),
      hotCities: (app.globalData.hotCities || []).slice(0, 8),
      recentSearches: wx.getStorageSync('recentSearches') || [],
      currentCity: city,
      currentLocation: loc,
      hasPreciseLocation: loc && loc.precise
    })
    // 构建城市选择器列表
    this._buildCityList()
  },

  onShow() {
    const recent = wx.getStorageSync('recentSearches') || []
    if (recent.length !== this.data.recentSearches.length ||
        recent.some((v, i) => v !== this.data.recentSearches[i])) {
      this.setData({ recentSearches: recent })
    }
    // 同步可能已在其他页面更新的位置
    const loc = app.globalData.currentLocation
    const city = app.globalData.currentCity || ''
    if (city !== this.data.currentCity ||
        (loc && loc.precise) !== this.data.hasPreciseLocation) {
      this.setData({
        currentCity: city,
        currentLocation: loc,
        hasPreciseLocation: loc && loc.precise
      })
    }
  },

  _buildCityList() {
    var cities = (app.globalData.hotCities || []).map(function (c) {
      return { name: c.name, selected: false }
    })
    // 标记当前城市
    if (this.data.currentCity) {
      cities.forEach(function (c) {
        if (c.name === this.data.currentCity) {
          c.selected = true
        }
      }.bind(this))
    }
    this.setData({ allCities: cities, filteredCities: cities })
  },

  // ========================================
  // 位置
  // ========================================
  onOpenCitySelector() {
    this.setData({
      citySelectorVisible: true,
      filteredCities: this.data.allCities,
      citySearchKeyword: ''
    })
  },

  onCloseCitySelector() {
    this.setData({ citySelectorVisible: false })
  },

  onCitySearchInput(e) {
    var keyword = e.detail.value.trim()
    var filtered = this.data.allCities
    if (keyword) {
      filtered = this.data.allCities.filter(function (c) {
        return c.name.indexOf(keyword) !== -1
      })
    }
    this.setData({ citySearchKeyword: keyword, filteredCities: filtered })
  },

  onSelectCity(e) {
    var city = e.currentTarget.dataset.city
    this.setData({
      currentCity: city,
      searchCity: city,
      citySelectorVisible: false,
      hasSearched: true,
      page: 1,
      resultList: [],
      totalCount: 0
    })
    // 更新 globalData
    app.globalData.currentCity = city
    this._buildCityList()
    this._performSearch()
  },

  onRequestPreciseLocation() {
    var that = this
    location.requestPreciseLocation()
      .then(function (data) {
        var loc = {
          lat: data.lat,
          lng: data.lng,
          city: data.city || '',
          province: data.province || '',
          precise: true
        }
        app.globalData.currentLocation = loc
        if (data.city) {
          app.globalData.currentCity = data.city
        }
        that.setData({
          currentLocation: loc,
          hasPreciseLocation: true,
          currentCity: data.city || that.data.currentCity,
          citySelectorVisible: false,
          hasSearched: true,
          page: 1,
          resultList: [],
          totalCount: 0
        })
        that._buildCityList()
        that._performSearch()
      })
      .catch(function (err) {
        if (err.errMsg && err.errMsg.indexOf('auth deny') !== -1) {
          wx.showToast({ title: '需要位置权限才能使用距离功能，请在设置中开启', icon: 'none', duration: 2500 })
        } else {
          wx.showToast({ title: '获取位置失败，请重试', icon: 'none' })
        }
      })
  },

  onClearCityFilter() {
    this.setData({
      currentCity: '',
      searchCity: '',
      hasSearched: true,
      page: 1,
      resultList: [],
      totalCount: 0
    })
    app.globalData.currentCity = ''
    this._performSearch()
  },

  // ========================================
  // 搜索
  // ========================================
  onSearchInput(e) {
    this.setData({ searchKeyword: e.detail.value })
  },

  onSearchConfirm() {
    const kw = this.data.searchKeyword.trim()
    if (!kw) {
      wx.showToast({ title: '请输入酒店名称或品牌', icon: 'none' })
      return
    }
    this._saveSearchHistory(kw)
    this.setData({
      hasSearched: true,
      page: 1,
      resultList: [],
      totalCount: 0
    })
    this._performSearch()
  },

  onInputFocus() {
    this.setData({ searchFocused: true })
  },

  onInputBlur() {
    this.setData({ searchFocused: false })
  },

  onClearSearch() {
    this.setData({
      searchKeyword: '',
      hasSearched: false,
      resultList: [],
      totalCount: 0,
      inputFocus: true,
      activeCategory: 'all'
    })
  },

  // ========================================
  // 情感筛选
  // ========================================
  onSelectCategory(e) {
    const value = e.currentTarget.dataset.value
    this.setData({
      activeCategory: value,
      hasSearched: true,
      page: 1,
      resultList: [],
      totalCount: 0
    })
    this._performSearch()
  },

  // ========================================
  // 品牌 / 城市快捷入口
  // ========================================
  onTapBrand(e) {
    const brand = e.currentTarget.dataset.brand
    this.setData({
      searchKeyword: brand,
      hasSearched: true,
      page: 1,
      resultList: [],
      totalCount: 0
    })
    this._saveSearchHistory(brand)
    this._performSearch()
  },

  onTapCity(e) {
    const city = e.currentTarget.dataset.city
    this.setData({
      searchKeyword: '',
      searchCity: city,
      currentCity: city,
      hasSearched: true,
      page: 1,
      resultList: [],
      totalCount: 0
    })
    app.globalData.currentCity = city
    this._performSearch()
  },

  // ========================================
  // 最近搜索
  // ========================================
  onTapRecent(e) {
    const keyword = e.currentTarget.dataset.keyword
    this.setData({
      searchKeyword: keyword,
      hasSearched: true,
      page: 1,
      resultList: [],
      totalCount: 0
    })
    this._performSearch()
  },

  onClearHistory() {
    wx.removeStorageSync('recentSearches')
    this.setData({ recentSearches: [] })
  },

  // ========================================
  // 排序
  // ========================================
  onToggleSort() {
    this.setData({ sortPanelVisible: true })
  },

  onSelectSort(e) {
    const value = e.currentTarget.dataset.value
    const option = this.data.sortOptions.find(o => o.value === value)
    this.setData({
      activeSort: value,
      sortLabel: option ? option.label : '排序',
      sortPanelVisible: false,
      page: 1,
      resultList: []
    })
    this._performSearch()
  },

  onClosePanels() {
    this.setData({ sortPanelVisible: false })
  },

  // ========================================
  // 结果页
  // ========================================
  onTapResult(e) {
    const id = e.currentTarget.dataset.id
    if (id) {
      wx.navigateTo({ url: '/pages/detail/detail?id=' + id })
    }
  },

  onLoadMore() {
    if (!this.data.hasMore || this.data.loading) return
    this.setData({ page: this.data.page + 1 })
    this._performSearch(true)
  },

  // ========================================
  // 搜索请求
  // ========================================
  _performSearch(append) {
    if (append === undefined) append = false
    this.setData({ loading: true })

    const params = {
      keyword: this.data.searchKeyword,
      page: this.data.page
    }

    if (this.data.searchCity) {
      params.city = this.data.searchCity
    }

    if (this.data.activeCategory && this.data.activeCategory !== 'all') {
      params.category = this.data.activeCategory
    }

    if (this.data.activeSort !== 'default') {
      params.sort = this.data.activeSort
    }

    // 传入精确定位坐标
    if (this.data.currentLocation && this.data.currentLocation.lat != null) {
      params.lat = this.data.currentLocation.lat
      params.lng = this.data.currentLocation.lng
    }

    api.searchHotels(params)
      .then(data => {
        const newItems = this._transformResultItems(data.items || [])
        this.setData({
          loading: false,
          resultList: append
            ? this.data.resultList.concat(newItems)
            : newItems,
          totalCount: data.total || (data.meta ? data.meta.total : 0) || 0,
          hasMore: data.has_more || (data.meta ? data.meta.has_more : false) || false
        })
      })
      .catch(err => {
        console.error('搜索失败:', err)
        this.setData({ loading: false })
        wx.showToast({ title: err.message || '搜索失败，请重试', icon: 'none' })
      })
  },

  _transformResultItems(hotels) {
    const tagClassMap = { '安全': 'tag-safety', '卫生': 'tag-hygiene', '价格': 'tag-price', '正面': 'tag-positive' }
    var self = this
    return (hotels || []).map(function (hotel) {
      var item = {
        id: hotel.id,
        name: hotel.name,
        brand: hotel.brand,
        city: hotel.city,
        sentiment_tags: (hotel.sentiment_tags || []).map(function (t) {
          return { label: t, cls: tagClassMap[t] || 'tag-default' }
        }),
        sentiment_count: hotel.sentiment_count || 0,
        distance: null,
        distanceText: ''
      }
      // 设置距离
      if (hotel.distance != null) {
        item.distance = hotel.distance
        item.distanceText = location.formatDistance(hotel.distance)
      } else if (self.data.currentLocation && hotel.lat != null && hotel.lng != null) {
        var dist = location.calcDistance(
          self.data.currentLocation.lat,
          self.data.currentLocation.lng,
          hotel.lat,
          hotel.lng
        )
        if (dist != null) {
          item.distance = dist
          item.distanceText = location.formatDistance(dist)
        }
      }
      return item
    })
  },

  // ========================================
  // 搜索历史
  // ========================================
  _saveSearchHistory(keyword) {
    let searches = wx.getStorageSync('recentSearches') || []
    searches = searches.filter(item => item !== keyword)
    searches.unshift(keyword)
    searches = searches.slice(0, 8)
    wx.setStorageSync('recentSearches', searches)
    this.setData({ recentSearches: searches })
  }
})
```

- [ ] **Step 2: Commit**

```bash
cd /Users/liuyaguang/hotel-watchdog && git add pages/index/index.js && git commit -m "feat: add location state, city selector, and distance in results to index page"
```

---

### Task 5: Modify `pages/index/index.wxml` — Location Bar + City Selector UI

**Files:**
- Modify: `pages/index/index.wxml`

- [ ] **Step 1: Add location bar after search-header**

Insert a new location bar block between `</view>` closing the `search-header` (line 26) and the `wx:if="{{!hasSearched}}"` home-content block (line 29).

The new block goes right after `</view>` (end of search-header, line 26) and before `<!-- 首页状态 -->` comment (line 28):

```xml
  <!-- 位置标签行 -->
  <view class="location-bar">
    <view class="location-bar__left">
      <view wx:if="{{currentCity}}" class="location-tag" bind:tap="onOpenCitySelector">
        <text class="location-tag__city">{{currentCity}}</text>
        <text class="location-tag__arrow">&#9660;</text>
      </view>
      <view wx:else class="location-tag location-tag--empty" bind:tap="onOpenCitySelector">
        <text class="location-tag__city">选择城市</text>
        <text class="location-tag__arrow">&#9660;</text>
      </view>
      <text wx:if="{{currentCity}}" class="location-clear" bind:tap="onClearCityFilter">清除</text>
    </view>
    <view wx:if="{{!hasPreciseLocation}}" class="location-precise-btn" bind:tap="onRequestPreciseLocation">
      <text>开启精确定位</text>
    </view>
    <view wx:else class="location-precise-done">
      <text>已精确定位</text>
    </view>
  </view>
```

- [ ] **Step 2: Add distance text to result cards**

In the result card's `.card-meta` section (currently lines 124-127), add a distance text after the brand chip:

Replace:
```xml
          <view class="card-meta">
            <text class="card-city">{{item.city || '——'}}</text>
            <text wx:if="{{item.brand}}" class="card-brand">{{item.brand}}</text>
          </view>
```

With:
```xml
          <view class="card-meta">
            <text class="card-city">{{item.city || '——'}}</text>
            <text wx:if="{{item.brand}}" class="card-brand">{{item.brand}}</text>
            <text wx:if="{{item.distanceText}}" class="card-distance">{{item.distanceText}}</text>
          </view>
```

- [ ] **Step 3: Add city selector bottom sheet at end of page**

Insert before the sort panel bottom-sheet (before the existing `<bottom-sheet visible="{{sortPanelVisible}}" ...>` at line 170):

```xml
  <!-- 城市选择面板 -->
  <bottom-sheet
    visible="{{citySelectorVisible}}"
    title="选择城市"
    bind:close="onCloseCitySelector"
  >
    <view class="city-panel">
      <!-- 搜索城市 -->
      <view class="city-panel__search">
        <input
          class="city-panel__input"
          value="{{citySearchKeyword}}"
          placeholder="搜索城市..."
          bindinput="onCitySearchInput"
        />
      </view>
      <!-- 使用当前位置 -->
      <view class="city-panel__locate" bind:tap="onRequestPreciseLocation">
        <text class="city-panel__locate-text">使用当前位置</text>
        <text class="city-panel__locate-hint">{{hasPreciseLocation ? '已精确定位' : '需授权位置权限'}}</text>
      </view>
      <!-- 城市列表 -->
      <view wx:if="{{filteredCities.length > 0}}" class="city-panel__list">
        <view
          wx:for="{{filteredCities}}"
          wx:key="name"
          class="city-panel__item {{currentCity === item.name ? 'city-panel__item--active' : ''}}"
          bind:tap="onSelectCity"
          data-city="{{item.name}}"
        >
          <text>{{item.name}}</text>
          <text wx:if="{{currentCity === item.name}}" class="city-panel__check">&#10003;</text>
        </view>
      </view>
      <view wx:else class="city-panel__empty">
        <text>未找到匹配的城市</text>
      </view>
    </view>
  </bottom-sheet>
```

- [ ] **Step 4: Commit**

```bash
cd /Users/liuyaguang/hotel-watchdog && git add pages/index/index.wxml && git commit -m "feat: add location bar and city selector UI to index page"
```

---

### Task 6: Modify `pages/index/index.wxss` — Location Bar + Distance Styles

**Files:**
- Modify: `pages/index/index.wxss`

- [ ] **Step 1: Add location bar styles**

Insert after the search-header styles (after the `.search-clear` block ending at line 80) and before the filter-chips section (line 85):

```css
/* ============================================
   位置标签行
   ============================================ */
.location-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 16px;
  background: var(--color-surface);
}

.location-bar__left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.location-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 12px;
  border-radius: 14px;
  font-size: 13px;
  font-weight: 500;
  color: var(--color-accent);
  background: var(--color-accent-light);
}

.location-tag--empty {
  color: var(--color-text-tertiary);
  background: var(--color-surface-page);
}

.location-tag__arrow {
  font-size: 8px;
  opacity: 0.5;
}

.location-clear {
  font-size: 12px;
  color: var(--color-text-tertiary);
  padding: 2px 4px;
}

.location-precise-btn {
  font-size: 12px;
  color: var(--color-accent);
  padding: 4px 8px;
}

.location-precise-btn:active {
  opacity: 0.6;
}

.location-precise-done {
  font-size: 12px;
  color: var(--color-positive);
}
```

- [ ] **Step 2: Add distance style in card meta**

Insert after the `.card-brand` style block (after line 313):

```css
.card-distance {
  font-size: 11px;
  color: var(--color-text-tertiary);
  margin-left: auto;
}
```

- [ ] **Step 3: Add city panel styles at end of file**

Append at the end of file (after the `.panel-option__check` block):

```css
/* ============================================
   城市选择面板
   ============================================ */
.city-panel {
  display: flex;
  flex-direction: column;
}

.city-panel__search {
  margin-bottom: 12px;
}

.city-panel__input {
  width: 100%;
  height: 40px;
  background: var(--color-surface-page);
  border-radius: 10px;
  padding: 0 12px;
  font-size: 14px;
  color: var(--color-text-primary);
  box-sizing: border-box;
}

.city-panel__locate {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px;
  margin-bottom: 8px;
  background: var(--color-accent-light);
  border-radius: 10px;
}

.city-panel__locate:active {
  opacity: 0.7;
}

.city-panel__locate-text {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-accent);
}

.city-panel__locate-hint {
  font-size: 12px;
  color: var(--color-text-tertiary);
}

.city-panel__list {
  display: flex;
  flex-direction: column;
  max-height: 360px;
  overflow-y: auto;
}

.city-panel__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 0;
  font-size: 15px;
  color: var(--color-text-primary);
  border-bottom: 0.5px solid var(--color-border-light);
}

.city-panel__item:active {
  opacity: 0.6;
}

.city-panel__item--active {
  color: var(--color-accent);
  font-weight: 600;
}

.city-panel__check {
  font-size: 16px;
  color: var(--color-accent);
}

.city-panel__empty {
  padding: 24px 0;
  text-align: center;
  font-size: 13px;
  color: var(--color-text-tertiary);
}
```

- [ ] **Step 4: Commit**

```bash
cd /Users/liuyaguang/hotel-watchdog && git add pages/index/index.wxss && git commit -m "feat: add location bar, distance, and city panel styles to index page"
```

---

### Task 7: Modify `pages/search/search.js` — Distance Sort Option

**Files:**
- Modify: `pages/search/search.js`

- [ ] **Step 1: Add location module require and location data fields**

Add the location require at the top (line 1 area). Then in the `data` block, add `currentLocation` and `hasPreciseLocation`:

Add after the `const api = require('../../utils/api')` line:

```javascript
const location = require('../../utils/location')
```

- [ ] **Step 2: Add location fields to data and extend sortOptions**

In the `data` block, add after `district` related fields (around line 40):

```javascript
    // 位置
    currentLocation: null,
    hasPreciseLocation: false,
```

And extend `sortOptions` to conditionally include distance sort. Add a `baseSortOptions` and `sortOptions` that's computed:

Actually, the simplest approach for a mini program is to add the distance option into sortOptions conditionally in `onLoad`. Let me handle this differently — add distance_asc to the static list and only show it when precise location is available (controlled in WXML):

In the data `sortOptions` array (around line 32-36), add:

```javascript
    sortOptions: [
      { label: '综合排序', value: 'default' },
      { label: '舆情热度最高', value: 'influence_desc' },
      { label: '舆情热度最低', value: 'influence_asc' },
      { label: '最近发布优先', value: 'recent' }
    ],
```

Leave sortOptions as is. Instead, we'll add the distance option dynamically in `onLoad`. Let me modify the onLoad method.

- [ ] **Step 3: Sync location from globalData in onLoad**

In the `onLoad` method, after the existing `this.setData(...)` call (around line 74-83), add location sync:

```javascript
    // 同步位置信息
    const loc = app.globalData.currentLocation
    this.setData({
      currentLocation: loc,
      hasPreciseLocation: loc && loc.precise
    })
    if (loc && loc.precise) {
      this.setData({
        sortOptions: this.data.sortOptions.concat([
          { label: '距离最近', value: 'distance_asc' }
        ])
      })
    }
```

Also need to add `const app = getApp()` at the top of the Page definition. Looking at the current search.js, there's no `const app = getApp()` at the top. Add it after the `const location` require line:

```javascript
const app = getApp()
```

- [ ] **Step 4: Pass lat/lng in _performSearch**

In `_performSearch`, after setting params.sort (around line 293), add lat/lng:

```javascript
    // 传入精确定位坐标
    if (this.data.currentLocation && this.data.currentLocation.lat != null) {
      params.lat = this.data.currentLocation.lat
      params.lng = this.data.currentLocation.lng
    }
```

- [ ] **Step 5: Add distance display to hotel items**

In the `_performSearch` success callback (the `.then(data => {` block around lines 298-305), when setting hotels data, enrich each hotel with distance:

```javascript
    api.searchHotels(params)
      .then(data => {
        const hotels = (data.hotels || []).map(function (hotel) {
          var h = {
            id: hotel.id,
            name: hotel.name,
            hotelName: hotel.hotelName || hotel.name,
            address: hotel.address || '',
            city: hotel.city || '',
            brand: hotel.brand || '',
            violationCount: hotel.violationCount || 0,
            tags: hotel.tags || [],
            source: hotel.source || '',
            type: hotel.type || '',
            tagLabel: hotel.tagLabel || '',
            summary: hotel.summary || hotel.summary || '',
            timeAgo: hotel.timeAgo || '',
            sentiment_count: hotel.sentiment_count || 0,
            distance: null,
            distanceText: ''
          }
          // 设置距离
          if (hotel.distance != null) {
            h.distance = hotel.distance
            h.distanceText = location.formatDistance(hotel.distance)
          } else if (self.data.currentLocation && hotel.lat != null && hotel.lng != null) {
            var dist = location.calcDistance(
              self.data.currentLocation.lat,
              self.data.currentLocation.lng,
              hotel.lat,
              hotel.lng
            )
            if (dist != null) {
              h.distance = dist
              h.distanceText = location.formatDistance(dist)
            }
          }
          return h
        })
        // ... rest
```

Wait, this is getting complex. The current search.js has a different data structure than the index page. Let me look at it more carefully.

Actually, looking at the current `_performSearch` in search.js (lines 277-312), it does:
```javascript
this.setData({
  loading: false,
  hotels: append
    ? [...this.data.hotels, ...data.hotels]
    : data.hotels,
  totalCount: data.total,
  hasMore: data.hasMore
})
```

It passes `data.hotels` directly. To add distance, I need to transform each hotel. The simplest approach is to add a `_enrichHotelItems` function.

Let me rewrite the complete search.js to keep it clean. Actually no, let me just modify the relevant parts to keep changes minimal. Let me focus on the specific edits needed.

Looking more carefully at the search.js, the data structure used for hotels is the raw data from the API. The hotels are used in the WXML with fields like `item.hotelName`, `item.summary`, `item.source`, `item.timeAgo`, `item.type`, `item.tagLabel`. These are different from the index page's result cards.

For the search page, I just need to:
1. Add location data fields
2. Pass lat/lng to API
3. Add `distance` and `distanceText` to each hotel item after API returns
4. Show distance in WXML

Let me write targeted edits rather than rewriting the whole file. But for the plan, I should show the complete final state of each relevant section.

I think the clearest approach for the plan is to show the full search.js file. It's not that long (~330 lines). Let me write it out.

Actually, looking at the search.js more carefully, the hotels data structure has fields like `hotelId`, `hotelName`, `summary`, `source`, `timeAgo`, `type`, `tagLabel`. These look like sentiment/feed items, not hotel search results. The search page seems to be for searching sentiments/feeds, not hotels. But the API called is `searchHotels`.

Looking at the WXML (search.wxml line 136-155), the list items show:
- item.hotelName (hotel name)
- item.type / item.tagLabel (sentiment type)
- item.summary (description)
- item.source (source)
- item.timeAgo (time)

This is a sentiment feed list. The backend `searchHotels` probably returns both hotel info and sentiment items.

For the plan, I'll keep the changes minimal and focused on just adding distance. I won't rewrite the whole file - I'll provide targeted edits.

Let me rewrite the plan to be more focused. I'll provide code that shows what to add/change at specific line numbers, rather than full file rewrites.

Actually, the plan standard says "No Placeholders" and "Exact code in every step". Let me provide the full files where they change substantially, and targeted edits where changes are small. For search.js, the changes are moderate but I can show them as targeted edits with line references.

OK let me finalize the plan for Task 7. I'll show the specific edits to search.js.

For the search page, the key insight is that the data displayed (`data.hotels`) comes directly from the API. Currently it's passed through without transformation. I need to add a transform step to add `distanceText`.

Let me provide the edits precisely.<｜end▁of▁thinking｜>

<｜｜DSML｜｜tool_calls>
<｜｜DSML｜｜invoke name="Write">
<｜｜DSML｜｜parameter name="content" string="true"># Location Filter & Auto-Location — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add progressive location filtering to the hotel watchdog mini program — fuzzy city detection (zero friction) with optional precise GPS upgrade, distance display in results, and city selector UI.

**Architecture:** New `utils/location.js` module wraps WeChat location APIs with graceful degradation. Backend resolves coordinates to city names via a new `/api/v1/miniapp/location/resolve` endpoint. `app.js` fetches fuzzy location on launch; pages consume `globalData.currentCity` and `globalData.currentLocation`. Distance display uses backend-returned `distance` field, with client-side Haversine as fallback.

**Tech Stack:** WeChat mini program (native), wx.getFuzzyLocation, wx.getLocation, Haversine formula

---

### Task 1: Create location utility module

**Files:**
- Create: `utils/location.js`

- [ ] **Step 1: Write the complete module**

Write `/Users/liuyaguang/hotel-watchdog/utils/location.js`:

```javascript
/**
 * 定位工具模块
 *
 * 混合渐进式定位策略:
 *   1. getFuzzyCity() — 模糊定位，调用 wx.getFuzzyLocation，低授权门槛
 *   2. requestPreciseLocation() — 精确定位，调用 wx.getLocation，需显式授权
 *   3. calcDistance() / formatDistance() — 距离计算与展示
 *
 * 注意: getFuzzyLocation 仅返回坐标，城市名需通过后端逆地理接口解析。
 * 后端需要提供 GET /api/v1/miniapp/location/resolve?lat=X&lng=Y 接口。
 */

// ========================================
// 距离计算（Haversine 公式）
// ========================================

function toRad(deg) {
  return deg * Math.PI / 180
}

/**
 * 计算两点间距离 (km)
 */
function calcDistance(lat1, lng1, lat2, lng2) {
  if (lat1 == null || lng1 == null || lat2 == null || lng2 == null) return null
  var R = 6371
  var dLat = toRad(lat2 - lat1)
  var dLng = toRad(lng2 - lng1)
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2)
  var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

/**
 * 格式化距离文本
 */
function formatDistance(km) {
  if (km == null || isNaN(km)) return ''
  if (km < 1) return '<1km'
  if (km < 10) return km.toFixed(1) + 'km'
  return Math.round(km) + 'km'
}

// ========================================
// 模糊定位（低授权门槛）
// ========================================

/**
 * 获取模糊城市位置
 * 调用 wx.getFuzzyLocation 获取大致坐标，
 * 再通过后端逆地理接口解析为城市名。
 *
 * 返回: Promise<{lat, lng, city, province}>
 */
function getFuzzyCity() {
  return new Promise(function (resolve, reject) {
    wx.getFuzzyLocation({
      type: 'wgs84',
      success: function (res) {
        var api = require('./api')
        api.resolveLocation(res.latitude, res.longitude)
          .then(function (geoData) {
            resolve({
              lat: res.latitude,
              lng: res.longitude,
              city: geoData.city || '',
              province: geoData.province || ''
            })
          })
          .catch(function () {
            // 逆地理失败时仍返回坐标，城市名由调用方兜底
            resolve({
              lat: res.latitude,
              lng: res.longitude,
              city: '',
              province: ''
            })
          })
      },
      fail: function (err) {
        reject(err)
      }
    })
  })
}

// ========================================
// 精确定位（需显式授权 scope.userLocation）
// ========================================

/**
 * 请求精确定位
 * 调用 wx.getLocation，成功后通过后端逆地理接口解析城市名。
 *
 * 返回: Promise<{lat, lng, city, province}>
 */
function requestPreciseLocation() {
  return new Promise(function (resolve, reject) {
    wx.getLocation({
      type: 'gcj02',
      success: function (res) {
        var api = require('./api')
        api.resolveLocation(res.latitude, res.longitude)
          .then(function (geoData) {
            resolve({
              lat: res.latitude,
              lng: res.longitude,
              city: geoData.city || '',
              province: geoData.province || ''
            })
          })
          .catch(function () {
            resolve({
              lat: res.latitude,
              lng: res.longitude,
              city: '',
              province: ''
            })
          })
      },
      fail: function (err) {
        reject(err)
      }
    })
  })
}

module.exports = {
  calcDistance: calcDistance,
  formatDistance: formatDistance,
  getFuzzyCity: getFuzzyCity,
  requestPreciseLocation: requestPreciseLocation
}
```

- [ ] **Step 2: Commit**

```bash
cd /Users/liuyaguang/hotel-watchdog && git add utils/location.js && git commit -m "feat: add location utility module with fuzzy and precise positioning"
```

---

### Task 2: Extend API layer

**Files:**
- Modify: `utils/api.js`

- [ ] **Step 1: Add `resolveLocation` function (insert after checkServiceHealth, before module.exports)**

```javascript
// ========================================
// 位置逆地理编码
// GET /api/v1/miniapp/location/resolve
// ========================================
function resolveLocation(lat, lng) {
  return request('/api/v1/miniapp/location/resolve' + buildQuery({ lat: lat, lng: lng }))
}
```

- [ ] **Step 2: Extend `searchHotels` to accept and pass lat/lng**

Replace the query object inside `searchHotels` (lines 86-93) with:

```javascript
  var query = {
    keyword: params.keyword || '',
    city: params.city || '',
    sentiment: params.category || '',
    sort: params.sort || 'default',
    page: params.page || 1,
    page_size: 15,
    lat: params.lat || '',
    lng: params.lng || ''
  }
```

- [ ] **Step 3: Add `resolveLocation` to module.exports**

Replace the `module.exports` block with:

```javascript
module.exports = {
  getBaseUrl: getBaseUrl,
  searchHotels: searchHotels,
  getHotelDetail: getHotelDetail,
  getFeed: getFeed,
  getNegativeSentiments: getNegativeSentiments,
  getMiniappConfig: getMiniappConfig,
  checkServiceHealth: checkServiceHealth,
  resolveLocation: resolveLocation
}
```

- [ ] **Step 4: Commit**

```bash
cd /Users/liuyaguang/hotel-watchdog && git add utils/api.js && git commit -m "feat: add resolveLocation API and extend searchHotels with lat/lng params"
```

---

### Task 3: Add startup location to app.js

**Files:**
- Modify: `app.js`

- [ ] **Step 1: Add location fields to globalData (insert after `apiBaseUrl`)**

```javascript
    currentCity: null,
    currentLocation: null,
```

- [ ] **Step 2: Add `_loadFuzzyLocation` method (insert after `_loadRemoteConfig`)**

```javascript
  _loadFuzzyLocation() {
    var location = require('./utils/location')
    var that = this
    location.getFuzzyCity()
      .then(function (data) {
        if (data.city) {
          that.globalData.currentCity = data.city
        }
        if (data.lat != null && data.lng != null) {
          that.globalData.currentLocation = {
            lat: data.lat,
            lng: data.lng,
            city: data.city || '',
            province: data.province || '',
            precise: false
          }
        }
      })
      .catch(function () {
        // 模糊定位失败不影响使用，用户可手动选城市
      })
  },
```

- [ ] **Step 3: Call `_loadFuzzyLocation` in `onLaunch`**

Insert after `this._loadRemoteConfig()` in `onLaunch`:

```javascript
    this._loadFuzzyLocation()
```

- [ ] **Step 4: Commit**

```bash
cd /Users/liuyaguang/hotel-watchdog && git add app.js && git commit -m "feat: add startup fuzzy location to app globalData"
```

---

### Task 4: Rewrite index page JS with location features

**Files:**
- Modify: `pages/index/index.js`

- [ ] **Step 1: Write the complete updated file**

Write `/Users/liuyaguang/hotel-watchdog/pages/index/index.js`:

```javascript
const api = require('../../utils/api')
const location = require('../../utils/location')

const app = getApp()

Page({
  data: {
    // 搜索
    searchKeyword: '',
    searchFocused: false,
    inputFocus: false,
    hasSearched: false,

    // 位置
    currentCity: '',
    currentLocation: null,
    hasPreciseLocation: false,
    citySelectorVisible: false,
    allCities: [],
    filteredCities: [],
    citySearchKeyword: '',

    // 快捷入口
    hotBrands: [],
    hotCities: [],
    recentSearches: [],

    // 情感筛选（首页快捷入口，也用于搜索）
    filterCategories: [
      { label: '全部', value: 'all' },
      { label: '负面', value: 'negative' },
      { label: '中性', value: 'neutral' },
      { label: '正面', value: 'positive' }
    ],
    activeCategory: 'all',

    // 城市快捷搜索
    searchCity: '',

    // 搜索结果
    resultList: [],
    totalCount: 0,
    hasMore: false,
    page: 1,
    loading: false,

    // 排序
    sortOptions: [
      { label: '综合排序', value: 'default' },
      { label: '热度最高', value: 'influence_desc' },
      { label: '热度最低', value: 'influence_asc' },
      { label: '最近发布', value: 'recent' }
    ],
    activeSort: 'default',
    sortLabel: '综合排序',
    sortPanelVisible: false,
  },

  onLoad() {
    // 同步 globalData 中的位置信息
    var loc = app.globalData.currentLocation
    var city = app.globalData.currentCity || ''
    this.setData({
      hotBrands: (app.globalData.hotBrands || []).slice(0, 8),
      hotCities: (app.globalData.hotCities || []).slice(0, 8),
      recentSearches: wx.getStorageSync('recentSearches') || [],
      currentCity: city,
      currentLocation: loc || null,
      hasPreciseLocation: !!(loc && loc.precise)
    })
    this._buildCityList()
  },

  onShow() {
    // 每次显示时刷新最近搜索
    var recent = wx.getStorageSync('recentSearches') || []
    if (recent.length !== this.data.recentSearches.length ||
        recent.some(function (v, i) { return v !== this.data.recentSearches[i] }.bind(this))) {
      this.setData({ recentSearches: recent })
    }
    // 同步可能已在其他页面更新的位置
    var loc = app.globalData.currentLocation
    var city = app.globalData.currentCity || ''
    if (city !== this.data.currentCity ||
        !!(loc && loc.precise) !== this.data.hasPreciseLocation) {
      this.setData({
        currentCity: city,
        currentLocation: loc || null,
        hasPreciseLocation: !!(loc && loc.precise)
      })
    }
  },

  _buildCityList() {
    var cities = (app.globalData.hotCities || []).map(function (c) {
      return { name: c.name, selected: false }
    })
    var currentCity = this.data.currentCity
    if (currentCity) {
      cities.forEach(function (c) {
        if (c.name === currentCity) {
          c.selected = true
        }
      })
    }
    this.setData({ allCities: cities, filteredCities: cities })
  },

  // ========================================
  // 位置
  // ========================================
  onOpenCitySelector() {
    this.setData({
      citySelectorVisible: true,
      filteredCities: this.data.allCities,
      citySearchKeyword: ''
    })
  },

  onCloseCitySelector() {
    this.setData({ citySelectorVisible: false })
  },

  onCitySearchInput(e) {
    var keyword = e.detail.value.trim()
    var filtered = this.data.allCities
    if (keyword) {
      filtered = this.data.allCities.filter(function (c) {
        return c.name.indexOf(keyword) !== -1
      })
    }
    this.setData({ citySearchKeyword: keyword, filteredCities: filtered })
  },

  onSelectCity(e) {
    var city = e.currentTarget.dataset.city
    this.setData({
      currentCity: city,
      searchCity: city,
      citySelectorVisible: false,
      hasSearched: true,
      page: 1,
      resultList: [],
      totalCount: 0
    })
    app.globalData.currentCity = city
    this._buildCityList()
    this._performSearch()
  },

  onRequestPreciseLocation() {
    var that = this
    location.requestPreciseLocation()
      .then(function (data) {
        var loc = {
          lat: data.lat,
          lng: data.lng,
          city: data.city || '',
          province: data.province || '',
          precise: true
        }
        app.globalData.currentLocation = loc
        if (data.city) {
          app.globalData.currentCity = data.city
        }
        that.setData({
          currentLocation: loc,
          hasPreciseLocation: true,
          currentCity: data.city || that.data.currentCity,
          citySelectorVisible: false,
          hasSearched: true,
          page: 1,
          resultList: [],
          totalCount: 0
        })
        that._buildCityList()
        that._performSearch()
      })
      .catch(function (err) {
        if (err.errMsg && err.errMsg.indexOf('auth deny') !== -1) {
          wx.showToast({ title: '需要位置权限才能使用距离功能，请在设置中开启', icon: 'none', duration: 2500 })
        } else if (err.errMsg && err.errMsg.indexOf('auth denied') !== -1) {
          wx.showToast({ title: '需要位置权限才能使用距离功能，请在设置中开启', icon: 'none', duration: 2500 })
        } else {
          wx.showToast({ title: '获取位置失败，请重试', icon: 'none' })
        }
      })
  },

  onClearCityFilter() {
    this.setData({
      currentCity: '',
      searchCity: '',
      hasSearched: true,
      page: 1,
      resultList: [],
      totalCount: 0
    })
    app.globalData.currentCity = ''
    this._performSearch()
  },

  // ========================================
  // 搜索
  // ========================================
  onSearchInput(e) {
    this.setData({ searchKeyword: e.detail.value })
  },

  onSearchConfirm() {
    var kw = this.data.searchKeyword.trim()
    if (!kw) {
      wx.showToast({ title: '请输入酒店名称或品牌', icon: 'none' })
      return
    }
    this._saveSearchHistory(kw)
    this.setData({
      hasSearched: true,
      page: 1,
      resultList: [],
      totalCount: 0
    })
    this._performSearch()
  },

  onInputFocus() {
    this.setData({ searchFocused: true })
  },

  onInputBlur() {
    this.setData({ searchFocused: false })
  },

  onClearSearch() {
    this.setData({
      searchKeyword: '',
      hasSearched: false,
      resultList: [],
      totalCount: 0,
      inputFocus: true,
      activeCategory: 'all'
    })
  },

  // ========================================
  // 情感筛选
  // ========================================
  onSelectCategory(e) {
    var value = e.currentTarget.dataset.value
    this.setData({
      activeCategory: value,
      hasSearched: true,
      page: 1,
      resultList: [],
      totalCount: 0
    })
    this._performSearch()
  },

  // ========================================
  // 品牌 / 城市快捷入口
  // ========================================
  onTapBrand(e) {
    var brand = e.currentTarget.dataset.brand
    this.setData({
      searchKeyword: brand,
      hasSearched: true,
      page: 1,
      resultList: [],
      totalCount: 0
    })
    this._saveSearchHistory(brand)
    this._performSearch()
  },

  onTapCity(e) {
    var city = e.currentTarget.dataset.city
    this.setData({
      searchKeyword: '',
      searchCity: city,
      currentCity: city,
      hasSearched: true,
      page: 1,
      resultList: [],
      totalCount: 0
    })
    app.globalData.currentCity = city
    this._performSearch()
  },

  // ========================================
  // 最近搜索
  // ========================================
  onTapRecent(e) {
    var keyword = e.currentTarget.dataset.keyword
    this.setData({
      searchKeyword: keyword,
      hasSearched: true,
      page: 1,
      resultList: [],
      totalCount: 0
    })
    this._performSearch()
  },

  onClearHistory() {
    wx.removeStorageSync('recentSearches')
    this.setData({ recentSearches: [] })
  },

  // ========================================
  // 排序
  // ========================================
  onToggleSort() {
    this.setData({ sortPanelVisible: true })
  },

  onSelectSort(e) {
    var value = e.currentTarget.dataset.value
    var option = this.data.sortOptions.find(function (o) { return o.value === value })
    this.setData({
      activeSort: value,
      sortLabel: option ? option.label : '排序',
      sortPanelVisible: false,
      page: 1,
      resultList: []
    })
    this._performSearch()
  },

  onClosePanels() {
    this.setData({ sortPanelVisible: false })
  },

  // ========================================
  // 结果页
  // ========================================
  onTapResult(e) {
    var id = e.currentTarget.dataset.id
    if (id) {
      wx.navigateTo({ url: '/pages/detail/detail?id=' + id })
    }
  },

  onLoadMore() {
    if (!this.data.hasMore || this.data.loading) return
    this.setData({ page: this.data.page + 1 })
    this._performSearch(true)
  },

  // ========================================
  // 搜索请求
  // ========================================
  _performSearch(append) {
    if (append === undefined) append = false
    this.setData({ loading: true })

    var params = {
      keyword: this.data.searchKeyword,
      page: this.data.page
    }

    if (this.data.searchCity) {
      params.city = this.data.searchCity
    }

    if (this.data.activeCategory && this.data.activeCategory !== 'all') {
      params.category = this.data.activeCategory
    }

    if (this.data.activeSort !== 'default') {
      params.sort = this.data.activeSort
    }

    // 传入定位坐标
    if (this.data.currentLocation && this.data.currentLocation.lat != null) {
      params.lat = this.data.currentLocation.lat
      params.lng = this.data.currentLocation.lng
    }

    api.searchHotels(params)
      .then(function (data) {
        var newItems = this._transformResultItems(data.items || [])
        this.setData({
          loading: false,
          resultList: append
            ? this.data.resultList.concat(newItems)
            : newItems,
          totalCount: data.total || (data.meta ? data.meta.total : 0) || 0,
          hasMore: data.has_more || (data.meta ? data.meta.has_more : false) || false
        })
      }.bind(this))
      .catch(function (err) {
        console.error('搜索失败:', err)
        this.setData({ loading: false })
        wx.showToast({ title: err.message || '搜索失败，请重试', icon: 'none' })
      }.bind(this))
  },

  _transformResultItems(hotels) {
    var tagClassMap = { '安全': 'tag-safety', '卫生': 'tag-hygiene', '价格': 'tag-price', '正面': 'tag-positive' }
    var self = this
    return (hotels || []).map(function (hotel) {
      var item = {
        id: hotel.id,
        name: hotel.name,
        brand: hotel.brand,
        city: hotel.city,
        sentiment_tags: (hotel.sentiment_tags || []).map(function (t) {
          return { label: t, cls: tagClassMap[t] || 'tag-default' }
        }),
        sentiment_count: hotel.sentiment_count || 0,
        distance: null,
        distanceText: ''
      }
      // 设置距离：优先使用后端返回值，其次客户端计算
      if (hotel.distance != null) {
        item.distance = hotel.distance
        item.distanceText = location.formatDistance(hotel.distance)
      } else if (self.data.currentLocation && hotel.lat != null && hotel.lng != null) {
        var dist = location.calcDistance(
          self.data.currentLocation.lat,
          self.data.currentLocation.lng,
          hotel.lat,
          hotel.lng
        )
        if (dist != null) {
          item.distance = dist
          item.distanceText = location.formatDistance(dist)
        }
      }
      return item
    })
  },

  // ========================================
  // 搜索历史
  // ========================================
  _saveSearchHistory(keyword) {
    var searches = wx.getStorageSync('recentSearches') || []
    searches = searches.filter(function (item) { return item !== keyword })
    searches.unshift(keyword)
    searches = searches.slice(0, 8)
    wx.setStorageSync('recentSearches', searches)
    this.setData({ recentSearches: searches })
  }
})
```

- [ ] **Step 2: Commit**

```bash
cd /Users/liuyaguang/hotel-watchdog && git add pages/index/index.js && git commit -m "feat: add location state, city selector, distance display to index page"
```

---

### Task 5: Add location bar and city selector UI to index WXML

**Files:**
- Modify: `pages/index/index.wxml`

- [ ] **Step 1: Insert location bar after search-header closing tag**

Insert after `</view>` (line 26, the closing tag of `search-header`) and before `<!-- 首页状态 -->` (line 28):

```xml
  <!-- 位置标签行 -->
  <view class="location-bar">
    <view class="location-bar__left">
      <view wx:if="{{currentCity}}" class="location-tag" bind:tap="onOpenCitySelector">
        <text class="location-tag__city">{{currentCity}}</text>
        <text class="location-tag__arrow">&#9660;</text>
      </view>
      <view wx:else class="location-tag location-tag--empty" bind:tap="onOpenCitySelector">
        <text class="location-tag__city">选择城市</text>
        <text class="location-tag__arrow">&#9660;</text>
      </view>
      <text wx:if="{{currentCity}}" class="location-clear" bind:tap="onClearCityFilter">清除</text>
    </view>
    <view wx:if="{{!hasPreciseLocation}}" class="location-precise-btn" bind:tap="onRequestPreciseLocation">
      <text>开启精确定位</text>
    </view>
    <view wx:else class="location-precise-done">
      <text>已精确定位</text>
    </view>
  </view>
```

- [ ] **Step 2: Add distance text to result card meta row**

Replace the `.card-meta` block within result cards (lines 124-127):

```xml
          <view class="card-meta">
            <text class="card-city">{{item.city || '——'}}</text>
            <text wx:if="{{item.brand}}" class="card-brand">{{item.brand}}</text>
            <text wx:if="{{item.distanceText}}" class="card-distance">{{item.distanceText}}</text>
          </view>
```

- [ ] **Step 3: Add city selector bottom sheet before sort panel**

Insert the city selector bottom sheet before the sort panel `<bottom-sheet visible="{{sortPanelVisible}}" ...>` (before line 170):

```xml
  <!-- 城市选择面板 -->
  <bottom-sheet
    visible="{{citySelectorVisible}}"
    title="选择城市"
    bind:close="onCloseCitySelector"
  >
    <view class="city-panel">
      <!-- 搜索城市 -->
      <view class="city-panel__search">
        <input
          class="city-panel__input"
          value="{{citySearchKeyword}}"
          placeholder="搜索城市..."
          bindinput="onCitySearchInput"
        />
      </view>
      <!-- 使用当前位置 -->
      <view class="city-panel__locate" bind:tap="onRequestPreciseLocation">
        <text class="city-panel__locate-text">使用当前位置</text>
        <text class="city-panel__locate-hint">{{hasPreciseLocation ? '已精确定位' : '需授权位置权限'}}</text>
      </view>
      <!-- 城市列表 -->
      <view wx:if="{{filteredCities.length > 0}}" class="city-panel__list">
        <view
          wx:for="{{filteredCities}}"
          wx:key="name"
          class="city-panel__item {{currentCity === item.name ? 'city-panel__item--active' : ''}}"
          bind:tap="onSelectCity"
          data-city="{{item.name}}"
        >
          <text>{{item.name}}</text>
          <text wx:if="{{currentCity === item.name}}" class="city-panel__check">&#10003;</text>
        </view>
      </view>
      <view wx:else class="city-panel__empty">
        <text>未找到匹配的城市</text>
      </view>
    </view>
  </bottom-sheet>
```

- [ ] **Step 4: Commit**

```bash
cd /Users/liuyaguang/hotel-watchdog && git add pages/index/index.wxml && git commit -m "feat: add location bar and city selector UI to index page"
```

---

### Task 6: Add location and city panel styles to index WXSS

**Files:**
- Modify: `pages/index/index.wxss`

- [ ] **Step 1: Insert location bar styles after search-header section**

Insert after line 80 (the `.search-clear` closing block) and before `/* 情感筛选条 */`:

```css
/* ============================================
   位置标签行
   ============================================ */
.location-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 16px;
  background: var(--color-surface);
}

.location-bar__left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.location-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 12px;
  border-radius: 14px;
  font-size: 13px;
  font-weight: 500;
  color: var(--color-accent);
  background: var(--color-accent-light);
}

.location-tag--empty {
  color: var(--color-text-tertiary);
  background: var(--color-surface-page);
}

.location-tag__arrow {
  font-size: 8px;
  opacity: 0.5;
}

.location-clear {
  font-size: 12px;
  color: var(--color-text-tertiary);
  padding: 2px 4px;
}

.location-precise-btn {
  font-size: 12px;
  color: var(--color-accent);
  padding: 4px 8px;
}

.location-precise-btn:active {
  opacity: 0.6;
}

.location-precise-done {
  font-size: 12px;
  color: var(--color-positive);
}
```

- [ ] **Step 2: Add `.card-distance` style after `.card-brand` (after line 313)**

```css
.card-distance {
  font-size: 11px;
  color: var(--color-text-tertiary);
  margin-left: auto;
}
```

- [ ] **Step 3: Append city panel styles at end of file**

```css
/* ============================================
   城市选择面板
   ============================================ */
.city-panel {
  display: flex;
  flex-direction: column;
}

.city-panel__search {
  margin-bottom: 12px;
}

.city-panel__input {
  width: 100%;
  height: 40px;
  background: var(--color-surface-page);
  border-radius: 10px;
  padding: 0 12px;
  font-size: 14px;
  color: var(--color-text-primary);
  box-sizing: border-box;
}

.city-panel__locate {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px;
  margin-bottom: 8px;
  background: var(--color-accent-light);
  border-radius: 10px;
}

.city-panel__locate:active {
  opacity: 0.7;
}

.city-panel__locate-text {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-accent);
}

.city-panel__locate-hint {
  font-size: 12px;
  color: var(--color-text-tertiary);
}

.city-panel__list {
  display: flex;
  flex-direction: column;
  max-height: 360px;
  overflow-y: auto;
}

.city-panel__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 0;
  font-size: 15px;
  color: var(--color-text-primary);
  border-bottom: 0.5px solid var(--color-border-light);
}

.city-panel__item:active {
  opacity: 0.6;
}

.city-panel__item--active {
  color: var(--color-accent);
  font-weight: 600;
}

.city-panel__check {
  font-size: 16px;
  color: var(--color-accent);
}

.city-panel__empty {
  padding: 24px 0;
  text-align: center;
  font-size: 13px;
  color: var(--color-text-tertiary);
}
```

- [ ] **Step 4: Commit**

```bash
cd /Users/liuyaguang/hotel-watchdog && git add pages/index/index.wxss && git commit -m "feat: add location bar, distance, and city panel styles to index page"
```

---

### Task 7: Add distance support to search page

**Files:**
- Modify: `pages/search/search.js`

- [ ] **Step 1: Add requires at top of file**

Add after `const api = require('../../utils/api')` (line 1):

```javascript
const location = require('../../utils/location')
const app = getApp()
```

- [ ] **Step 2: Add location fields to data (insert after `selectedRegion` block, around line 43)**

```javascript
    // 位置
    currentLocation: null,
    hasPreciseLocation: false,
```

- [ ] **Step 3: Sync location from globalData in onLoad (insert after the setData call that sets keyword/regionDisplay, around line 83)**

```javascript
    // 同步位置信息
    var loc = app.globalData.currentLocation
    this.setData({
      currentLocation: loc || null,
      hasPreciseLocation: !!(loc && loc.precise)
    })
```

- [ ] **Step 4: Pass lat/lng in `_performSearch`**

In `_performSearch`, insert after the sort params assignment and before the `api.searchHotels(params)` call (after line 295):

```javascript
    // 传入精确定位坐标
    if (this.data.currentLocation && this.data.currentLocation.lat != null) {
      params.lat = this.data.currentLocation.lat
      params.lng = this.data.currentLocation.lng
    }
```

- [ ] **Step 5: Add distance enrichment to hotel items in success callback**

Replace the `.then(function (data) { ... })` block of `_performSearch` (lines 298-305) with:

```javascript
    var self = this
    api.searchHotels(params)
      .then(function (data) {
        var hotels = (data.hotels || []).map(function (hotel) {
          var h = hotel
          h.distance = null
          h.distanceText = ''
          if (hotel.distance != null) {
            h.distance = hotel.distance
            h.distanceText = location.formatDistance(hotel.distance)
          } else if (self.data.currentLocation && hotel.lat != null && hotel.lng != null) {
            var dist = location.calcDistance(
              self.data.currentLocation.lat,
              self.data.currentLocation.lng,
              hotel.lat,
              hotel.lng
            )
            if (dist != null) {
              h.distance = dist
              h.distanceText = location.formatDistance(dist)
            }
          }
          return h
        })
        self.setData({
          loading: false,
          hotels: append
            ? self.data.hotels.concat(hotels)
            : hotels,
          totalCount: data.total,
          hasMore: data.hasMore
        })
      })
      .catch(function (err) {
        console.error('搜索失败:', err)
        self.setData({ loading: false })
        wx.showToast({ title: err.message || '搜索失败，请重试', icon: 'none' })
      })
```

- [ ] **Step 6: Commit**

```bash
cd /Users/liuyaguang/hotel-watchdog && git add pages/search/search.js && git commit -m "feat: add distance support to search page"
```

---

### Task 8: Add distance display to search page UI

**Files:**
- Modify: `pages/search/search.wxml`
- Modify: `pages/search/search.wxss`

- [ ] **Step 1: Add distance text to list items in search.wxml**

In the list item footer (`.list-item__footer`, lines 150-154), add a distance span after the time text:

Replace:
```xml
        <view class="list-item__footer">
          <text class="list-item__source">{{item.source}}</text>
          <text class="list-item__time">{{item.timeAgo}}</text>
          <text class="list-item__chevron">&#8250;</text>
        </view>
```

With:
```xml
        <view class="list-item__footer">
          <text class="list-item__source">{{item.source}}</text>
          <text wx:if="{{item.distanceText}}" class="list-item__distance">{{item.distanceText}}</text>
          <text class="list-item__time">{{item.timeAgo}}</text>
          <text class="list-item__chevron">&#8250;</text>
        </view>
```

- [ ] **Step 2: Add distance style in search.wxss**

Insert after `.list-item__time` block (after line 504):

```css
.list-item__distance {
  font-size: 11px;
  color: #8E8E93;
  line-height: 1.38;
  flex-shrink: 0;
  margin-right: 4px;
}
```

- [ ] **Step 3: Commit**

```bash
cd /Users/liuyaguang/hotel-watchdog && git add pages/search/search.wxml pages/search/search.wxss && git commit -m "feat: add distance display to search page list items"
```

---

### Task 9: Register search page in app.json (if needed) and verify

**Files:**
- Check: `app.json`

- [ ] **Step 1: Verify search page is registered**

The search page is NOT currently in `app.json`'s `pages` array (only `pages/index/index` and `pages/detail/detail` are listed). Confirm if this is intentional or if it needs to be added:

```bash
cd /Users/liuyaguang/hotel-watchdog && cat app.json
```

If search page needs to be registered, add `"pages/search/search"` to the pages array.

- [ ] **Step 2: Review all file changes**

```bash
cd /Users/liuyaguang/hotel-watchdog && git diff HEAD
```

- [ ] **Step 3: Commit final verification**

```bash
cd /Users/liuyaguang/hotel-watchdog && git add app.json && git commit -m "chore: ensure search page registered in app.json"
```

---

## Backend Requirements

The following backend changes are needed for full functionality:

1. **New endpoint:** `GET /api/v1/miniapp/location/resolve?lat=X&lng=Y`
   - Returns: `{ "city": "北京", "province": "北京市" }`
   - Uses reverse geocoding (e.g., Tencent Map API or Amap API)

2. **Extended search endpoint:** `GET /api/v1/miniapp/hotels/search`
   - Accepts new optional params: `lat`, `lng`
   - When lat/lng provided, each hotel item returns a `distance` field (float, km)
   - Supports `sort=distance_asc` for distance-based sorting

3. **Hotel items in search results** optionally include `lat`/`lng` fields for client-side distance calculation as fallback
