/**
 * 渠道图标 URL 配置
 *
 * 说明：
 * - 前端渲染渠道图标时，只读取这个文件中的 URL。
 * - 你后续只需要在这里替换/新增 icon_key 对应的 URL 即可。
 * - icon_key 来自接口：GET /api/v1/admin/channel-sources/config 的 options[].icon_key
 */

export const CHANNEL_ICON_URLS: Record<string, string> = {
  gongzhonghao: 'https://tool251027.oss-cn-shanghai.aliyuncs.com/icons/gongzhonghao.png',
  shipinhao: 'https://tool251027.oss-cn-shanghai.aliyuncs.com/icons/shipin.png',
  douyin: 'https://tool251027.oss-cn-shanghai.aliyuncs.com/icons/douyin.png',
  xiaohongshu: 'https://tool251027.oss-cn-shanghai.aliyuncs.com/icons/xiaohongshu.png',
  wechat_private: 'https://tool251027.oss-cn-shanghai.aliyuncs.com/icons/weixin.png',
  other: 'https://tool251027.oss-cn-shanghai.aliyuncs.com/icons/qita.png'
}

export const DEFAULT_CHANNEL_ICON_KEY = 'other'

export function get_channel_icon_url(icon_key: string | null | undefined): string {
  const key = (icon_key || '').trim()
  return (
    CHANNEL_ICON_URLS[key] ||
    CHANNEL_ICON_URLS[DEFAULT_CHANNEL_ICON_KEY] ||
    ''
  )
}


