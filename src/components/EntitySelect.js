import AsyncSelect from 'react-select/async'
import classnames from 'classnames'

import api, { unwrapList } from '@src/services/api'
import { selectThemeColors } from '@utils'
import { fullName } from '@src/utility/format'

import '@styles/react/libs/react-select/_react-select.scss'

const debounce = (fn, wait = 400) => {
  let t
  return (...args) => new Promise(resolve => {
      clearTimeout(t)
      t = setTimeout(() => resolve(fn(...args)), wait)
    })
}

const baseProps = invalid => ({
  theme: selectThemeColors,
  className: classnames('react-select', { 'is-invalid': invalid }),
  classNamePrefix: 'select',
  cacheOptions: true,
  defaultOptions: true,
  isClearable: true,
  menuPortalTarget: typeof document !== 'undefined' ? document.body : null,
  styles: { menuPortal: base => ({ ...base, zIndex: 1060 }) },
  noOptionsMessage: () => 'موردی یافت نشد',
  loadingMessage: () => 'در حال جستجو...'
})

export const userToOption = u => ({
  value: u.id ?? u.userId,
  label: `${fullName(u) || 'بدون نام'}${u.gmail ? ` (${u.gmail})` : u.phoneNumber ? ` (${u.phoneNumber})` : ''}`,
  user: u
})

const loadUsers = debounce(async (query, extraParams) => {
  const res = await api.get('/User/UserMannage', { params: { PageNumber: 1, RowsOfPage: 20, Query: query || undefined, ...extraParams } })
  return unwrapList(res.data, 'listUser').map(userToOption)
})

export const UserSelect = ({ value, onChange, invalid, placeholder = 'جستجوی کاربر (نام، ایمیل، موبایل)...', extraParams, ...rest }) => (
  <AsyncSelect
    {...baseProps(invalid)}
    placeholder={placeholder}
    loadOptions={q => loadUsers(q, extraParams)}
    value={value}
    onChange={onChange}
    {...rest}
  />
)

export const courseToOption = c => ({ value: c.courseId ?? c.id, label: c.title || c.courseName || 'بدون عنوان', course: c })

const loadCourses = debounce(async query => {
  const res = await api.get('/Course/CourseList', { params: { PageNumber: 1, RowsOfPage: 20, Query: query || undefined } })
  return unwrapList(res.data, 'courseDtos').map(courseToOption)
})

export const CourseSelect = ({ value, onChange, invalid, placeholder = 'جستجوی دوره...', ...rest }) => (
  <AsyncSelect {...baseProps(invalid)} placeholder={placeholder} loadOptions={loadCourses} value={value} onChange={onChange} {...rest} />
)
