import { Badge } from 'reactstrap'
import { Slash, User, Wifi } from 'react-feather'

import { SelectInput } from '@src/components'
import { formatDateTime, formatNumber } from '@src/utility/format'

export const BAN_TYPES = [
  { value: 'ip', label: 'آدرس IP' },
  { value: 'user', label: 'کاربر (شناسه)' }
]

export const typeLabel = t => (String(t).toLowerCase() === 'ip' ? 'IP' : String(t).toLowerCase() === 'user' ? 'کاربر' : t || '—')

export const sourceLabel = s => (s === 'manual' ? 'دستی' : s === 'rate_limit' ? 'محدودیت نرخ' : s || '—')

export const TypeBadge = ({ type }) => (
  <Badge color={String(type).toLowerCase() === 'ip' ? 'light-info' : 'light-primary'} pill className='flex-shrink-0'>
    {typeLabel(type)}
  </Badge>
)

export const SourceBadge = ({ source }) => (
  <Badge color={source === 'rate_limit' ? 'light-warning' : 'light-secondary'} pill className='text-nowrap'>
    {sourceLabel(source)}
  </Badge>
)

const toNum = v => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? null : Number(v))

export const isActiveBan = o => {
  if (!o) return false
  const v = o.active ?? o.isActive ?? o.banned ?? o.isBanned
  if (v !== undefined && v !== null) return v === true || v === 1 || v === 'true'
  if (o.liftedAt || o.lifted) return false
  if (o.expiresAt && new Date(o.expiresAt) < new Date()) return false
  return true
}

export const caseIdOf = c => c?.id ?? c?.caseId ?? c?._id

export const caseInput = c => {
  const input = c?.input && typeof c.input === 'object' ? c.input : {}
  return {
    type: input.type ?? c?.inputType ?? c?.seedType ?? c?.type,
    value: input.value ?? c?.inputValue ?? c?.seedValue ?? c?.value ?? (typeof c?.input === 'string' ? c.input : undefined)
  }
}

export const byWhom = o => {
  const b = o?.createdBy ?? o?.bannedBy ?? o?.admin ?? o?.by
  if (b && typeof b === 'object') return b.fullName || [b.fName, b.lName].filter(Boolean).join(' ') || b.userName || b.gmail || b.id || ''
  return o?.createdByName || o?.bannedByName || o?.adminName || (b !== undefined && b !== null ? String(b) : '')
}

export const createdOf = o => o?.createdAt ?? o?.bannedAt ?? o?.insertDate ?? o?.date

export const identityKey = i => {
  if (!i) return ''
  if (i.key) return i.key
  const type = i.type ?? i.kind
  const value = i.value ?? i.ip ?? i.userId
  return type && value !== undefined ? `${type}_${value}` : String(value ?? '')
}

const toNode = (item, fallbackType) => {
  if (item === null || item === undefined) return null
  if (typeof item !== 'object') {
    const s = String(item)
    const m = s.match(/^(ip|user)_(.+)$/)
    if (m) return { key: s, type: m[1], value: m[2] }
    return { key: fallbackType ? `${fallbackType}_${s}` : s, type: fallbackType, value: s }
  }
  const type = item.type ?? item.kind ?? (item.ip ? 'ip' : item.userId !== undefined ? 'user' : fallbackType)
  const value = item.value ?? item.ip ?? item.userId ?? item.id ?? item.address
  const key = item.key ?? (type && value !== undefined ? `${type}_${value}` : String(value ?? ''))
  const bannedRaw = item.banned ?? item.isBanned ?? item.active ?? item.blocked
  return {
    key,
    type,
    value,
    banned: bannedRaw === undefined ? undefined : !!bannedRaw,
    label: item.fullName || item.name || item.userName || item.gmail || null,
    meta: [item.country, item.isp || item.org, item.city].filter(Boolean).join(' · ') || null
  }
}

const NODE_KEYS = ['nodes', 'identities', 'members', 'keys', 'items', 'related', 'relatedIdentities', 'affected']

