import Rating from 'react-rating'
import { Star } from 'react-feather'
import { Badge } from 'reactstrap'

import { fullName } from '@src/utility/format'

export const ticketId = t => t?.id ?? t?._id ?? t?.ticketId

export const ticketTitle = t => t?.problem || t?.title || t?.subject || t?.ticketTitle || 'بدون عنوان'

export const ticketDescribe = t => t?.describe || t?.description || t?.text || ''

export const ticketDate = t => t?.createdAt || t?.insertDate || t?.createDate || t?.date || t?.created_at

export const ticketUser = t => {
  const u = t?.user || t?.creator || t?.owner || t?.userInfo
  return (
    t?.userFullName ||
    t?.userName ||
    t?.fullName ||
    t?.creatorName ||
    (u && typeof u === 'object' ? fullName(u) : typeof u === 'string' ? u : '') ||
    ''
  )
}

export const ticketUserAvatar = t => t?.user?.currentPictureAddress || t?.user?.pictureAddress || t?.user?.avatar || t?.userImage || t?.pictureAddress

export const ticketUserContact = t => t?.user?.gmail || t?.user?.email || t?.user?.phoneNumber || t?.gmail || t?.phoneNumber || ''

export const ticketSupporter = t => {
  const s = t?.supporter || t?.support || t?.acceptor || t?.admin
  return t?.supporterName || t?.supportName || (s && typeof s === 'object' ? fullName(s) : typeof s === 'string' ? s : '') || ''
}

export const ticketRate = t => {
  const r = t?.rate ?? t?.rating ?? t?.score ?? t?.overview?.rate
  return r === null || r === undefined || r === '' ? null : Number(r)
}

export const ticketStatus = t => {
  const s = String(t?.status ?? t?.ticketStatus ?? t?.state ?? '').toLowerCase()
  if (t?.solved === true || t?.isSolved === true || s === 'solved' || s === 'resolved' || s === 'accepted') return 'solved'
  if (t?.closed === true || t?.isClosed === true || t?.isClose === true || t?.close === true || s === 'closed' || s === 'close') return 'closed'
  if (t?.accepted === true || t?.isAccepted === true) return 'solved'
  return 'open'
}

const STATUS_META = {
  open: { text: 'باز', color: 'light-warning' },
  closed: { text: 'بسته', color: 'light-secondary' },
  solved: { text: 'حل‌شده', color: 'light-success' }
}

export const TicketStatusBadge = ({ ticket }) => {
  const meta = STATUS_META[ticketStatus(ticket)]
  return (
    <Badge color={meta.color} pill className='text-nowrap'>
      {meta.text}
    </Badge>
  )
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

export const RateStars = ({ value, size = 14 }) => {
  if (value === null || value === undefined || isNaN(value)) return <span className='text-muted'>—</span>
  return (
    <Rating
      className='text-nowrap'
      readonly
      fractions={2}
      initialRating={Number(value)}
      emptySymbol={<Star size={size} className='text-secondary' />}
      fullSymbol={<Star size={size} className='text-warning' fill='currentColor' />}
    />
  )
}
