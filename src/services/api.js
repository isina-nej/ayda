import axios from 'axios'
import toast from 'react-hot-toast'

import { clearSession, getToken } from './authStorage'

export const API_URL = (import.meta.env.VITE_API_URL || 'https://fe-api.hexorix.net').replace(/\/$/, '')

const api = axios.create({ baseURL: API_URL })

api.interceptors.request.use(config => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let sessionCheck = null

const verifySession = () => {
  if (!sessionCheck) {
    sessionCheck = axios
      .get(`${API_URL}/SharePanel/GetProfileInfo`, { headers: { Authorization: `Bearer ${getToken()}` } })
      .then(() => true)
      .catch(err => err?.response?.status !== 401)
      .finally(() => {
        setTimeout(() => {
          sessionCheck = null
        }, 30000)
      })
  }
  return sessionCheck
}

const logout = () => {
  clearSession()
  window.location.replace('/login?expired=1')
}

api.interceptors.response.use(
  response => response,
  async error => {
    const status = error?.response?.status
    if (status === 401 && getToken() && !window.location.pathname.startsWith('/login')) {
      const valid = await verifySession()
      if (!valid) logout()
      else error.forbidden = true
    }
    return Promise.reject(error)
  }
)

export default api

const LIST_KEYS = [
  'data',
  'items',
  'list',
  'listUser',
  'courseDtos',
  'courseFilterDtos',
  'news',
  'comments',
  'tickets',
  'result',
  'results',
  'rows'
]

export const unwrapList = (payload, preferredKey) => {
  if (!payload) return []
  if (Array.isArray(payload)) return payload
  if (preferredKey && Array.isArray(payload[preferredKey])) return payload[preferredKey]
  for (const key of LIST_KEYS) {
    if (Array.isArray(payload[key])) return payload[key]
    if (payload[key] && typeof payload[key] === 'object' && !Array.isArray(payload[key])) {
      const nested = unwrapList(payload[key])
      if (nested.length) return nested
    }
  }
  const firstArray = Object.values(payload).find(v => Array.isArray(v))
  return firstArray || []
}

export const unwrapTotal = (payload, list) => {
  if (payload && !Array.isArray(payload)) {
    const total =
      payload.totalCount ?? payload.total ?? payload.count ?? payload.totalItems ?? payload?.data?.totalCount ?? payload?.data?.count
    if (total !== undefined && total !== null && !isNaN(Number(total))) return Number(total)
  }
  return (list || unwrapList(payload)).length
}

export const getErrorMessage = (error, fallback = 'خطایی رخ داد، دوباره تلاش کنید') => {
  const data = error?.response?.data
  if (!error?.response) return 'ارتباط با سرور برقرار نشد'
  if (error.forbidden) return 'دسترسی به این بخش را ندارید'
  if (typeof data === 'string' && data.length < 300 && !data.trim().startsWith('<')) return data
  if (data) {
    if (data.message) return data.message
    if (data.ErrorMessage) return Array.isArray(data.ErrorMessage) ? data.ErrorMessage.join('، ') : data.ErrorMessage
    if (data.errorMessage) return data.errorMessage
    if (data.errors) {
      if (Array.isArray(data.errors)) return data.errors.map(e => e.message || e.msg || e).join('، ')
      if (typeof data.errors === 'object') return Object.values(data.errors).flat().join('، ')
    }
    if (data.title) return data.title
  }
  if (error.response.status === 403) return 'دسترسی به این بخش را ندارید'
  if (error.response.status === 404) return 'موردی یافت نشد'
  return fallback
}

export const notifyError = (error, fallback) => toast.error(getErrorMessage(error, fallback))

export const notifySuccess = (response, fallback = 'عملیات با موفقیت انجام شد') => {
  const data = response?.data ?? response
  const msg = data && typeof data === 'object' && typeof data.message === 'string' ? data.message : null
  toast.success(msg || fallback)
}

export const ensureSuccess = response => {
  const data = response?.data
  if (data && typeof data === 'object' && data.success === false) {
    const err = new Error(data.message || 'operation failed')
    err.response = { status: 400, data }
    throw err
  }
  return response
}

export const toFormData = obj => {
  const fd = new FormData()
  Object.entries(obj || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    if (Array.isArray(value)) value.forEach(v => fd.append(key, v))
    else if (value instanceof Date) fd.append(key, value.toISOString())
    else fd.append(key, value)
  })
  return fd
}

export const resolveImage = path => {
  if (!path || typeof path !== 'string') return null
  if (path.startsWith('blob:') || path === 'undefined' || path === 'null') return null
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:')) return path
  return `${API_URL}/${path.replace(/^\//, '')}`
}
