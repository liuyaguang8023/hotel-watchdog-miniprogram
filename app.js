App({
  onLaunch() {
    // 获取系统信息，用于安全区适配
    const systemInfo = wx.getSystemInfoSync()
    this.globalData.systemInfo = systemInfo
  },

  globalData: {
    systemInfo: null,
    // 后台 API 地址（上线时改为生产域名）
    apiBaseUrl: 'http://localhost:8080',
    // 热门城市数据
    hotCities: [
      { name: '北京', id: 'beijing' },
      { name: '上海', id: 'shanghai' },
      { name: '广州', id: 'guangzhou' },
      { name: '深圳', id: 'shenzhen' },
      { name: '成都', id: 'chengdu' },
      { name: '杭州', id: 'hangzhou' },
      { name: '三亚', id: 'sanya' },
      { name: '丽江', id: 'lijiang' },
      { name: '厦门', id: 'xiamen' }
    ],
    // 舆情类型映射
    sentimentCategories: {
      negative: { label: '负面舆情', color: 'negative' },
      neutral: { label: '中性舆情', color: 'neutral' },
      positive: { label: '正面舆情', color: 'positive' }
    }
  }
})
