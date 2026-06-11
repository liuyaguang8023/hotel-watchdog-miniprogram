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
      '微博': '🐦', '小红书': '📕', '抖音': '🎵', '黑猫投诉': '📱',
      '大众点评': '🍽', '携程': '📘', '美团': '🟢', '飞猪': '🐷'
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
    const h = now.getHours().toString().padStart(2, '0')
    const m = now.getMinutes().toString().padStart(2, '0')
    this.setData({ lastUpdateTime: h + ':' + m + ' 更新' })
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
      resultList: [],
      categoryPanelVisible: false,
      sortPanelVisible: false
    })
    this._performSearch()
  },

  // ========================================
  // 结果页
  // ========================================
  onTapResult(e) {
    const id = e.detail.id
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
  _performSearch(append) {
    if (append === undefined) append = false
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
            ? this.data.resultList.concat(newItems)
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
      '微博': '🐦', '小红书': '📕', '抖音': '🎵', '黑猫投诉': '📱',
      '大众点评': '🍽', '携程': '📘', '美团': '🟢', '飞猪': '🐷'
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
