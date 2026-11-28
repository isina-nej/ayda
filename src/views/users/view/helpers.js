import { getUserRoles } from '../constants'

const pickArrays = obj => Object.fromEntries(Object.entries(obj).filter(([, v]) => Array.isArray(v)))

export const normalizeDetails = payload => {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null
  if (payload.id === undefined && payload.userId === undefined) {
    const inner = payload.data || payload.user || payload.result || payload.userDetail
    if (inner && typeof inner === 'object' && !Array.isArray(inner)) return { ...inner, ...pickArrays(payload) }
  }
  return payload
}

export const findArray = (obj, keys) => {
  if (!obj) return null
  for (const k of keys) if (Array.isArray(obj[k])) return obj[k]
  return null
}

export const COURSE_KEYS = ['courses', 'userCourses', 'myCourses', 'courseUsers', 'studentCourses']
export const RESERVE_KEYS = ['coursesReseves', 'coursesReserves', 'courseReserves', 'courseReseves', 'reserves', 'reserveCourses']

export const buildUpdateBody = (u, patch = {}) => {
  const roles = getUserRoles(u)
  return {
    id: u.id ?? u.userId,
    fName: u.fName ?? u.fname ?? '',
    lName: u.lName ?? u.lname ?? '',
    userName: u.userName ?? '',
    gmail: u.gmail ?? u.email ?? '',
    phoneNumber: u.phoneNumber ?? '',
    active: !!u.active,
    isDelete: !!u.isDelete,
    isTecher: u.isTecher ?? u.isTeacher ?? roles.includes('teacher'),
    isStudent: u.isStudent ?? roles.includes('student'),
    recoveryEmail: u.recoveryEmail ?? null,
    twoStepAuth: !!u.twoStepAuth,
    userAbout: u.userAbout ?? '',
    currentPictureAddress: u.currentPictureAddress ?? '',
    linkdinProfile: u.linkdinProfile ?? '',
    telegramLink: u.telegramLink ?? '',
    receiveMessageEvent: !!u.receiveMessageEvent,
    homeAdderess: u.homeAdderess ?? '',
    nationalCode: u.nationalCode ?? '',
    gender: u.gender ?? true,
    latitude: u.latitude ?? '',
    longitude: u.longitude ?? '',
    insertDate: u.insertDate ?? new Date().toISOString(),
    birthDay: u.birthDay ?? null,
    ...patch
  }
}

export const genderLabel = g => {
  if (g === true || g === 'true' || g === 1) return 'مرد'
  if (g === false || g === 'false' || g === 0) return 'زن'
  return '—'
}
