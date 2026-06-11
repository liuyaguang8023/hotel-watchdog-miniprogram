const location = require('../../utils/location')
const app = getApp()

Page({
  data: {
    // 位置
    currentCity: '',
    hasPreciseLocation: false,
    citySelectorVisible: false,
    allCities: [],
    filteredCities: [],
    citySearchKeyword: '',
    // 搜索面板
    searchVisible: false,
    searchKeyword: '',
    searchFocus: false,
    // 建议
    hotBrands: [],
    recentSearches: []
  },

  onLoad() {
    var loc = app.globalData.currentLocation
    var city = app.globalData.currentCity || ''
    this.setData({
      currentCity: city,
      hasPreciseLocation: !!(loc && loc.precise),
      hotBrands: (app.globalData.hotBrands || []).slice(0, 8)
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
        hasPreciseLocation: !!(loc && loc.precise)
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
    this.setData({
      searchVisible: true,
      searchFocus: true,
      searchKeyword: ''
    })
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
    this.setData({ searchVisible: false, searchFocus: false })
    wx.navigateTo({ url: '/pages/search/search?keyword=' + encodeURIComponent(kw) })
  },

  onTapRecent(e) {
    var kw = e.currentTarget.dataset.keyword
    this._saveRecent(kw)
    this.setData({ searchVisible: false, searchFocus: false })
    wx.navigateTo({ url: '/pages/search/search?keyword=' + encodeURIComponent(kw) })
  },

  onTapBrand(e) {
    var brand = e.currentTarget.dataset.brand
    this._saveRecent(brand)
    this.setData({ searchVisible: false, searchFocus: false })
    wx.navigateTo({ url: '/pages/search/search?keyword=' + encodeURIComponent(brand) })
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
        that.setData({ hasPreciseLocation: true, currentCity: data.city || that.data.currentCity, citySelectorVisible: false })
        that._buildCityList()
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
  }
})
