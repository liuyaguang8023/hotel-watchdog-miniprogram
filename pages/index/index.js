const location = require('../../utils/location')
const app = getApp()

Page({
  data: {
    currentCity: '',
    hasPreciseLocation: false,
    citySelectorVisible: false,
    allCities: [],
    filteredCities: [],
    citySearchKeyword: ''
  },

  onLoad() {
    var loc = app.globalData.currentLocation
    var city = app.globalData.currentCity || ''
    this.setData({
      currentCity: city,
      hasPreciseLocation: !!(loc && loc.precise)
    })
    this._buildCityList()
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

  onGoSearch() {
    wx.navigateTo({ url: '/pages/search/search' })
  },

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
      citySelectorVisible: false
    })
    app.globalData.currentCity = city
    this._buildCityList()
  },

  onRequestPreciseLocation() {
    var that = this
    location.requestPreciseLocation()
      .then(function (data) {
        var loc = {
          lat: data.lat, lng: data.lng,
          city: data.city || '',
          province: data.province || '',
          precise: true
        }
        app.globalData.currentLocation = loc
        if (data.city) app.globalData.currentCity = data.city
        that.setData({
          hasPreciseLocation: true,
          currentCity: data.city || that.data.currentCity,
          citySelectorVisible: false
        })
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
