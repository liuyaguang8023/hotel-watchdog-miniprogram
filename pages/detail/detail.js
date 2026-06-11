const api = require('../../utils/api')

Page({
  data: {
    hotelId: '',
    hotel: { name: '', address: '', brand: '' },
    stats: { negative: 0, neutral: 0, positive: 0 },
    timeline: [],
    isFollowed: false,
    loading: true
  },

  onLoad(options) {
    const id = options.id || ''
    this.setData({ hotelId: id })
    this._loadDetail(id)
  },

  onShareAppMessage() {
    const { hotel, stats } = this.data
    return {
      title: hotel.name + ' — ' + stats.negative + '条负面 · ' + stats.neutral + '条中性 · ' + stats.positive + '条正面',
      path: '/pages/detail/detail?id=' + this.data.hotelId
    }
  },

  onFollow() {
    const isFollowed = !this.data.isFollowed
    this.setData({ isFollowed })

    let followed = wx.getStorageSync('followedHotels') || []
    if (isFollowed) {
      followed.push(this.data.hotelId)
    } else {
      followed = followed.filter(function(id) { return id !== this.data.hotelId }.bind(this))
    }
    // deduplicate
    var seen = {}
    followed = followed.filter(function(id) { return seen.hasOwnProperty(id) ? false : (seen[id] = true) })
    wx.setStorageSync('followedHotels', followed)

    wx.showToast({
      title: isFollowed ? '已关注' : '已取消关注',
      icon: 'none',
      duration: 1500
    })
  },

  onOpenSource(e) {
    const url = e.currentTarget.dataset.url
    if (url) {
      wx.showModal({
        title: '外部链接',
        content: '即将打开舆情来源页面',
        confirmText: '打开',
        success: function(res) {
          if (res.confirm) {
            wx.setClipboardData({
              data: url,
              success: function() {
                wx.showToast({ title: '链接已复制', icon: 'none' })
              }
            })
          }
        }
      })
    }
  },

  _loadDetail(id) {
    var self = this
    wx.showLoading({ title: '加载中...' })

    api.getHotelDetail(id)
      .then(function(data) {
        wx.hideLoading()

        var timeline = (data.timeline || []).map(function(s) {
          return {
            id: s.id,
            date: s.published_at || '',
            category: s.category || 'safety',
            categoryLabel: s.category_label || '安全',
            summary: s.summary || '',
            source: s.source || '公开平台',
            sourceUrl: s.source_url || '',
            influence: s.influence || 0,
            influenceDisplay: s.influence_display || ''
          }
        })

        var hotelData = {
          name: data.hotel ? data.hotel.name : '',
          address: data.hotel ? (data.hotel.address || '') : '',
          brand: data.hotel ? (data.hotel.brand || '') : '',
          city: data.hotel ? (data.hotel.city || '') : ''
        }

        self.setData({
          loading: false,
          hotel: hotelData,
          stats: data.stats || { negative: 0, neutral: 0, positive: 0 },
          timeline: timeline
        })

        var followed = wx.getStorageSync('followedHotels') || []
        if (followed.indexOf(id) >= 0) {
          self.setData({ isFollowed: true })
        }
      })
      .catch(function(err) {
        wx.hideLoading()
        console.error('加载详情失败:', err)
        self.setData({ loading: false })
        wx.showToast({ title: err.message || '加载失败', icon: 'none' })
      })
  }
})
