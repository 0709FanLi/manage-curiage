import request from './request'

export interface TrackItem {
  name: string
  display_name: string
  description?: string
  color?: string
  keywords?: string[]
}

/**
 * 获取所有赛道列表
 *
 * 对应文档：GET /api/v1/track/tracks
 */
export const get_tracks = () => {
  return request.get('/track/tracks') as Promise<TrackItem[]>
}


