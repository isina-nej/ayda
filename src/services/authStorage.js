const TOKEN_KEY = 'accessToken'
const USER_KEY = 'userData'

export const getToken = () => {
  const raw = localStorage.getItem(TOKEN_KEY)
  if (!raw || raw === 'undefined' || raw === 'null') return null
  return raw.startsWith('"') ? JSON.parse(raw) : raw
}

export const setToken = token => localStorage.setItem(TOKEN_KEY, token)

export const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY))
  } catch (e) {
    return null
  }
}

export const setStoredUser = user => localStorage.setItem(USER_KEY, JSON.stringify(user))

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}
