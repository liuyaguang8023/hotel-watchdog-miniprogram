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
