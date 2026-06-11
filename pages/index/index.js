const api = require('../../utils/api')

const app = getApp()

Page({
  data: {
    // 搜索
    searchKeyword: '',
    searchFocused: false,
    inputFocus: false,
    hasSearched: false,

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
    // 品牌来自远程 + 本地兜底
    this.setData({
      hotBrands: (app.globalData.hotBrands || []).slice(0, 8),
      hotCities: (app.globalData.hotCities || []).slice(0, 8),
      recentSearches: wx.getStorageSync('recentSearches') || []
    })
  },

  onShow() {
    // 每次显示时刷新最近搜索
    const recent = wx.getStorageSync('recentSearches') || []
    if (recent.length !== this.data.recentSearches.length ||
        recent.some((v, i) => v !== this.data.recentSearches[i])) {
      this.setData({ recentSearches: recent })
    }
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
      searchCity: '',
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
      searchCity: '',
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
    // 设置城市后直接搜索，不清空 keyword（品牌+城市可组合）
    this.setData({
      searchKeyword: '',
      searchCity: city,
      hasSearched: true,
      page: 1,
      resultList: [],
      totalCount: 0
    })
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
    return (hotels || []).map(hotel => ({
      id: hotel.id,
      name: hotel.name,
      brand: hotel.brand,
      city: hotel.city,
      sentiment_tags: (hotel.sentiment_tags || []).map(function(t) {
        return { label: t, cls: tagClassMap[t] || 'tag-default' }
      }),
      sentiment_count: hotel.sentiment_count || 0,
    }))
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
