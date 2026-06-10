const api = require('../../utils/api')

Page({
  data: {
    hotelId: '',
    hotel: {
      name: '',
      address: '',
      brand: '',
      violationCount: 0
    },
    violationCounts: {
      safety: 0,
      hygiene: 0,
      price: 0
    },
    violations: [],
    isFollowed: false
  },

  onLoad(options) {
    const id = options.id || ''
    this.setData({ hotelId: id })

    // 加载酒店详情数据
    this._loadHotelDetail(id)
  },

  onShareAppMessage() {
    // 分享卡片：仅含酒店名 + 违规类型标签 + 违规次数
    const { hotel, violations } = this.data
    const catMap = { safety: '安全类', hygiene: '卫生类', price: '价格类' }
    const tagLabels = [...new Set(violations.map(v => catMap[v.category] || v.tagLabel))].slice(0, 3)

    return {
      title: `${hotel.name} - ${tagLabels.join('、')}共${hotel.violationCount}次违规记录`,
      path: `/pages/detail/detail?id=${this.data.hotelId}`
    }
  },

  // 关注
  onFollow() {
    const isFollowed = !this.data.isFollowed
    this.setData({ isFollowed })

    wx.showToast({
      title: isFollowed ? '已关注' : '已取消关注',
      icon: 'none',
      duration: 1500
    })
  },

  // 打开来源链接
  onOpenSource(e) {
    const url = e.currentTarget.dataset.url
    if (url) {
      wx.showModal({
        title: '外部链接',
        content: '即将打开政府公示页面',
        confirmText: '打开',
        success: (res) => {
          if (res.confirm) {
            // 微信小程序中打开 webview
            wx.navigateTo({
              url: `/pages/webview/webview?url=${encodeURIComponent(url)}`
            })
          }
        }
      })
    }
  },

  // 加载酒店详情
  _loadHotelDetail(id) {
    wx.showLoading({ title: '加载中...' })

    api.getHotelDetail(id)
      .then(data => {
        wx.hideLoading()
        this.setData({
          hotel: data.hotel,
          violationCounts: data.violationCounts,
          violations: data.violations
        })
      })
      .catch(err => {
        wx.hideLoading()
        console.error('加载详情失败:', err)
        wx.showToast({ title: err.message || '加载失败', icon: 'none' })
      })
  },
})
