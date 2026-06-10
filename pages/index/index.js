const app = getApp()

Page({
  data: {
    searchKeyword: '',
    searchFocused: false,
    hotCities: [],
    hotSearches: [
      '如家酒店',
      '七天连锁',
      '万豪酒店',
      '希尔顿',
      '洲际酒店',
      '锦江之星'
    ],
    recentSearches: []
  },

  onLoad() {
    // 加载热门城市
    this.setData({
      hotCities: app.globalData.hotCities
    })
    // 加载最近搜索记录
    this._loadRecentSearches()
  },

  onShow() {
    // 每次显示页面时刷新最近搜索
    this._loadRecentSearches()
  },

  // ========================================
  // 搜索框事件
  // ========================================
  onSearchInput(e) {
    this.setData({ searchKeyword: e.detail.value })
  },

  onSearchFocus() {
    this.setData({ searchFocused: true })
  },

  onSearchBlur() {
    this.setData({ searchFocused: false })
  },

  onSearchTap() {
    this.setData({ searchFocused: true })
  },

  onClearSearch() {
    this.setData({ searchKeyword: '', searchFocused: false })
  },

  onSearchConfirm(e) {
    const keyword = e.detail.value || this.data.searchKeyword
    if (!keyword.trim()) return
    this._saveSearch(keyword)
    this._navigateToSearch(keyword)
  },

  // 热门搜索
  onTapHotSearch(e) {
    const keyword = e.currentTarget.dataset.keyword
    this._saveSearch(keyword)
    this._navigateToSearch(keyword)
  },

  // 城市选择（热门城市快捷入口）
  onTapCity(e) {
    const city = e.currentTarget.dataset.city
    // 跳转到搜索结果页，按城市筛选
    wx.navigateTo({
      url: `/pages/search/search?city=${encodeURIComponent(city.name)}`
    })
  },

  // 历史记录
  onTapHistory(e) {
    const keyword = e.currentTarget.dataset.keyword
    this._navigateToSearch(keyword)
  },

  onClearHistory() {
    wx.showModal({
      title: '清除记录',
      content: '确定要清除所有搜索记录吗？',
      success: (res) => {
        if (res.confirm) {
          wx.removeStorageSync('recentSearches')
          this.setData({ recentSearches: [] })
        }
      }
    })
  },

  // 跳转到搜索结果页
  _navigateToSearch(keyword) {
    wx.navigateTo({
      url: `/pages/search/search?keyword=${encodeURIComponent(keyword)}`
    })
  },

  // 保存搜索记录
  _saveSearch(keyword) {
    let searches = wx.getStorageSync('recentSearches') || []
    // 去重
    searches = searches.filter(item => item !== keyword)
    // 放到最前面
    searches.unshift(keyword)
    // 最多保留 20 条
    searches = searches.slice(0, 20)
    wx.setStorageSync('recentSearches', searches)
  },

  // 加载最近搜索
  _loadRecentSearches() {
    const searches = wx.getStorageSync('recentSearches') || []
    this.setData({ recentSearches: searches })
  }
})
