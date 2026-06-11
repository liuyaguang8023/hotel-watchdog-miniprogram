const api = require('../../utils/api')

Page({
  data: {
    hotel: {},
    timeline: [],
    loading: true
  },

  onLoad(options) {
    const id = options.id || ''
    if (!id) {
      this.setData({ loading: false })
      return
    }
    this._loadDetail(id)
  },

  _loadDetail(id) {
    wx.showLoading({ title: '加载中...' })

    api.getHotelDetail(id)
      .then(data => {
        wx.hideLoading()

        const timeline = (data.timeline || []).map(s => ({
          id: s.id,
          date: s.published_at || '',
          summary: s.summary || '',
          source: s.source || '公开平台',
        }))

        const hotel = {
          name: data.hotel ? data.hotel.name : '',
          address: data.hotel ? (data.hotel.address || '') : '',
          brand: data.hotel ? (data.hotel.brand || '') : '',
          city: data.hotel ? (data.hotel.city || '') : '',
        }

        this.setData({ loading: false, hotel, timeline })
      })
      .catch(err => {
        wx.hideLoading()
        console.error('加载详情失败:', err)
        this.setData({ loading: false })
        wx.showToast({ title: err.message || '加载失败', icon: 'none' })
      })
  }
})
