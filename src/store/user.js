import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('supplier_token') || '')

  // 安全地解析用户信息
  const getUserInfo = () => {
    try {
      const stored = localStorage.getItem('supplier_user')
      return stored ? JSON.parse(stored) : {}
    } catch (e) {
      console.error('解析用户信息失败:', e)
      return {}
    }
  }

  const userInfo = ref(getUserInfo())

  const setToken = (newToken) => {
    token.value = newToken
    localStorage.setItem('supplier_token', newToken)
  }

  const setUserInfo = (info) => {
    userInfo.value = info
    localStorage.setItem('supplier_user', JSON.stringify(info))
  }

  const logout = () => {
    token.value = ''
    userInfo.value = {}
    localStorage.removeItem('supplier_token')
    localStorage.removeItem('supplier_user')
  }

  const isLoggedIn = () => {
    return !!token.value
  }

  return {
    token,
    userInfo,
    setToken,
    setUserInfo,
    logout,
    isLoggedIn
  }
})
