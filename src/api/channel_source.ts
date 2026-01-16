import request from './request'

export interface ChannelSourceOption {
  id: string
  label: string
  icon_key: string | null
}

export interface ChannelSourceConfigResponse {
  options: ChannelSourceOption[]
}

export interface UpdateChannelSourceRequest {
  channel_source: string | null
  channel_ext_id: string | null
}

export interface UpdateChannelSourceResponse {
  user_id: number
  channel_source: string | null
  channel_ext_id: string | null
}

export const get_channel_sources_config = () => {
  return request.get(
    '/admin/channel-sources/config'
  ) as Promise<ChannelSourceConfigResponse>
}

export const update_record_channel_source = (
  session_id: string,
  payload: UpdateChannelSourceRequest
) => {
  return request.put(
    `/admin/records/${session_id}/channel-source`,
    payload
  ) as Promise<UpdateChannelSourceResponse>
}


