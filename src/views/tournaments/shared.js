import { SelectInput } from '@src/components'
import { fullName } from '@src/utility/format'

export const entityId = o => o?.id ?? o?._id ?? o?.Id

export const nameOf = o => {
  if (!o) return ''
  if (typeof o === 'string') return o
  return o.name || o.title || o.teamName || o.tournamentName || fullName(o) || ''
}

export const isActiveOf = o => {
  const v = o?.isActive ?? o?.active ?? o?.status ?? o?.is_active
  return v === true || v === 1 || v === 'true'
}

export const createdAtOf = o => o?.createdAt ?? o?.insertDate ?? o?.created_at ?? o?.createDate ?? o?.date

export const termNameOf = t => t?.termName || t?.term?.termName || t?.term?.name || (typeof t?.term === 'string' ? t.term : '') || ''

export const courseNameOf = t => t?.courseName || t?.courseTitle || t?.course?.title || t?.course?.name || (typeof t?.course === 'string' ? t.course : '') || ''

export const unwrapObject = payload => {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return payload || {}
  if (payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)) return payload.data
  if (payload.tournament && typeof payload.tournament === 'object') return { ...payload, ...payload.tournament }
  return payload
}

export const firstArray = (obj, keys) => {
  if (!obj) return []
  for (const k of keys) if (Array.isArray(obj[k])) return obj[k]
  return []
}

export const activeFilterOptions = [
  { value: '', label: 'همه وضعیت‌ها' },
  { value: 'true', label: 'فعال' },
  { value: 'false', label: 'غیرفعال' }
]

const clampStyle = lines => ({ display: '-webkit-box', WebkitLineClamp: lines, WebkitBoxOrient: 'vertical', overflow: 'hidden', overflowWrap: 'anywhere' })

export const Clamp = ({ lines = 1, tag: Tag = 'span', children, ...rest }) => (
  <Tag {...rest} style={clampStyle(lines)}>
    {children}
  </Tag>
)

export const ToolbarSelect = props => (
  <div className='flex-grow-1' style={{ minWidth: 170 }}>
    <SelectInput isSearchable={false} menuPortalTarget={document.body} styles={{ menuPortal: base => ({ ...base, zIndex: 1060 }) }} {...props} />
  </div>
)
