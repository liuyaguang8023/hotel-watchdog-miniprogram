const api = require('../../utils/api')

Page({
  data: {
    hotelId: '',
    hotel: { name: '', address: '', brand: '' },
    sentimentTotal: 0,
    sentimentCounts: { negative: 0, neutral: 0, positive: 0 },
    sentiments: [],
    isFollowed: false
  },

  onLoad(options) {
    const id = options.id || ''
    this.setData({ hotelId: id })
    this._loadHotelDetail(id)
  },

  onShareAppMessage() {
    const { hotel, sentiments } = this.data
    const negCount = sentiments.filter(s => s.sentiment === 'negative').length
    return {
      title: `${hotel.name} - ${negCount}条负面舆情，共${this.data.sentimentTotal}条舆情记录`,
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
        content: '即将打开舆情来源页面',
        confirmText: '打开',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({
              url: `/pages/webview/webview?url=${encodeURIComponent(url)}`
            })
          }
        }
      })
    }
  },

  // 加载酒店详情（含舆情记录）
  _loadHotelDetail(id) {
    wx.showLoading({ title: '加载中...' })

    api.getHotelDetail(id)
      .then(data => {
        wx.hideLoading()
        this.setData({
          hotel: data.hotel,
          sentiments: data.sentiments || [],
          sentimentTotal: data.sentimentTotal || 0,
          sentimentCounts: data.sentimentCounts || { negative: 0, neutral: 0, positive: 0 }
        })
      })
      .catch(err => {
        wx.hideLoading()
        console.error('加载详情失败:', err)
        wx.showToast({ title: err.message || '加载失败', icon: 'none' })
      })
  }
})
