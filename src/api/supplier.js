import request from '@/utils/request'

// 供应商登录
export const login = (data) => {
  return request.post('/supplier/login', data)
}

// 获取个人信息
export const getProfile = () => {
  return request.get('/supplier/profile')
}

// 修改密码
export const changePassword = (data) => {
  return request.put('/supplier/change-password', data)
}

// 获取可回填的订单明细（按日期）
export const getOrderItems = (params) => {
  return request.get('/supplier/order-items', { params })
}

// 回填数量
export const fillQuantity = (data) => {
  return request.put('/supplier/fill', data)
}

// 获取统计数据
export const getStatistics = (params) => {
  return request.get('/supplier/statistics', { params })
}

// 获取历史订单明细（带分页）
export const getHistoryItems = (params) => {
  return request.get('/supplier/history-items', { params })
}

// 获取结算汇总（按客户维度：配货金额/补货金额/总金额）
export const getSettlementSummary = (params) => {
  return request.get('/supplier/settlement-summary', { params })
}

// 补货记录回填数量
export const fillReplenishQuantity = (data) => {
  return request.put('/supplier/fill-replenish-quantity', data)
}

// 获取配货汇总列表
export const getDistributionSummary = (params) => {
  return request.get('/supplier/distribution-summary', { params })
}

// 导出配货汇总Excel
export const exportDistributionSummary = (params) => {
  return request.get('/supplier/distribution-summary/export', {
    params,
    responseType: 'blob'
  })
}

// 获取补货记录列表
export const getReplenishRecords = (params) => {
  return request.get('/supplier/replenish-records', { params })
}

// 导出补货记录Excel
export const exportReplenishRecords = (params) => {
  return request.get('/supplier/replenish-records/export', {
    params,
    responseType: 'blob'
  })
}