export const normalizeCluster = payload => {
  const root = payload?.data && typeof payload.data === 'object' && !Array.isArray(payload.data) ? payload.data : payload || {}
  const c = root.cluster && typeof root.cluster === 'object' && !Array.isArray(root.cluster) ? { ...root, ...root.cluster } : root
  let nodes = []
  if (Array.isArray(payload)) nodes = payload.map(i => toNode(i))
  if (!nodes.length && Array.isArray(root.cluster)) nodes = root.cluster.map(i => toNode(i))
  if (!nodes.length) {
    for (const k of NODE_KEYS) {
      if (Array.isArray(c[k])) {
        nodes = c[k].map(i => toNode(i))
        break
      }
    }
  }
  if (!nodes.length) {
    const users = Array.isArray(c.users) ? c.users : Array.isArray(c.userIds) ? c.userIds : []
    const ips = Array.isArray(c.ips) ? c.ips : Array.isArray(c.ipAddresses) ? c.ipAddresses : []
    nodes = [...users.map(u => toNode(u, 'user')), ...ips.map(ip => toNode(ip, 'ip'))]
  }
  nodes = nodes.filter(Boolean)

  const bannedKeys = Array.isArray(c.bannedKeys) ? c.bannedKeys : Array.isArray(c.banned) ? c.banned.map(b => (typeof b === 'object' ? identityKey(b) : b)) : null
  if (bannedKeys) {
    const set = new Set(bannedKeys.map(String))
    nodes = nodes.map(n => ({ ...n, banned: n.banned ?? set.has(String(n.key)) }))
  }

  const counts = c.counts && typeof c.counts === 'object' ? c.counts : {}
  const userCount = toNum(counts.users ?? counts.user ?? c.userCount ?? c.usersCount ?? (typeof c.users === 'number' ? c.users : null)) ?? nodes.filter(n => n.type === 'user').length
  const ipCount = toNum(counts.ips ?? counts.ip ?? c.ipCount ?? c.ipsCount ?? (typeof c.ips === 'number' ? c.ips : null)) ?? nodes.filter(n => n.type === 'ip').length
  const total = toNum(counts.total ?? c.total ?? c.totalCount ?? c.size) ?? userCount + ipCount

  const bannedFlag = c.isBanned ?? (typeof c.banned === 'boolean' ? c.banned : undefined)
  return {
    nodes,
    userCount,
    ipCount,
    total,
    capped: !!(c.capped ?? c.isCapped),
    cap: toNum(c.cap ?? c.maxSize),
    banned: bannedFlag !== undefined ? !!bannedFlag : nodes.some(n => n.banned),
    bannedCount: nodes.filter(n => n.banned).length,
    activeCases: Array.isArray(c.cases) ? c.cases : Array.isArray(c.activeCases) ? c.activeCases : []
  }
}

export const NodeList = ({ nodes, emptyText = 'هویت مرتبطی یافت نشد', showBanned = false, max = 200 }) => {
  if (!nodes?.length) return <p className='text-muted mb-0'>{emptyText}</p>
  return (
    <div className='d-flex flex-wrap gap-50'>
      {nodes.slice(0, max).map(n => {
        const isIp = String(n.type).toLowerCase() === 'ip'
        const Icon = isIp ? Wifi : User
        const banned = showBanned && n.banned
        return (
          <Badge
            key={n.key}
            pill
            color={banned ? 'light-danger' : isIp ? 'light-info' : 'light-primary'}
            className='d-inline-flex align-items-center gap-25 fw-normal'
            title={[isIp ? 'آدرس IP' : 'کاربر', n.meta, banned ? 'مسدود' : null].filter(Boolean).join(' · ')}
          >
            {banned ? <Slash size={12} /> : <Icon size={12} />}
            <span dir='ltr' className='fw-bolder'>
              {String(n.value ?? n.key)}
            </span>
            {n.label ? <span>{n.label}</span> : null}
          </Badge>
        )
      })}
      {nodes.length > max ? <small className='text-muted align-self-center'>و {formatNumber(nodes.length - max)} مورد دیگر</small> : null}
    </div>
  )
}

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

export const IdentityCell = ({ type, value }) => (
  <div className='d-flex align-items-center gap-50' style={{ minWidth: 0 }}>
    <TypeBadge type={type} />
    <span dir='ltr' className='fw-bolder text-truncate' title={value === undefined || value === null ? undefined : String(value)}>
      {value ?? '—'}
    </span>
  </div>
)

export const CreatedCell = ({ row }) => (
  <div className='d-flex flex-column' style={{ minWidth: 0 }}>
    <span className='text-nowrap'>{formatDateTime(createdOf(row))}</span>
    <small className='text-muted text-truncate'>{byWhom(row) ? `توسط ${byWhom(row)}` : 'ثبت خودکار'}</small>
  </div>
)

export const ExpiryCell = ({ value }) => (value ? <span className='text-nowrap'>{formatDateTime(value)}</span> : <Badge color='light-secondary' pill>دائمی</Badge>)
