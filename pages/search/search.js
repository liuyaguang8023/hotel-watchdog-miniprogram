const api = require('../../utils/api')
const location = require('../../utils/location')
const app = getApp()

Page({
  data: {
    // 搜索
    keyword: '',
    searchKeyword: '',
    searchFocused: false,
    autoFocus: false,
    hasSearched: false,

    // 加载
    loading: false,
    hotels: [],
    totalCount: 0,
    hasMore: false,
    page: 1,

    // 舆情类型筛选
    filterCategories: [
      { label: '全部', value: 'all' },
      { label: '负面舆情', value: 'negative', dotColor: '#DC2626' },
      { label: '中性舆情', value: 'neutral', dotColor: '#EA580C' },
      { label: '正面舆情', value: 'positive', dotColor: '#16A34A' }
    ],
    activeCategory: 'all',
    categoryLabel: '类型',
    categoryDropdownOpen: false,

    // 排序
    sortOptions: [
      { label: '综合排序', value: 'default' },
      { label: '舆情热度最高', value: 'influence_desc' },
      { label: '舆情热度最低', value: 'influence_asc' },
      { label: '最近发布优先', value: 'recent' }
    ],
    activeSort: 'default',
    sortLabel: '排序',
    sortPanelVisible: false,

    // 地区筛选
    selectedRegion: [],
    regionDisplay: '全国',

    // 位置
    currentLocation: null,
    hasPreciseLocation: false,
    currentCity: '',
    citySelectorVisible: false,
    allCities: [],
    filteredCities: [],
    citySearchKeyword: '',

    // 搜索建议
    recentSearches: [],
    hotSearches: [
      { name: '汉庭酒店' },
      { name: '如家酒店' },
      { name: '7天连锁酒店' },
      { name: '全季酒店' },
      { name: '维也纳酒店' },
      { name: '锦江之星' }
    ]
  },

  onLoad(options) {
    const keyword = options.keyword ? decodeURIComponent(options.keyword) : ''
    const province = options.province ? decodeURIComponent(options.province) : ''
    const city = options.city ? decodeURIComponent(options.city) : ''
    const district = options.district ? decodeURIComponent(options.district) : ''
    const category = options.category || 'all'
    const categoryLabel = options.categoryLabel ? decodeURIComponent(options.categoryLabel) : ''

    // 构建地区信息
    const region = []
    if (province) region.push(province)
    if (city) region.push(city)
    if (district) region.push(district)

    const regionDisplay = region.length > 0 ? region.join(' ') : '全国'
    const displayCategoryLabel = categoryLabel || this.data.categoryLabel

    this.setData({
      keyword,
      searchKeyword: keyword,
      selectedRegion: region,
      regionDisplay,
      activeCategory: category,
      categoryLabel: displayCategoryLabel,
      // 如果有关键词或筛选条件，自动聚焦到输入框方便修改
      autoFocus: !!keyword
    })

    // 同步位置信息
    var loc = app.globalData.currentLocation
    var currentCity = app.globalData.currentCity || ''
    this.setData({
      currentLocation: loc || null,
      hasPreciseLocation: !!(loc && loc.precise),
      currentCity: currentCity
    })
    this._buildCityList()

    // 加载搜索历史
    this._loadRecentSearches()

    // 有搜索条件时执行搜索
    if (keyword || region.length > 0 || category !== 'all') {
      this._performSearch()
    }
  },

  onShow() {
    this._loadRecentSearches()
    var city = app.globalData.currentCity || ''
    if (city !== this.data.currentCity) {
      this.setData({ currentCity: city })
      this._buildCityList()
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

  // ========================================
  // 城市选择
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

  onSelectSearchCity(e) {
    var city = e.currentTarget.dataset.city
    this.setData({ currentCity: city, citySelectorVisible: false })
    app.globalData.currentCity = city
    this._buildCityList()
  },

  // ========================================
  // 搜索栏
  // ========================================
  onSearchInput(e) {
    this.setData({ searchKeyword: e.detail.value })
  },

  onSearchFocus() {
    this.setData({ searchFocused: true })
  },

  onSearchBlur() {
    // 延迟收起，让建议项点击事件先触发
    setTimeout(() => {
      this.setData({ searchFocused: false })
    }, 200)
  },

  onClearSearch() {
    this.setData({
      searchKeyword: '',
      keyword: '',
      searchFocused: true
    })
  },

  onSearchConfirm() {
    const keyword = this.data.searchKeyword.trim()
    if (!keyword) {
      wx.showToast({ title: '请输入酒店名称', icon: 'none' })
      return
    }
    this.setData({
      keyword,
      searchFocused: false,
      page: 1,
      hotels: [],
      hasSearched: true
    })
    this._saveSearch(keyword)
    this._performSearch()
  },

  // 点击搜索建议
  onTapSuggestion(e) {
    const keyword = e.currentTarget.dataset.keyword
    this.setData({
      keyword,
      searchKeyword: keyword,
      searchFocused: false,
      page: 1,
      hotels: [],
      hasSearched: true
    })
    this._saveSearch(keyword)
    this._performSearch()
  },

  // 返回上一页
  onBackToSearch() {
    wx.navigateBack()
  },

  // ========================================
  // 筛选
  // ========================================

  // 舆情类型下拉
  onToggleCategoryDropdown() {
    this.setData({ categoryDropdownOpen: !this.data.categoryDropdownOpen })
  },

  onSelectCategory(e) {
    const value = e.currentTarget.dataset.value
    const item = this.data.filterCategories.find(c => c.value === value)
    this.setData({
      activeCategory: value,
      categoryLabel: item ? item.label : '类型',
      categoryDropdownOpen: false,
      page: 1,
      hotels: []
    })
    this._performSearch()
  },

  // 地区筛选变更
  onRegionChange(e) {
    const region = e.detail.value
    const display = region.filter(Boolean).join(' ') || '全国'
    this.setData({
      selectedRegion: region,
      regionDisplay: display,
      page: 1,
      hotels: []
    })
    this._performSearch()
  },

  // 排序面板
  onToggleSortPanel() {
    this.setData({ sortPanelVisible: true })
  },

  onCloseSortPanel() {
    this.setData({ sortPanelVisible: false })
  },

  onSelectSort(e) {
    const value = e.currentTarget.dataset.value
    const option = this.data.sortOptions.find(o => o.value === value)
    this.setData({
      activeSort: value,
      sortLabel: option ? option.label : '排序'
    })
  },

  onConfirmSort() {
    this.setData({
      sortPanelVisible: false,
      page: 1,
      hotels: []
    })
    this._performSearch()
  },

  // 重置所有筛选
  onResetFilter() {
    this.setData({
      activeCategory: 'all',
      categoryLabel: '类型',
      categoryDropdownOpen: false,
      activeSort: 'default',
      sortLabel: '排序',
      selectedRegion: [],
      regionDisplay: '全国',
      page: 1,
      hotels: []
    })
    this._performSearch()
  },

  // ========================================
  // 搜索结果
  // ========================================

  // 酒店详情
  onHotelTap(e) {
    const { hotel } = e.detail
    wx.navigateTo({
      url: `/pages/detail/detail?id=${hotel.id}`
    })
  },

  // 加载更多
  onLoadMore() {
    if (!this.data.hasMore || this.data.loading) return
    this.setData({ page: this.data.page + 1 })
    this._performSearch(true)
  },

  // ========================================
  // 搜索历史
  // ========================================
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

  // ========================================
  // 搜索请求
  // ========================================
  _performSearch(append = false) {
    this.setData({ loading: true })

    const params = {
      keyword: this.data.keyword,
      page: this.data.page,
      category: this.data.activeCategory
    }

    // 地区参数
    if (this.data.selectedRegion.length > 0) {
      params.city = this.data.selectedRegion[1] || this.data.selectedRegion[0]
      params.province = this.data.selectedRegion[0]
    }

    // 排序映射
    if (this.data.activeSort !== 'default') {
      params.sort = this.data.activeSort
    }

    // 传入精确定位坐标
    if (this.data.currentLocation && this.data.currentLocation.lat != null) {
      params.lat = this.data.currentLocation.lat
      params.lng = this.data.currentLocation.lng
    }

    var self = this
    api.searchHotels(params)
      .then(function (data) {
        var hotels = (data.hotels || []).map(function (hotel) {
          // 设置距离：优先使用后端返回值，其次客户端计算
          if (hotel.distance != null) {
            hotel.distanceText = location.formatDistance(hotel.distance)
          } else {
            hotel.distance = null
            hotel.distanceText = ''
          }
          if (!hotel.distanceText && self.data.currentLocation && hotel.lat != null && hotel.lng != null) {
            var dist = location.calcDistance(
              self.data.currentLocation.lat,
              self.data.currentLocation.lng,
              hotel.lat,
              hotel.lng
            )
            if (dist != null) {
              hotel.distance = dist
              hotel.distanceText = location.formatDistance(dist)
            }
          }
          return hotel
        })
        self.setData({
          loading: false,
          hotels: append
            ? self.data.hotels.concat(hotels)
            : hotels,
          totalCount: data.total,
          hasMore: data.has_more
        })
      })
      .catch(function (err) {
        console.error('搜索失败:', err)
        self.setData({ loading: false })
        wx.showToast({ title: err.message || '搜索失败，请重试', icon: 'none' })
      })
  },

  // ========================================
  // 搜索记录存储
  // ========================================
  _saveSearch(keyword) {
    let searches = wx.getStorageSync('recentSearches') || []
    searches = searches.filter(item => item !== keyword)
    searches.unshift(keyword)
    searches = searches.slice(0, 10)
    wx.setStorageSync('recentSearches', searches)
    this.setData({ recentSearches: searches })
  },

  _loadRecentSearches() {
    const searches = wx.getStorageSync('recentSearches') || []
    this.setData({ recentSearches: searches })
  }
})
