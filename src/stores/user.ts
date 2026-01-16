import { defineStore } from 'pinia'
import { ref } from 'vue'
import axios from '@/api/request'

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('token') || '')
  
  // 安全地解析 localStorage 中的 user 数据
  let initialUser = {}
  try {
    const userStr = localStorage.getItem('user')
    if (userStr) {
      initialUser = JSON.parse(userStr)
    }
  } catch (e) {
    console.warn('Failed to parse user from localStorage:', e)
    localStorage.removeItem('user')
  }
  const user = ref(initialUser)

  function setToken(newToken: string) {
    token.value = newToken
    localStorage.setItem('token', newToken)
  }

  function setUser(newUser: any) {
    user.value = newUser
    localStorage.setItem('user', JSON.stringify(newUser))
  }

  function logout() {
    token.value = ''
    user.value = {}
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  async function login(credentials: any) {
    // Note: Content-Type header is handled automatically by axios for objects, 
    // but the API docs say x-www-form-urlencoded.
    // Let's try sending URLSearchParams to enforce it.
    const params = new URLSearchParams()
    params.append('username', credentials.username)
    params.append('password', credentials.password)
    
    const res: any = await axios.post('/auth/login', params, {
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
        }
    })
    
    setToken(res.access_token)
    setUser({ username: res.username, id: res.user_id })
    return res
  }

  return {
    token,
    user,
    login,
    logout
  }
})

