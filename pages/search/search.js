const api = require('../../utils/api')

Page({
  data: {
    keyword: '',
    loading: false,
    hotels: [],
    totalCount: 0,
    hasMore: false,
    page: 1,
    violationFilter: '',

    // 违规类型筛选
    filterCategories: [
      { label: '全部', value: 'all' },
      { label: '安全类', value: 'safety', dotColor: '#DC2626' },
      { label: '卫生类', value: 'hygiene', dotColor: '#EA580C' },
      { label: '价格类', value: 'price', dotColor: '#CA8A04' }
    ],
    activeCategory: 'all',

    // 排序
    sortOptions: [
      { label: '综合排序', value: 'default' },
      { label: '违规次数最多', value: 'violation_desc' },
      { label: '违规次数最少', value: 'violation_asc' },
      { label: '最近处罚优先', value: 'recent' }
    ],
    activeSort: 'default',
    sortLabel: '排序',

    // 筛选面板
    filterPanelVisible: false,

    // 地区筛选
    selectedRegion: [],
    regionDisplay: '全国'
  },

  onLoad(options) {
    const keyword = options.keyword ? decodeURIComponent(options.keyword) : ''
    const province = options.province ? decodeURIComponent(options.province) : ''
    const city = options.city ? decodeURIComponent(options.city) : ''
    const district = options.district ? decodeURIComponent(options.district) : ''

    // 构建地区信息
    const region = []
    if (province) region.push(province)
    if (city) region.push(city)
    if (district) region.push(district)

    const displayKeyword = keyword || city || province || ''
    const regionDisplay = region.length > 0 ? region.join(' ') : '全国'

    this.setData({
      keyword: displayKeyword,
      selectedRegion: region,
      regionDisplay
    })

    if (displayKeyword || region.length > 0) {
      this._performSearch()
    }
  },

  // 返回搜索
  onBackToSearch() {
    wx.navigateBack()
  },

  // 违规类型筛选
  onFilterCategory(e) {
    const value = e.currentTarget.dataset.value
    this.setData({
      activeCategory: value,
      page: 1,
      hotels: []
    })
    this._performSearch()
  },

  // 地区筛选变更
  onRegionChange(e) {
    const region = e.detail.value  // [province, city, district]
    const display = region.join(' ')
    this.setData({
      selectedRegion: region,
      regionDisplay: display,
      page: 1,
      hotels: []
    })
    this._performSearch()
  },

  // 排序面板
  onToggleFilterPanel() {
    this.setData({ filterPanelVisible: true })
  },

  onCloseFilterPanel() {
    this.setData({ filterPanelVisible: false })
  },

  onSelectSort(e) {
    const value = e.currentTarget.dataset.value
    const option = this.data.sortOptions.find(o => o.value === value)
    this.setData({
      activeSort: value,
      sortLabel: option ? option.label : '排序'
    })
  },

  onResetFilter() {
    this.setData({
      activeSort: 'default',
      sortLabel: '排序',
      activeCategory: 'all',
      selectedRegion: [],
      regionDisplay: '全国',
      page: 1,
      hotels: []
    })
    this._performSearch()
  },

  onConfirmFilter() {
    this.setData({
      filterPanelVisible: false,
      page: 1,
      hotels: []
    })
    this._performSearch()
  },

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

  // 返回首页
  onBackToHome() {
    wx.navigateBack()
  },

  // 搜索请求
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

    api.searchHotels(params)
      .then(data => {
        this.setData({
          loading: false,
          hotels: append
            ? [...this.data.hotels, ...data.hotels]
            : data.hotels,
          totalCount: data.total,
          hasMore: data.hasMore,
          violationFilter: this.data.activeCategory !== 'all'
            ? this.data.filterCategories.find(c => c.value === this.data.activeCategory)?.label
            : ''
        })
      })
      .catch(err => {
        console.error('搜索失败:', err)
        this.setData({ loading: false })
        wx.showToast({ title: err.message || '搜索失败，请重试', icon: 'none' })
      })
  },
})
