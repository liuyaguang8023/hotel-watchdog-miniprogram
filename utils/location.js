/**
 * 定位工具模块
 *
 * 混合渐进式定位策略:
 *   1. getFuzzyCity() — 模糊定位，调用 wx.getFuzzyLocation，低授权门槛
 *   2. requestPreciseLocation() — 精确定位，调用 wx.getLocation，需显式授权
 *   3. calcDistance() / formatDistance() — 距离计算与展示
 *
 * 注意: getFuzzyLocation 仅返回坐标，城市名需通过后端逆地理接口解析。
 * 后端需要提供 GET /api/v1/miniapp/location/resolve?lat=X&lng=Y 接口。
 */

// ========================================
// 距离计算（Haversine 公式）
// ========================================

function toRad(deg) {
  return deg * Math.PI / 180
}

/**
 * 计算两点间距离 (km)
 */
function calcDistance(lat1, lng1, lat2, lng2) {
  if (lat1 == null || lng1 == null || lat2 == null || lng2 == null) return null
  var R = 6371
  var dLat = toRad(lat2 - lat1)
  var dLng = toRad(lng2 - lng1)
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2)
  var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

/**
 * 格式化距离文本
 */
function formatDistance(km) {
  if (km == null || isNaN(km)) return ''
  if (km < 1) return '<1km'
  if (km < 10) return km.toFixed(1) + 'km'
  return Math.round(km) + 'km'
}

// ========================================
// 模糊定位（低授权门槛）
// ========================================

/**
 * 获取模糊城市位置
 * 调用 wx.getFuzzyLocation 获取大致坐标，
 * 再通过后端逆地理接口解析为城市名。
 *
 * 返回: Promise<{lat, lng, city, province}>
 */
function getFuzzyCity() {
  return new Promise(function (resolve, reject) {
    wx.getFuzzyLocation({
      type: 'gcj02',
      success: function (res) {
        var api = require('./api')
        api.resolveLocation(res.latitude, res.longitude)
          .then(function (geoData) {
            resolve({
              lat: res.latitude,
              lng: res.longitude,
              city: geoData.city || '',
              province: geoData.province || ''
            })
          })
          .catch(function () {
            // 逆地理失败时仍返回坐标，城市名由调用方兜底
            resolve({
              lat: res.latitude,
              lng: res.longitude,
              city: '',
              province: ''
            })
          })
      },
      fail: function (err) {
        reject(err)
      }
    })
  })
}

// ========================================
// 精确定位（需显式授权 scope.userLocation）
// ========================================

/**
 * 请求精确定位
 * 调用 wx.getLocation，成功后通过后端逆地理接口解析城市名。
 *
 * 返回: Promise<{lat, lng, city, province}>
 */
function requestPreciseLocation() {
  return new Promise(function (resolve, reject) {
    wx.getLocation({
      type: 'gcj02',
      success: function (res) {
        var api = require('./api')
        api.resolveLocation(res.latitude, res.longitude)
          .then(function (geoData) {
            resolve({
              lat: res.latitude,
              lng: res.longitude,
              city: geoData.city || '',
              province: geoData.province || ''
            })
          })
          .catch(function () {
            resolve({
              lat: res.latitude,
              lng: res.longitude,
              city: '',
              province: ''
            })
          })
      },
      fail: function (err) {
        reject(err)
      }
    })
  })
}

module.exports = {
  calcDistance: calcDistance,
  formatDistance: formatDistance,
  getFuzzyCity: getFuzzyCity,
  requestPreciseLocation: requestPreciseLocation
}
