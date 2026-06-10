const app = getApp()

Page({
  data: {
    searchKeyword: '',
    searchFocused: false,
    feedPaused: false,
    lastUpdateTime: '2 分钟前',

    // 舆情滚动数据
    sentimentItems: [
      {
        id: 1,
        type: 'safety',
        hotel: '北京朝阳区·丽都假日酒店',
        desc: '网友发帖称该酒店消防通道堆放杂物，存在安全隐患，引发广泛关注',
        tagLabel: '安全隐患',
        time: '12 分钟前'
      },
      {
        id: 2,
        type: 'hygiene',
        hotel: '上海浦东新区·锦江之星陆家嘴店',
        desc: '住客在小红书曝光客房床单有污渍、杯具未清洗，获数千点赞转发',
        tagLabel: '卫生问题',
        time: '28 分钟前'
      },
      {
        id: 3,
        type: 'price',
        hotel: '广州天河区·某连锁酒店天河城店',
        desc: '多位网友在微博吐槽该酒店节假日涨价3倍，涉嫌价格欺诈',
        tagLabel: '价格争议',
        time: '43 分钟前'
      },
      {
        id: 4,
        type: 'safety',
        hotel: '深圳南山区·如家精选科技园店',
        desc: '抖音视频曝光该店电梯故障频发，住客被困20分钟无人处理',
        tagLabel: '安全事故',
        time: '1 小时前'
      },
      {
        id: 5,
        type: 'hygiene',
        hotel: '杭州西湖区·格林豪泰西湖大道店',
        desc: '大众点评多条差评反映房间有异味、空调不制冷，评分降至3.2',
        tagLabel: '服务投诉',
        time: '2 小时前'
      },
      {
        id: 6,
        type: 'price',
        hotel: '成都锦江区·某精品酒店春熙路店',
        desc: '新闻媒体报道该酒店刷单炒信，涉嫌虚假宣传被市场监管局立案',
        tagLabel: '虚假宣传',
        time: '3 小时前'
      }
    ],

    // 快捷分类
    categoryItems: [
      { type: 'safety', icon: '🛡️', label: '安全违规' },
      { type: 'hygiene', icon: '🧹', label: '卫生违规' },
      { type: 'price', icon: '💰', label: '价格违规' },
      { type: 'all', icon: '📋', label: '全部类型' }
    ],

    // 热门搜索排行
    hotSearches: [
      { rank: 1, name: '汉庭酒店', violationCount: 12 },
      { rank: 2, name: '如家酒店', violationCount: 23 },
      { rank: 3, name: '7天连锁酒店', violationCount: 18 },
      { rank: 4, name: '全季酒店', violationCount: 5 },
      { rank: 5, name: '维也纳酒店', violationCount: 9 }
    ],

    recentSearches: []
  },

  onLoad() {
    this._loadRecentSearches()
  },

  onShow() {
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

  onSearchConfirm() {
    const keyword = this.data.searchKeyword.trim()
    if (!keyword) {
      wx.showToast({ title: '请输入酒店名称', icon: 'none' })
      return
    }
    this._saveSearch(keyword)
    this._navigateToSearch(keyword)
  },

  // ========================================
  // 舆情滚动 — 手指触摸时暂停滚动
  // ========================================
  onFeedTouchStart() {
    this.setData({ feedPaused: true })
  },

  onFeedTouchEnd() {
    this.setData({ feedPaused: false })
  },

  onTapSentiment(e) {
    const id = e.currentTarget.dataset.id
    wx.showToast({ title: '舆情详情开发中', icon: 'none' })
  },

  // ========================================
  // 快捷分类 — 点击跳转搜索结果页（筛选类型）
  // ========================================
  onTapCategory(e) {
    const type = e.currentTarget.dataset.type
    const label = this.data.categoryItems.find(c => c.type === type)?.label || ''
    if (type === 'all') {
      wx.navigateTo({ url: '/pages/search/search' })
    } else {
      wx.navigateTo({
        url: `/pages/search/search?category=${type}&categoryLabel=${encodeURIComponent(label)}`
      })
    }
  },

  // ========================================
  // 热门搜索 — 点击跳转搜索结果
  // ========================================
  onTapHotSearch(e) {
    const keyword = e.currentTarget.dataset.keyword
    this._saveSearch(keyword)
    this._navigateToSearch(keyword)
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
  // 内部方法
  // ========================================
  _navigateToSearch(keyword) {
    wx.navigateTo({
      url: `/pages/search/search?keyword=${encodeURIComponent(keyword)}`
    })
  },

  _saveSearch(keyword) {
    let searches = wx.getStorageSync('recentSearches') || []
    searches = searches.filter(item => item !== keyword)
    searches.unshift(keyword)
    searches = searches.slice(0, 20)
    wx.setStorageSync('recentSearches', searches)
  },

  _loadRecentSearches() {
    const searches = wx.getStorageSync('recentSearches') || []
    this.setData({ recentSearches: searches })
  }
})
