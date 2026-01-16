import axios from 'axios'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import router from '@/router'

const DEFAULT_TIMEOUT_MS = 20000
const SALES_SCRIPT_TIMEOUT_MS = 7 * 60 * 1000

function parse_timeout_ms(raw: string | undefined): number | undefined {
  if (!raw) return undefined
  const val = Number(raw)
  if (!Number.isFinite(val) || val <= 0) return undefined
  return Math.floor(val)
}

function get_default_timeout_ms(): number {
  // 支持环境变量配置（优先级从高到低）
  // - VITE_API_TIMEOUT_MS: 毫秒
  // - VITE_API_TIMEOUT_SECONDS: 秒
  const from_ms = parse_timeout_ms(import.meta.env.VITE_API_TIMEOUT_MS)
  if (from_ms) return from_ms

  const from_seconds = parse_timeout_ms(import.meta.env.VITE_API_TIMEOUT_SECONDS)
  if (from_seconds) return from_seconds * 1000

  return DEFAULT_TIMEOUT_MS
}

const service = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  timeout: get_default_timeout_ms()
})

// Request interceptor
service.interceptors.request.use(
  (config) => {
    const userStore = useUserStore()
    if (userStore.token) {
      config.headers.Authorization = `Bearer ${userStore.token}`
    }

    // 对销售助手相关接口设置更长超时（7分钟）
    // 覆盖范围：/sales-script 及 /sales-script/generate
    const url = config.url || ''
    if (url.includes('/sales-script')) {
      config.timeout = SALES_SCRIPT_TIMEOUT_MS
      // DEV 调试：追踪是谁触发了 sales-script 相关请求
      if (import.meta.env.DEV) {
        const method = (config.method || 'get').toUpperCase()
        // eslint-disable-next-line no-console
        console.info('[DEBUG][sales-script] request', { method, url })
        // eslint-disable-next-line no-console
        console.info('[DEBUG][sales-script] stack', new Error().stack)
      }
    }

    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor
service.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    if (error.response) {
      switch (error.response.status) {
        case 401:
          // Token expired or invalid
          const userStore = useUserStore()
          userStore.logout()
          router.push('/login')
          ElMessage.error('Session expired, please login again')
          break
        case 403:
          ElMessage.error('Permission denied')
          break
        case 500:
          ElMessage.error('Server error')
          break
        default:
          ElMessage.error(error.response.data.detail || 'Unknown error')
      }
    } else {
      ElMessage.error('Network error')
    }
    return Promise.reject(error)
  }
)

export default service

