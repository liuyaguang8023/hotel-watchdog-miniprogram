const app = getApp()

Page({
  data: {
    hotBrands: [],
    hotCities: [],
    recentSearches: []
  },

  onLoad() {
    this.setData({
      hotBrands: (app.globalData.hotBrands || []).slice(0, 8),
      hotCities: (app.globalData.hotCities || []).slice(0, 8),
      recentSearches: wx.getStorageSync('recentSearches') || []
    })
  },

  onShow() {
    var recent = wx.getStorageSync('recentSearches') || []
    if (recent.length !== this.data.recentSearches.length ||
        recent.some(function (v, i) { return v !== this.data.recentSearches[i] }.bind(this))) {
      this.setData({ recentSearches: recent })
    }
  },

  onGoSearch() {
    wx.navigateTo({ url: '/pages/search/search' })
  },

  onTapBrand(e) {
    var brand = e.currentTarget.dataset.brand
    this._saveToHistory(brand)
    wx.navigateTo({ url: '/pages/search/search?keyword=' + encodeURIComponent(brand) })
  },

  onTapCity(e) {
    var city = e.currentTarget.dataset.city
    wx.navigateTo({ url: '/pages/search/search?city=' + encodeURIComponent(city) })
  },

  onTapRecent(e) {
    var keyword = e.currentTarget.dataset.keyword
    wx.navigateTo({ url: '/pages/search/search?keyword=' + encodeURIComponent(keyword) })
  },

  onClearHistory() {
    wx.removeStorageSync('recentSearches')
    this.setData({ recentSearches: [] })
  },

  _saveToHistory(keyword) {
    var searches = wx.getStorageSync('recentSearches') || []
    searches = searches.filter(function (item) { return item !== keyword })
    searches.unshift(keyword)
    searches = searches.slice(0, 10)
    wx.setStorageSync('recentSearches', searches)
  }
})
