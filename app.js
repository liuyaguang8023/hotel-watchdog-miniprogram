App({
  onLaunch() {
    const systemInfo = wx.getSystemInfoSync()
    this.globalData.systemInfo = systemInfo
    // 从后台加载配置（品牌、城市列表等）
    this._loadRemoteConfig()
    this._loadFuzzyLocation()
  },

  _loadRemoteConfig() {
    const api = require('./utils/api')
    api.getMiniappConfig().then(config => {
      if (config) {
        // 转换后台返回的数组为前端需要的 [{name}] 格式
        const brands = (config.hot_brands || []).map(b => ({ name: b }))
        const cities = (config.hot_cities || []).map((c, i) => ({ name: c, id: 'city_' + i }))
        if (brands.length > 0) {
          this.globalData.hotBrands = brands
        }
        if (cities.length > 0) {
          this.globalData.hotCities = cities
        }
        if (config.sentiment_categories) {
          const cats = {}
          for (const key in config.sentiment_categories) {
            const item = config.sentiment_categories[key]
            cats[key] = { label: item.label, color: item.color }
          }
          this.globalData.sentimentCategories = cats
        }
      }
    }).catch(() => {
      // 保留默认值，加载失败不影响使用
    })
  },

  _loadFuzzyLocation() {
    var location = require('./utils/location')
    var that = this
    location.getFuzzyCity()
      .then(function (data) {
        if (data.city) {
          that.globalData.currentCity = data.city
        }
        if (data.lat != null && data.lng != null) {
          that.globalData.currentLocation = {
            lat: data.lat,
            lng: data.lng,
            city: data.city || '',
            province: data.province || '',
            precise: false
          }
        }
      })
      .catch(function () {
        // 模糊定位失败不影响使用，用户可手动选城市
      })
      .then(function () {
        // 模糊定位完成后，尝试精确定位（启动时自动请求授权）
        that._requestPreciseLocation()
      })
  },

  _requestPreciseLocation() {
    var location = require('./utils/location')
    var that = this
    location.requestPreciseLocation()
      .then(function (data) {
        that.globalData.currentLocation = {
          lat: data.lat,
          lng: data.lng,
          city: data.city || '',
          province: data.province || '',
          precise: true
        }
        if (data.city) {
          that.globalData.currentCity = data.city
        }
      })
      .catch(function () {
        // 精确定位失败（用户拒绝授权等），保持模糊定位结果
      })
  },

  globalData: {
    systemInfo: null,
    apiBaseUrl: 'http://127.0.0.1:8080',
    currentCity: null,
    currentLocation: null,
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
