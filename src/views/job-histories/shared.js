import { Badge } from 'reactstrap'
import { Briefcase } from 'react-feather'

import { EntityAvatar } from '@src/components'
import { formatDate } from '@src/utility/format'

export const historyId = r => r?.id ?? r?.jobHistoryId ?? r?.historyId

export const isShownOnIndex = r => !!(r?.showInFirstPage ?? r?.inIndex ?? r?.isShow ?? r?.show ?? r?.showInIndex ?? r?.historyToIndex)

export const historyUserName = r => r?.userFullName || r?.fullName || r?.user?.fullName || [r?.fName, r?.lName].filter(Boolean).join(' ') || r?.userName || (r?.userId ? `کاربر #${r.userId}` : '—')

export const workPeriod = r => {
  const start = formatDate(r?.workStartDate, '؟')
  const end = r?.inWork ? 'اکنون' : formatDate(r?.workEndDate, '؟')
  return `${start} تا ${end}`
}

export const InWorkBadge = ({ row }) => (
  <Badge pill color={row?.inWork ? 'light-success' : 'light-secondary'}>
    {row?.inWork ? 'مشغول به کار' : 'پایان همکاری'}
  </Badge>
)

export const externalUrl = href => {
  if (!href) return null
  return /^https?:\/\//.test(href) ? href : `https://${href}`
}

export const companyLink = r => {
  const site = externalUrl(r?.companyWebSite)
  const name = r?.companyName || r?.companyWebSite
  if (!name) return null
  return site ? (
    <a href={site} target='_blank' rel='noopener noreferrer' title={name}>
      {name}
    </a>
  ) : (
    <span title={name}>{name}</span>
  )
}

export const HistoryCell = ({ row }) => (
  <div className='d-flex align-items-center w-100'>
    <EntityAvatar icon={Briefcase} color={row?.inWork ? 'light-success' : 'light-secondary'} className='me-1 flex-shrink-0' />
    <div className='d-flex flex-column' style={{ minWidth: 0, width: 0, flexGrow: 1 }}>
      <span className='fw-bolder text-truncate' title={row?.jobTitle}>
        {row?.jobTitle || '—'}
      </span>
      <small className='text-truncate'>{companyLink(row) || <span className='text-muted'>شرکت ثبت نشده</span>}</small>
    </div>
  </div>
)

export const PeriodCell = ({ row }) => (
  <div className='d-flex flex-column'>
    <span className='text-nowrap'>{formatDate(row?.workStartDate, '—')}</span>
    <small className='text-muted text-nowrap'>{row?.inWork ? 'تا اکنون' : `تا ${formatDate(row?.workEndDate, '—')}`}</small>
  </div>
)

export const UNAVAILABLE_TEXT = 'سرویس سوابق شغلی هنوز روی سرور راه‌اندازی نشده است. به محض فعال شدن، سوابق همین‌جا نمایش داده می‌شوند.'
