import { toInputDate } from '@src/utility/format'
import { getStoredUser } from '@src/services/authStorage'

const ADMIN_ROLES = ['admin', 'superadmin', 'administrator']

const storedRoles = () => {
  const roles = getStoredUser()?.roles || []
  return (Array.isArray(roles) ? roles : String(roles).split(',')).map(r => String(r?.name || r?.roleName || r).trim().toLowerCase())
}

export const scheduleSources = [
  { key: 'admin', label: 'همه جلسات', endpoint: '/Schedual/GetAdminScheduals' },
  { key: 'teacher', label: 'جلسات من (استاد)', endpoint: '/Schedual/GetTeacherScheduals' }
]

export const availableSources = () => {
  const roles = storedRoles()
  const isAdmin = roles.length === 0 || roles.some(r => ADMIN_ROLES.includes(r))
  const isTeacher = roles.includes('teacher')
  return scheduleSources.filter(s => (s.key === 'admin' ? isAdmin : isTeacher || isAdmin))
}

export const statusFilters = [
  { key: 'formed', label: 'تشکیل‌شده', color: 'success' },
  { key: 'pending', label: 'تشکیل‌نشده', color: 'warning' }
]

export const statusColor = { formed: 'success', pending: 'warning' }

export const parseTime = t => {
  if (t === null || t === undefined || t === '') return null
  if (typeof t === 'number') return { h: Math.floor(t), m: Math.round((t % 1) * 60) }
  const s = String(t)
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
    const d = new Date(s)
    return isNaN(d) ? null : { h: d.getHours(), m: d.getMinutes() }
  }
  const match = s.match(/^(\d{1,2})(?::(\d{2}))?/)
  return match ? { h: Number(match[1]), m: Number(match[2] || 0) } : null
}

const pad = n => String(n).padStart(2, '0')

export const faDigits = v => String(v).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d])

export const timeLabel = t => {
  const p = parseTime(t)
  return p ? faDigits(`${pad(p.h)}:${pad(p.m)}`) : '—'
}

export const isoToHHmm = iso => {
  const d = new Date(iso)
  return isNaN(d) ? '' : `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export const dateOnlyISO = value => {
  const day = toInputDate(value)
  return day ? `${day}T00:00:00.000Z` : undefined
}

export const sessionTitle = s => s.courseName ||
  s.courseTitle ||
  s.title ||
  s.courseGroupName ||
  s.groupName ||
  s.courseGroup?.groupName ||
  (s.courseGroupId !== undefined && s.courseGroupId !== null ? `گروه ${faDigits(s.courseGroupId)}` : 'جلسه')

export const sessionId = s => s.id ?? s.schedualId ?? s.scheduleId

export const lockValue = s => !!(s.lockToRaise ?? s.lockToRiase ?? s.LockToRaise)

export const toEvent = s => {
  const raw = s.startDate || s.date || s.sessionDate
  const base = raw ? new Date(raw) : null
  if (!base || isNaN(base)) return null
  const st = parseTime(s.startTime)
  const et = parseTime(s.endTime)
  const start = new Date(base)
  const end = new Date(base)
  if (st) start.setHours(st.h, st.m, 0, 0)
  if (et) end.setHours(et.h, et.m, 0, 0)
  const status = s.forming ? 'formed' : 'pending'
  return {
    id: String(sessionId(s) ?? `${raw}-${s.startTime}-${s.courseGroupId}`),
    title: sessionTitle(s),
    start,
    end: st && et && end > start ? end : undefined,
    allDay: !st,
    extendedProps: { raw: s, status }
  }
}
