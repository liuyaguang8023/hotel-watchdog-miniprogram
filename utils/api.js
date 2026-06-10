/**
 * Hotel Watchdog 小程序 — API 客户端
 * 对接后台管理系统 Gin API
 *
 * 使用方式：
 *   const api = require('../../utils/api')
 *   api.searchHotels({ keyword: '如家', city: '北京' }).then(data => ...)
 *
 * 后端地址配置在 api.BASE_URL，开发时指向本地，上线时改为生产域名
 */

// ========================================
// 配置 — 在 app.js globalData.apiBaseUrl 中修改
// 开发：本地后台 (需在小程序开发工具中勾选"不校验合法域名")
// 生产：改为 HTTPS 域名
// ========================================
function getBaseUrl() {
  const app = getApp()
  return (app && app.globalData && app.globalData.apiBaseUrl) || 'https://your-domain.com'
}

// ========================================
// 统一请求封装
// ========================================
function request(path, options = {}) {
  return new Promise((resolve, reject) => {
    const url = getBaseUrl() + '/api' + path
    wx.request({
      url,
      method: options.method || 'GET',
      data: options.data || {},
      header: {
        'Content-Type': 'application/json',
        ...(options.header || {})
      },
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data)
        } else {
          const msg = (res.data && res.data.error) || `请求失败 (${res.statusCode})`
          reject(new Error(msg))
        }
      },
      fail(err) {
        reject(new Error(err.errMsg || '网络请求失败'))
      }
    })
  })
}

// ========================================
// 酒店搜索
// ========================================
function searchHotels(params = {}) {
  const query = []
  if (params.keyword) query.push(`search=${encodeURIComponent(params.keyword)}`)
  if (params.city) query.push(`city=${encodeURIComponent(params.city)}`)
  if (params.province) query.push(`city=${encodeURIComponent(params.province)}`) // 后端用 city 字段
  if (params.category && params.category !== 'all') {
    // 按违规类型筛选 — 需要把 category 映射到 sort
    // 后端 hotel 表有 safety_count/hygiene_count/price_count
    // 这里用 sort 参数来排序相关的列
    query.push(`sort=${params.category}_count&order=desc`)
  }
  if (params.sort === 'violation_desc') query.push('sort=violation_count&order=desc')
  if (params.sort === 'violation_asc') query.push('sort=violation_count&order=asc')
  if (params.page) query.push(`page=${params.page}`)
  query.push('page_size=15')

  const qs = query.length > 0 ? '?' + query.join('&') : ''
  return request('/hotels' + qs).then(transformHotelList)
}

function transformHotelList(data) {
  return {
    hotels: (data.items || []).map(transformHotel),
    total: data.total || 0,
    page: data.page || 1,
    hasMore: data.page < data.total_pages
  }
}

function transformHotel(h) {
  // 构建违规标签数组（最多 3 个）
  const tags = []
  const catLabelMap = {
    safety: '安全类',
    hygiene: '卫生类',
    price: '价格类'
  }
  if (h.safety_count > 0) tags.push({ type: 'safety', label: '安全类违规', category: 'safety' })
  if (h.hygiene_count > 0) tags.push({ type: 'hygiene', label: '卫生类违规', category: 'hygiene' })
  if (h.price_count > 0) tags.push({ type: 'price', label: '价格类违规', category: 'price' })

  return {
    id: h.id,
    name: h.name,
    address: h.address || '',
    brand: h.brand || '',
    violationCount: h.violation_count || 0,
    safetyCount: h.safety_count || 0,
    hygieneCount: h.hygiene_count || 0,
    priceCount: h.price_count || 0,
    status: h.status || 'active',
    source: h.source || '',
    tags
  }
}

// ========================================
// 酒店详情 (含违规记录)
// ========================================
function getHotelDetail(id) {
  return request(`/hotels/${id}`).then(data => {
    const hotel = transformHotel(data.hotel)
    const violations = (data.violations || []).map(v => {
      const catLabelMap = { safety: '消防违规', hygiene: '卫生检查不合格', price: '价格欺诈' }
      return {
        id: v.id,
        date: (v.penalty_date || '').slice(0, 10),
        category: v.category,
        tagLabel: v.title || catLabelMap[v.category] || '',
        summary: v.description || '',
        penaltyNo: v.penalty_no || '',
        penaltyAgency: v.penalty_agency || '',
        source: v.penalty_agency || '',
        sourceUrl: v.source_url || '',
        penaltyResult: v.penalty_result || ''
      }
    })

    // 计算分类计数
    const violationCounts = { safety: 0, hygiene: 0, price: 0 }
    violations.forEach(v => {
      if (violationCounts[v.category] !== undefined) violationCounts[v.category]++
    })

    return { hotel, violations, violationCounts }
  })
}

// ========================================
// 舆情列表 (仅负面，供首页或舆情入口使用)
// ========================================
function getNegativeSentiments(params = {}) {
  const query = [`sentiment=negative`]
  if (params.page) query.push(`page=${params.page}`)
  query.push('page_size=10')
  const qs = '?' + query.join('&')
  return request('/sentiments' + qs)
}

// ========================================
// 数据源状态检查
// ========================================
function checkServiceHealth() {
  return request('/dashboard/stats').catch(() => null)
}

module.exports = {
  getBaseUrl,
  searchHotels,
  getHotelDetail,
  getNegativeSentiments,
  checkServiceHealth
}
