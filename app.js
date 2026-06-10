App({
  onLaunch() {
    // 获取系统信息，用于安全区适配
    const systemInfo = wx.getSystemInfoSync()
    this.globalData.systemInfo = systemInfo
  },

  globalData: {
    systemInfo: null,
    // 后台 API 地址（上线时改为生产域名）
    apiBaseUrl: 'https://your-domain.com',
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
    // 违规类型映射
    violationCategories: {
      safety: { label: '安全类', color: 'safety' },
      hygiene: { label: '卫生类', color: 'hygiene' },
      price: { label: '价格类', color: 'price' }
    }
  }
})
