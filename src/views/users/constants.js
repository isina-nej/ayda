import { Badge } from 'reactstrap'
import { Info } from 'react-feather'

import Avatar from '@components/avatar'
import { formatNumber, fullName } from '@src/utility/format'

export const ROLE_LIST = [
  { id: 1, name: 'admin' },
  { id: 10, name: 'superadmin' },
  { id: 2, name: 'teacher' },
  { id: 3, name: 'student' }
]

export const ROLE_META = {
  superadmin: { label: 'مدیر ارشد', color: 'light-danger' },
  admin: { label: 'مدیر', color: 'light-warning' },
  teacher: { label: 'استاد', color: 'light-info' },
  student: { label: 'دانشجو', color: 'light-primary' },
  employee: { label: 'کارمند', color: 'light-success' },
  referee: { label: 'داور', color: 'light-secondary' }
}

export const roleLabel = name => ROLE_META[String(name || '').toLowerCase()]?.label || name || '—'

const roleName = r => {
  if (!r) return ''
  if (typeof r === 'string') return r
  return r.roleName || r.name || r.role || (r.roleId || r.id ? ROLE_LIST.find(x => x.id === Number(r.roleId ?? r.id))?.name : '') || ''
}

export const getUserRoles = user => {
  if (!user) return []
  let raw = user.roles ?? user.userRoles ?? user.role
  if (typeof raw === 'string') raw = raw.split(',')
  if (!Array.isArray(raw)) raw = []
  const names = raw
    .map(roleName)
    .map(s => String(s).trim().toLowerCase())
    .filter(Boolean)
  if (!names.length) {
    if (user.isTecher || user.isTeacher) names.push('teacher')
    if (user.isStudent) names.push('student')
  }
  return Array.from(new Set(names))
}

const ROLE_ORDER = ['superadmin', 'admin', 'teacher', 'student']
const sortRoles = list => [...list].sort((a, b) => (ROLE_ORDER.indexOf(a) + 1 || 99) - (ROLE_ORDER.indexOf(b) + 1 || 99))

export const RoleBadges = ({ user, roles, max, className = 'me-25 mb-25', wrapperClassName = '' }) => {
  const list = sortRoles(roles || getUserRoles(user))
  if (!list.length) return <span className='text-muted'>—</span>
  const shown = max && list.length > max ? list.slice(0, max) : list
  const rest = list.length - shown.length
  return (
    <div className={`d-flex flex-wrap ${wrapperClassName}`} title={rest ? list.map(roleLabel).join('، ') : undefined}>
      {shown.map(r => (
        <Badge key={r} pill color={ROLE_META[r]?.color || 'light-secondary'} className={className}>
          {roleLabel(r)}
        </Badge>
      ))}
      {rest ? (
        <Badge pill color='light-secondary' className={className}>
          {`+${formatNumber(rest)}`}
        </Badge>
      ) : null}
    </div>
  )
}

export const isMissingEndpoint = e => e?.response?.status === 404

export const allowMissing = request => request.catch(e => {
    if (isMissingEndpoint(e)) return { status: 404, data: { unavailable: true } }
    throw e
  })

export const UnavailableState = ({ icon: Icon = Info, title = 'این بخش هنوز در دسترس نیست', text }) => (
  <div className='text-center py-4 px-2'>
    <Avatar color='light-secondary' size='lg' className='mb-1' icon={<Icon size={22} />} />
    <h5 className='mb-50'>{title}</h5>
    {text ? <p className='text-muted font-small-3 mb-0 mx-auto' style={{ maxWidth: 420 }}>{text}</p> : null}
  </div>
)

export const userName = u => fullName({ ...u, fName: u?.fName || u?.fname, lName: u?.lName || u?.lname }) || 'بدون نام'

export const userPicture = u => u?.currentPictureAddress || u?.pictureAddress || u?.userImage?.[0]?.puctureAddress || u?.avatar || null

export const userId = u => u?.id ?? u?.userId ?? u?.studentId

export const completionColor = p => (p >= 70 ? 'success' : p >= 40 ? 'warning' : 'danger')
