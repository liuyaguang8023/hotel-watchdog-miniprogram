const api = require('../../utils/api')
const location = require('../../utils/location')

const app = getApp()

Page({
  data: {
    hotel: {},
    stats: {},
    timeline: [],
    loading: true
  },

  onLoad(options) {
    var id = options.id || ''
    if (!id) {
      this.setData({ loading: false })
      return
    }
    this._loadDetail(id)
  },

  onOpenSource(e) {
    var url = e.currentTarget.dataset.url
    if (url) {
      wx.setClipboardData({
        data: url,
        success: function () {
          wx.showToast({ title: '链接已复制，请在浏览器中打开', icon: 'none', duration: 2000 })
        }
      })
    }
  },

  _loadDetail(id) {
    wx.showLoading({ title: '加载中...' })

    api.getHotelDetail(id)
      .then(function (data) {
        wx.hideLoading()

        var hotel = {
          id: data.hotel ? (data.hotel.id || '') : '',
          name: data.hotel ? (data.hotel.name || '') : '',
          address: data.hotel ? (data.hotel.address || '') : '',
          brand: data.hotel ? (data.hotel.brand || '') : '',
          city: data.hotel ? (data.hotel.city || '') : '',
          lat: data.hotel ? data.hotel.lat : null,
          lng: data.hotel ? data.hotel.lng : null,
          distance: null,
          distanceText: ''
        }

        // 计算距离
        var loc = app.globalData.currentLocation
        if (loc && hotel.lat != null && hotel.lng != null) {
          var dist = location.calcDistance(loc.lat, loc.lng, hotel.lat, hotel.lng)
          if (dist != null) {
            hotel.distance = dist
            hotel.distanceText = location.formatDistance(dist)
          }
        }

        var stats = {
          negative: data.stats ? (data.stats.negative || 0) : 0,
          neutral: data.stats ? (data.stats.neutral || 0) : 0,
          positive: data.stats ? (data.stats.positive || 0) : 0,
          total: 0
        }
        stats.total = stats.negative + stats.neutral + stats.positive

        var sentimentColorMap = {
          'negative': '#DC2626',
          'neutral': '#CA8A04',
          'positive': '#16A34A'
        }
        var sentimentBgMap = {
          'negative': '#FEF2F2',
          'neutral': '#FEF9C3',
          'positive': '#F0FDF4'
        }

        var timeline = (data.timeline || []).map(function (s) {
          return {
            id: s.id,
            date: s.published_at || '',
            summary: s.summary || '',
            source: s.source || '公开平台',
            sentiment: s.sentiment || '',
            sentimentLabel: s.sentiment_label || s.sentimentLabel || '',
            category: s.category || '',
            categoryLabel: s.category_label || s.categoryLabel || '',
            influence: s.influence || 0,
            influenceDisplay: s.influence_display || s.influenceDisplay || '',
            sourceUrl: s.source_url || s.sourceUrl || '',
            dotColor: sentimentColorMap[s.sentiment] || '#AEAEB2',
            dotBg: sentimentBgMap[s.sentiment] || '#F5F5F7'
          }
        })

        this.setData({ loading: false, hotel: hotel, stats: stats, timeline: timeline })
      }.bind(this))
      .catch(function (err) {
        wx.hideLoading()
        console.error('加载详情失败:', err)
        this.setData({ loading: false })
        wx.showToast({ title: err.message || '加载失败', icon: 'none' })
      }.bind(this))
  }
})
