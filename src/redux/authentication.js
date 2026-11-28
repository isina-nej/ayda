// ** Redux Imports
import { createSlice } from '@reduxjs/toolkit'

import { clearSession, getStoredUser, setStoredUser, setToken } from '@src/services/authStorage'

export const authSlice = createSlice({
  name: 'authentication',
  initialState: {
    userData: getStoredUser() || {}
  },
  reducers: {
    handleLogin: (state, action) => {
      const { token, ...userData } = action.payload
      state.userData = userData
      if (token) setToken(token)
      setStoredUser(userData)
    },
    handleUpdateUser: (state, action) => {
      state.userData = { ...state.userData, ...action.payload }
      setStoredUser(state.userData)
    },
    handleLogout: state => {
      state.userData = {}
      clearSession()
    }
  }
})

export const { handleLogin, handleLogout, handleUpdateUser } = authSlice.actions

export default authSlice.reducer
