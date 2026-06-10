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

  // 搜索请求（模拟数据）
  _performSearch(append = false) {
    this.setData({ loading: true })

    // 模拟网络请求延迟
    setTimeout(() => {
      const mockHotels = this._getMockData()

      this.setData({
        loading: false,
        hotels: append
          ? [...this.data.hotels, ...mockHotels]
          : mockHotels,
        totalCount: mockHotels.length > 0 ? (append ? this.data.totalCount + mockHotels.length : mockHotels.length + 5) : 0,
        hasMore: mockHotels.length >= 10,
        violationFilter: this.data.activeCategory !== 'all'
          ? this.data.filterCategories.find(c => c.value === this.data.activeCategory)?.label
          : ''
      })
    }, 600)
  },

  // 模拟酒店数据
  _getMockData() {
    return [
      {
        id: '1',
        name: '如家酒店（北京王府井店）',
        address: '北京市东城区王府井大街218号',
        brand: '如家酒店集团',
        violationCount: 3,
        tags: [
          { type: 'safety', label: '消防违规', category: 'safety' },
          { type: 'hygiene', label: '卫生不合格', category: 'hygiene' },
          { type: 'price', label: '价格欺诈', category: 'price' }
        ],
        source: '北京市卫健委'
      },
      {
        id: '2',
        name: '七天连锁酒店（上海外滩店）',
        address: '上海市黄浦区中山东一路18号',
        brand: '七天酒店集团',
        violationCount: 1,
        tags: [
          { type: 'hygiene', label: '卫生检查不合格', category: 'hygiene' }
        ],
        source: '上海市市场监管局'
      },
      {
        id: '3',
        name: '锦江之星（广州天河店）',
        address: '广州市天河区天河路228号',
        brand: '锦江国际集团',
        violationCount: 0,
        tags: [],
        source: ''
      }
    ]
  }
})
