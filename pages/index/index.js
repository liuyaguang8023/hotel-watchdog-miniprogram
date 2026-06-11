const api = require('../../utils/api')
const location = require('../../utils/location')
const app = getApp()

Page({
  data: {
    // 位置
    currentCity: '',
    hasPreciseLocation: false,
    currentLocation: null,
    citySelectorVisible: false,
    allCities: [],
    filteredCities: [],
    citySearchKeyword: '',

    // 搜索面板
    searchVisible: false,
    searchKeyword: '',
    searchFocus: false,

    // 搜索状态
    hasSearched: false,
    executedKeyword: '',

    // 风险类型筛选
    filterCategories: [
      { label: '安全', value: 'safety' },
      { label: '卫生', value: 'hygiene' },
      { label: '价格', value: 'price' },
      { label: '服务', value: 'service' }
    ],
    activeCategory: '',

    // 搜索结果
    resultList: [],
    totalCount: 0,
    hasMore: false,
    page: 1,
    loading: false,

    // 排序
    sortOptions: [
      { label: '热度最高', value: 'influence_desc' },
      { label: '最近发布', value: 'recent' },
      { label: '热度最低', value: 'influence_asc' }
    ],
    activeSort: 'influence_desc',
    sortLabel: '热度最高',
    sortPanelVisible: false,

    // 建议
    hotBrands: [],
    hotCities: [],
    recentSearches: []
  },

  onLoad() {
    var loc = app.globalData.currentLocation
    var city = app.globalData.currentCity || ''
    this.setData({
      currentCity: city,
      hasPreciseLocation: !!(loc && loc.precise),
      currentLocation: loc || null,
      hotBrands: (app.globalData.hotBrands || []).slice(0, 8),
      hotCities: (app.globalData.hotCities || []).slice(0, 8)
    })
    this._buildCityList()
    this._loadRecent()
  },

  onShow() {
    var loc = app.globalData.currentLocation
    var city = app.globalData.currentCity || ''
    if (city !== this.data.currentCity ||
        !!(loc && loc.precise) !== this.data.hasPreciseLocation) {
      this.setData({
        currentCity: city,
        hasPreciseLocation: !!(loc && loc.precise),
        currentLocation: loc || null
      })
    }
    this._loadRecent()
  },

  _loadRecent() {
    var recent = wx.getStorageSync('recentSearches') || []
    this.setData({ recentSearches: recent })
  },

  _buildCityList() {
    var cities = (app.globalData.hotCities || []).map(function (c) {
      return { name: c.name, selected: false }
    })
    var currentCity = this.data.currentCity
    if (currentCity) {
      cities.forEach(function (c) {
        if (c.name === currentCity) c.selected = true
      })
    }
    this.setData({ allCities: cities, filteredCities: cities })
  },

  // ========================================
  // 搜索面板
  // ========================================
  onOpenSearch() {
    this.setData({ searchVisible: true, searchFocus: true, searchKeyword: '' })
  },

  onCloseSearch() {
    this.setData({ searchVisible: false, searchFocus: false })
  },

  onSearchInput(e) {
    this.setData({ searchKeyword: e.detail.value })
  },

  onClearKeyword() {
    this.setData({ searchKeyword: '', searchFocus: true })
  },

  onSearchConfirm() {
    var kw = this.data.searchKeyword.trim()
    if (!kw) return
    this._saveRecent(kw)
    this.setData({
      searchVisible: false,
      searchFocus: false,
      hasSearched: true,
      executedKeyword: kw,
      page: 1,
      resultList: [],
      totalCount: 0
    })
    this._performSearch()
  },

  onTapRecent(e) {
    var kw = e.currentTarget.dataset.keyword
    this._saveRecent(kw)
    this.setData({
      searchVisible: false,
      searchFocus: false,
      hasSearched: true,
      executedKeyword: kw,
      page: 1,
      resultList: [],
      totalCount: 0
    })
    this._performSearch()
  },

  onTapBrand(e) {
    var brand = e.currentTarget.dataset.brand
    this._saveRecent(brand)
    this.setData({
      searchVisible: false,
      searchFocus: false,
      hasSearched: true,
      executedKeyword: brand,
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

  _saveRecent(keyword) {
    var searches = wx.getStorageSync('recentSearches') || []
    searches = searches.filter(function (item) { return item !== keyword })
    searches.unshift(keyword)
    searches = searches.slice(0, 10)
    wx.setStorageSync('recentSearches', searches)
    this.setData({ recentSearches: searches })
  },

  // ========================================
  // 风险类型筛选
  // ========================================
  onSelectCategory(e) {
    var value = e.currentTarget.dataset.value
    var newValue = (this.data.activeCategory === value) ? '' : value
    this.setData({
      activeCategory: newValue,
      page: 1,
      resultList: []
    })
    this._performSearch()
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
  // 搜索结果
  // ========================================
  onTapResult(e) {
    var id = e.currentTarget.dataset.id
    if (id) wx.navigateTo({ url: '/pages/detail/detail?id=' + id })
  },

  onLoadMore() {
    if (!this.data.hasMore || this.data.loading) return
    this.setData({ page: this.data.page + 1 })
    this._performSearch(true)
  },

  onBackToHome() {
    this.setData({ hasSearched: false, resultList: [], totalCount: 0, activeCategory: '' })
  },

  // ========================================
  // 搜索请求
  // ========================================
  _performSearch(append) {
    if (append === undefined) append = false
    this.setData({ loading: true })

    var params = {
      keyword: this.data.executedKeyword,
      page: this.data.page
    }

    if (this.data.activeCategory) {
      params.category = this.data.activeCategory
    }

    if (this.data.activeSort !== 'default') {
      params.sort = this.data.activeSort
    }

    if (this.data.currentLocation && this.data.currentLocation.lat != null) {
      params.lat = this.data.currentLocation.lat
      params.lng = this.data.currentLocation.lng
    }

    var self = this
    api.searchHotels(params)
      .then(function (data) {
        var newItems = self._transformResultItems(data.items || [])
        self.setData({
          loading: false,
          resultList: append ? self.data.resultList.concat(newItems) : newItems,
          totalCount: data.total || 0,
          hasMore: data.has_more || false
        })
      })
      .catch(function (err) {
        self.setData({ loading: false })
        wx.showToast({ title: err.message || '搜索失败，请重试', icon: 'none' })
      })
  },

  _transformResultItems(hotels) {
    var tagClassMap = { '安全': 'tag-safety', '卫生': 'tag-hygiene', '价格': 'tag-price', '服务': 'tag-service', '正面': 'tag-positive' }
    var self = this
    return (hotels || []).map(function (hotel) {
      var item = {
        id: hotel.id, name: hotel.name, brand: hotel.brand, city: hotel.city,
        sentiment_tags: (hotel.sentiment_tags || []).map(function (t) {
          return { label: t, cls: tagClassMap[t] || 'tag-default' }
        }),
        sentiment_count: hotel.sentiment_count || 0,
        distance: null, distanceText: ''
      }
      if (hotel.distance != null) {
        item.distance = hotel.distance
        item.distanceText = location.formatDistance(hotel.distance)
      } else if (self.data.currentLocation && hotel.lat != null && hotel.lng != null) {
        var dist = location.calcDistance(self.data.currentLocation.lat, self.data.currentLocation.lng, hotel.lat, hotel.lng)
        if (dist != null) { item.distance = dist; item.distanceText = location.formatDistance(dist) }
      }
      return item
    })
  },

  // ========================================
  // 位置
  // ========================================
  onOpenCitySelector() {
    this.setData({ citySelectorVisible: true, filteredCities: this.data.allCities, citySearchKeyword: '' })
  },

  onCloseCitySelector() {
    this.setData({ citySelectorVisible: false })
  },

  onCitySearchInput(e) {
    var keyword = e.detail.value.trim()
    var filtered = this.data.allCities
    if (keyword) {
      filtered = this.data.allCities.filter(function (c) { return c.name.indexOf(keyword) !== -1 })
    }
    this.setData({ citySearchKeyword: keyword, filteredCities: filtered })
  },

  onSelectCity(e) {
    var city = e.currentTarget.dataset.city
    this.setData({ currentCity: city, citySelectorVisible: false })
    app.globalData.currentCity = city
    this._buildCityList()
  },

  onRequestPreciseLocation() {
    var that = this
    location.requestPreciseLocation()
      .then(function (data) {
        var loc = { lat: data.lat, lng: data.lng, city: data.city || '', province: data.province || '', precise: true }
        app.globalData.currentLocation = loc
        if (data.city) app.globalData.currentCity = data.city
        that.setData({ hasPreciseLocation: true, currentLocation: loc, currentCity: data.city || that.data.currentCity, citySelectorVisible: false })
        that._buildCityList()
      })
      .catch(function (err) {
        var msg = (err.errMsg && err.errMsg.indexOf('auth deny') !== -1) ? '需要位置权限才能使用距离功能，请在设置中开启' : '获取位置失败，请重试'
        wx.showToast({ title: msg, icon: 'none', duration: 2500 })
      })
  }
})
