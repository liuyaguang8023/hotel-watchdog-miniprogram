App({
  onLaunch() {
    const systemInfo = wx.getSystemInfoSync()
    this.globalData.systemInfo = systemInfo
  },

  globalData: {
    systemInfo: null,
    apiBaseUrl: 'http://127.0.0.1:8080',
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
    hotBrands: [
      { name: '希尔顿' },
      { name: '万豪' },
      { name: '洲际' },
      { name: '凯悦' },
      { name: '四季' },
      { name: '文华东方' },
      { name: '君悦' },
      { name: '丽思卡尔顿' }
    ],
    sentimentCategories: {
      negative: { label: '负面舆情', color: '#DC2626' },
      neutral: { label: '中性舆情', color: '#CA8A04' },
      positive: { label: '正面舆情', color: '#16A34A' }
    }
  }
})
