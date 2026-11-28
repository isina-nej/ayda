import api from './api'
import { setToken } from './authStorage'
import { fullName } from '@src/utility/format'
import { panelAbility } from '@src/configs/acl/initialAbility'

export const PANEL_ROLES = ['admin', 'superadmin', 'teacher', 'administrator', 'employee.admin', 'employee.writer', 'referee', 'support']

export const ROLE_LABELS = {
  superadmin: 'مدیر ارشد',
  admin: 'مدیر',
  administrator: 'مدیر',
  teacher: 'استاد',
  student: 'دانشجو',
  referee: 'داور',
  support: 'پشتیبان'
}

export const roleLabel = r => ROLE_LABELS[String(r).toLowerCase()] || r

const normalizeRoles = roles => {
  if (!roles) return []
  if (typeof roles === 'string') return roles.split(',').map(r => r.trim()).filter(Boolean)
  return roles.map(r => (typeof r === 'string' ? r : r.name || r.roleName)).filter(Boolean)
}

export const hasPanelAccess = roles => {
  const list = normalizeRoles(roles).map(r => r.toLowerCase())
  return list.length === 0 || list.some(r => PANEL_ROLES.includes(r))
}

export const extractToken = data => data?.token || data?.accessToken || data?.data?.token || data?.data?.accessToken || null

export const buildSession = async loginData => {
  const token = extractToken(loginData)
  setToken(token)
  const roles = normalizeRoles(loginData.roles || loginData.data?.roles || loginData.userRoles)

  let profile = {}
  try {
    const res = await api.get('/SharePanel/GetProfileInfo')
    profile = res.data || {}
  } catch (e) {
  }

  const profileRoles = normalizeRoles(profile.roles || profile.userRoles)

  return {
    token,
    id: loginData.id ?? loginData.userId ?? profile.id ?? profile.userId,
    roles: roles.length ? roles : profileRoles,
    fullName: fullName(profile) || loginData.fullName || loginData.userName || '',
    email: profile.gmail || profile.email || loginData.gmail || '',
    phoneNumber: profile.phoneNumber || loginData.phoneNumber || '',
    avatar: profile.currentPictureAddress || profile.pictureAddress || null,
    ability: panelAbility
  }
}
