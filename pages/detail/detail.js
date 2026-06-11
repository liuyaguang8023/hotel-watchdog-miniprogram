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
    wx.showLoading({ title: '加载中...' })

    api.getHotelDetail(id)
      .then(function(data) {
        wx.hideLoading()

        var catMap = { negative: 'safety', neutral: 'price', positive: 'positive' }
        var labelMap = { negative: '负面', neutral: '中性', positive: '正面' }
        var iconMap = {
          '微博': '🐦', '小红书': '📕', '抖音': '🎵', '黑猫投诉': '📱',
          '大众点评': '🍽', '携程': '📘', '美团': '🟢', '飞猪': '🐷'
        }

        var timeline = (data.sentiments || []).map(function(s) {
          var influence = s.influence || 0
          var influenceDisplay = ''
          if (influence > 0) {
            if (influence >= 10000) {
              influenceDisplay = (influence / 10000).toFixed(1) + 'w'
            } else if (influence >= 1000) {
              influenceDisplay = (influence / 1000).toFixed(1) + 'k'
            } else {
              influenceDisplay = String(influence)
            }
          }
          return {
            id: s.id,
            date: s.publishedAt || '',
            category: catMap[s.sentiment] || 'safety',
            categoryLabel: labelMap[s.sentiment] || s.sentiment,
            summary: s.summary || s.title || '',
            source: s.source || '公开平台',
            sourceIcon: iconMap[s.source] || '📎',
            sourceUrl: s.sourceUrl || '',
            author: s.author || '',
            influence: influence,
            influenceDisplay: influenceDisplay
          }
        })

        var city = data.hotel.address ? data.hotel.address.slice(0, 3) : ''

        var hotelData = {
          name: data.hotel.name,
          address: data.hotel.address || '',
          brand: data.hotel.brand || '',
          city: city
        }

        this.setData({
          loading: false,
          hotel: hotelData,
          stats: data.sentimentCounts || { negative: 0, neutral: 0, positive: 0 },
          timeline: timeline
        })

        var followed = wx.getStorageSync('followedHotels') || []
        if (followed.indexOf(id) >= 0) {
          this.setData({ isFollowed: true })
        }
      }.bind(this))
      .catch(function(err) {
        wx.hideLoading()
        console.error('加载详情失败:', err)
        this.setData({ loading: false })
        wx.showToast({ title: err.message || '加载失败', icon: 'none' })
      }.bind(this))
  }
})
