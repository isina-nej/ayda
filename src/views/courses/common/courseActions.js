import api, { ensureSuccess, notifyError, notifySuccess } from '@src/services/api'
import { confirmAction, confirmDelete } from '@src/components'

const run = async (request, successText) => {
  try {
    const res = ensureSuccess(await request())
    notifySuccess(res, successText)
    return true
  } catch (e) {
    notifyError(e)
    return false
  }
}

export const toggleCourseActive = async (id, title, isActive) => {
  const ok = await confirmAction({
    title: isActive ? 'غیرفعال‌سازی دوره' : 'فعال‌سازی دوره',
    text: title,
    danger: isActive
  })
  if (!ok) return false
  return run(() => api.put('/Course/ActiveAndDeactiveCourse', { active: !isActive, id }), isActive ? 'دوره غیرفعال شد' : 'دوره فعال شد')
}

export const toggleCourseExpire = async (id, title, isExpire) => {
  const ok = await confirmAction({
    title: isExpire ? 'خارج کردن دوره از حالت منقضی' : 'منقضی کردن دوره',
    text: title,
    danger: !isExpire
  })
  if (!ok) return false
  return run(() => api.put('/Course/SetExpireCourse', { active: !isExpire, id }), isExpire ? 'دوره از حالت منقضی خارج شد' : 'دوره منقضی شد')
}

export const deleteCourse = async (id, title) => {
  const ok = await confirmDelete(`دوره «${title || ''}»`)
  if (!ok) return false
  return run(() => api.delete('/Course/DeleteCourse', { data: { active: false, id } }), 'دوره حذف شد')
}
