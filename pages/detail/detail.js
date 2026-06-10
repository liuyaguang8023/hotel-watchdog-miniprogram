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
    const tagLabels = [...new Set(violations.map(v => v.tagLabel))].slice(0, 3)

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

  // 加载酒店详情（模拟数据）
  _loadHotelDetail(id) {
    // 模拟网络延迟
    setTimeout(() => {
      const mockData = this._getMockHotelData(id)
      const counts = this._calculateViolationCounts(mockData.violations)

      this.setData({
        hotel: {
          name: mockData.name,
          address: mockData.address,
          brand: mockData.brand,
          violationCount: mockData.violations.length
        },
        violationCounts: counts,
        violations: mockData.violations
      })
    }, 400)
  },

  _calculateViolationCounts(violations) {
    const counts = { safety: 0, hygiene: 0, price: 0 }
    violations.forEach(v => {
      if (counts[v.category] !== undefined) {
        counts[v.category]++
      }
    })
    return counts
  },

  _getMockHotelData(id) {
    return {
      id: id,
      name: '如家酒店（北京王府井店）',
      address: '北京市东城区王府井大街218号',
      brand: '如家酒店集团',
      violations: [
        {
          id: 'v1',
          date: '2025-08-15',
          category: 'safety',
          tagLabel: '消防违规',
          summary: '该酒店存在疏散通道堆放杂物、灭火器过期未更换等问题，违反《中华人民共和国消防法》第十六条规定。北京市东城区消防救援支队对其处以罚款人民币5000元整。',
          penaltyNo: '京东(消)行罚决字〔2025〕第0127号',
          source: '北京市东城区消防救援支队',
          sourceUrl: 'https://example.gov.cn/penalty/xxx'
        },
        {
          id: 'v2',
          date: '2025-06-22',
          category: 'hygiene',
          tagLabel: '卫生检查不合格',
          summary: '抽查发现客房床单、毛巾等公共用品未做到一客一换，消毒间设施不完善。违反《公共场所卫生管理条例》第十四条规定，警告并处罚款3000元。',
          penaltyNo: '京东卫公罚字〔2025〕第0089号',
          source: '北京市东城区卫生健康委员会',
          sourceUrl: 'https://example.gov.cn/penalty/yyy'
        },
        {
          id: 'v3',
          date: '2025-03-10',
          category: 'price',
          tagLabel: '价格欺诈',
          summary: '该酒店在网络平台标注"原价1299元，现价499元"，经查原价1299元无成交记录，属虚构原价的价格欺诈行为。处违法所得3倍罚款。',
          penaltyNo: '京东市监罚字〔2025〕第0034号',
          source: '北京市东城区市场监督管理局',
          sourceUrl: 'https://example.gov.cn/penalty/zzz'
        },
        {
          id: 'v4',
          date: '2024-11-05',
          category: 'safety',
          tagLabel: '安全隐患',
          summary: '酒店未按规定设置独立式感烟火灾探测报警器，违反《住宿业安全生产管理条例》相关要求，责令限期整改。',
          penaltyNo: '京东(消)行罚决字〔2024〕第0456号',
          source: '北京市东城区消防救援支队',
          sourceUrl: 'https://example.gov.cn/penalty/aaa'
        }
      ]
    }
  }
})
