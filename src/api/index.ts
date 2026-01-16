import request from './request'
export * from './sales_script'
export * from './channel_source'
export * from './track'

export const getMetrics = () => {
  return request.get('/admin/dashboard/metrics')
}

export const getFunnel = () => {
  return request.get('/admin/dashboard/funnel')
}

export const getDistribution = () => {
  return request.get('/admin/dashboard/distribution')
}

export const getRecordsList = (params: any) => {
  return request.get('/admin/records/list', { params })
}

export const getRecordDetail = (id: string) => {
  return request.get(`/admin/records/${id}`)
}

