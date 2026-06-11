/**
 * Hotel Watchdog 小程序 — API 客户端 V2
 * 对接后台管理系统 Gin API，使用 /api/v1/miniapp/ 端点
 *
 * 使用方式：
 *   const api = require('../../utils/api')
 *   api.searchHotels({ keyword: '希尔顿' }).then(data => ...)
 */

// ========================================
// 配置
// ========================================
function getBaseUrl() {
  var app = getApp()
  return (app && app.globalData && app.globalData.apiBaseUrl) || 'https://your-domain.com'
}

// ========================================
// 统一请求封装
// ========================================
function request(path, options) {
  options = options || {}
  return new Promise(function(resolve, reject) {
    var url = getBaseUrl() + path
    wx.request({
      url: url,
      method: options.method || 'GET',
      data: options.data || {},
      header: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      success: function(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          var body = res.data
          // 新统一响应格式: { code, message, data, meta }
          if (body && typeof body.code !== 'undefined' && body.code === 0) {
            // 将 meta 中的分页字段合并到 data 上，方便前端统一读取
            var result = body.data || {}
            if (body.meta) {
              result.total = body.meta.total
              result.has_more = body.meta.has_more
              result.page = body.meta.page
            }
            resolve(result)
          } else if (body && body.code && body.code !== 0) {
            reject(new Error(body.message || '请求失败'))
          } else {
            // 兼容老接口响应
            resolve(body)
          }
        } else {
          var msg = (res.data && res.data.message) || ('请求失败 (' + res.statusCode + ')')
          reject(new Error(msg))
        }
      },
      fail: function(err) {
        reject(new Error(err.errMsg || '网络请求失败'))
      }
    })
  })
}

// ========================================
// 构建查询字符串
// ========================================
function buildQuery(params) {
  var parts = []
  for (var key in params) {
    if (params.hasOwnProperty(key) && params[key] !== undefined && params[key] !== null && params[key] !== '' && params[key] !== 'all') {
      parts.push(encodeURIComponent(key) + '=' + encodeURIComponent(params[key]))
    }
  }
  return parts.length > 0 ? '?' + parts.join('&') : ''
}

// ========================================
// 首页精选流
// GET /api/v1/miniapp/feed
// ========================================
function getFeed(page) {
  page = page || 1
  return request('/api/v1/miniapp/feed' + buildQuery({ page: page, page_size: 10 }))
}

// ========================================
// 酒店搜索
// GET /api/v1/miniapp/hotels/search
// ========================================
function searchHotels(params) {
  params = params || {}
  // 映射旧参数名到新接口参数名
  var query = {
    keyword: params.keyword || '',
    city: params.city || '',
    sentiment: params.category || '',
    sort: params.sort || 'default',
    page: params.page || 1,
    page_size: 15,
    lat: params.lat != null ? params.lat : '',
    lng: params.lng != null ? params.lng : ''
  }
  return request('/api/v1/miniapp/hotels/search' + buildQuery(query))
}

// ========================================
// 酒店详情（含舆情时间线）
// GET /api/v1/miniapp/hotels/:id
// ========================================
function getHotelDetail(id) {
  return request('/api/v1/miniapp/hotels/' + id)
}

// ========================================
// 小程序全局配置
// GET /api/v1/miniapp/config
// ========================================
function getMiniappConfig() {
  return request('/api/v1/miniapp/config')
}

// ========================================
// 兼容旧接口（保留向后兼容）
// ========================================

// 获取负面舆情列表（兼容调用，内部转调新 feed 接口）
function getNegativeSentiments(params) {
  return getFeed(params ? params.page : 1)
}

// 数据源状态检查
function checkServiceHealth() {
  return request('/api/v1/miniapp/config').then(function() { return { ok: true } }).catch(function() { return null })
}

// ========================================
// 位置逆地理编码
// GET /api/v1/miniapp/location/resolve
// ========================================
function resolveLocation(lat, lng) {
  return request('/api/v1/miniapp/location/resolve' + buildQuery({ lat: lat, lng: lng }))
}

module.exports = {
  getBaseUrl: getBaseUrl,
  searchHotels: searchHotels,
  getHotelDetail: getHotelDetail,
  getFeed: getFeed,
  getNegativeSentiments: getNegativeSentiments,
  getMiniappConfig: getMiniappConfig,
  checkServiceHealth: checkServiceHealth,
  resolveLocation: resolveLocation
}
