import { SelectInput } from '@src/components'
import { fullName } from '@src/utility/format'

export const idOf = o => o?.id ?? o?._id ?? o?.Id

export const assistCourseName = a => a?.courseName || a?.courseTitle || a?.course?.title || a?.course?.courseName || a?.title || ''

export const assistCourseId = a => a?.courseId ?? a?.course?.id ?? a?.course?.courseId

export const assistUserName = a => {
  const u = a?.user || a?.assistance || a?.assistant
  return (
    a?.assistanceName ||
    a?.assistantName ||
    a?.userName ||
    a?.fullName ||
    (u && typeof u === 'object' ? fullName(u) : '') ||
    ''
  )
}

export const assistUserId = a => a?.userId ?? a?.user?.id ?? a?.assistanceUserId ?? a?.assistant?.id

export const assistUserContact = a => a?.user?.gmail || a?.user?.phoneNumber || a?.gmail || a?.phoneNumber || ''

export const assistUserAvatar = a => a?.user?.currentPictureAddress || a?.user?.pictureAddress || a?.pictureAddress || a?.userImage

export const insertDateOf = o => o?.inserDate ?? o?.insertDate ?? o?.createdAt ?? o?.createDate ?? o?.date

export const assistanceLabel = a => {
  const user = assistUserName(a) || 'دستیار'
  const course = assistCourseName(a)
  return course ? `${user} — ${course}` : user
}

export const workTitle = w => w?.worktitle || w?.workTitle || w?.title || 'بدون عنوان'
export const workDescribe = w => w?.workDescribe || w?.describe || w?.description || ''
export const workDate = w => w?.workDate ?? w?.date
export const workAssistanceId = w => w?.assistanceId ?? w?.assistance?.id ?? w?.courseAssistanceId

const WORK_KEYS = ['works', 'assistanceWorks', 'assistanceWork', 'workList', 'listWork', 'courseAssistanceWorks']

export const worksOf = d => {
  if (!d || typeof d !== 'object') return []
  for (const k of WORK_KEYS) if (Array.isArray(d[k])) return d[k]
  if (d.data && typeof d.data === 'object') return worksOf(d.data)
  return []
}

export const detailObject = d => {
  if (!d || typeof d !== 'object') return {}
  if (Array.isArray(d)) return d[0] || {}
  const inner = d.data && typeof d.data === 'object' && !Array.isArray(d.data) ? d.data : d
  const main = inner.assistance && typeof inner.assistance === 'object' && !Array.isArray(inner.assistance) ? { ...inner, ...inner.assistance } : inner
  return main.courseAssistance && typeof main.courseAssistance === 'object' ? { ...main, ...main.courseAssistance } : main
}

const clampStyle = lines => ({ display: '-webkit-box', WebkitLineClamp: lines, WebkitBoxOrient: 'vertical', overflow: 'hidden', overflowWrap: 'anywhere' })

export const Clamp = ({ lines = 1, tag: Tag = 'span', children, ...rest }) => (
  <Tag {...rest} style={clampStyle(lines)}>
    {children}
  </Tag>
)

export const LtrLine = ({ text, className = '' }) => (text ? (
    <span dir='ltr' className={`d-block text-truncate text-start ${className}`} title={text}>
      {text}
    </span>
  ) : null)

export const ToolbarSelect = props => (
  <div className='flex-grow-1' style={{ minWidth: 220 }}>
    <SelectInput menuPortalTarget={document.body} styles={{ menuPortal: base => ({ ...base, zIndex: 1060 }) }} {...props} />
  </div>
)
