import { useEffect, useState } from 'react'
import classnames from 'classnames'
import { Link } from 'react-router-dom'
import { Badge, DropdownItem, DropdownMenu, DropdownToggle, Spinner, UncontrolledDropdown } from 'reactstrap'
import { MoreVertical, AlertCircle } from 'react-feather'

import Avatar from '@components/avatar'
import { resolveImage } from '@src/services/api'

export const StatusBadge = ({ active, trueText = 'فعال', falseText = 'غیرفعال', trueColor = 'light-success', falseColor = 'light-secondary' }) => (
  <Badge color={active ? trueColor : falseColor} pill>
    {active ? trueText : falseText}
  </Badge>
)

export const UserAvatar = ({ src, name, size, className = 'me-1', color = 'light-primary' }) => {
  const [failed, setFailed] = useState(false)
  const img = resolveImage(src)
  const px = size === 'lg' ? 42 : 32

  useEffect(() => setFailed(false), [img])

  if (img && !failed) {
    return (
      <div className={classnames('avatar', className)}>
        <img className='object-fit-cover' src={img} alt='' width={px} height={px} onError={() => setFailed(true)} />
      </div>
    )
  }
  return <Avatar initials className={className} color={color} content={name || '؟'} size={size} />
}

export const EntityAvatar = ({ src, icon: Icon, color = 'light-primary', size, className = 'me-1', imgClassName = 'object-fit-cover' }) => {
  const [failed, setFailed] = useState(false)
  const url = typeof src === 'string' && src.startsWith(`blob:${window.location.origin}`) ? src : resolveImage(src)
  const px = size === 'lg' ? 42 : size === 'sm' ? 24 : 32

  useEffect(() => setFailed(false), [url])

  if (url && !failed) {
    return (
      <div className={classnames('avatar', className)}>
        <img className={imgClassName} src={url} alt='' width={px} height={px} onError={() => setFailed(true)} />
      </div>
    )
  }
  return <Avatar className={className} color={color} size={size} icon={Icon ? <Icon size={size === 'lg' ? 20 : 16} /> : null} />
}

export const AvatarCell = ({ src, title, subtitle, to }) => (
  <div className='d-flex justify-content-left align-items-center w-100' style={{ contain: 'inline-size' }}>
    <UserAvatar src={src} name={title} />
    <div className='d-flex flex-column' style={{ minWidth: 0, width: 0, flexGrow: 1 }}>
      {to ? (
        <Link to={to} className='text-truncate text-body' title={typeof title === 'string' ? title : undefined}>
          <span className='fw-bolder'>{title || '—'}</span>
        </Link>
      ) : (
        <span className='fw-bolder text-truncate' title={typeof title === 'string' ? title : undefined}>
          {title || '—'}
        </span>
      )}
      {subtitle ? (
        <small className='text-truncate text-muted mb-0' title={typeof subtitle === 'string' ? subtitle : undefined}>
          {subtitle}
        </small>
      ) : null}
    </div>
  </div>
)

export const RowActions = ({ items = [] }) => (
  <div className='column-action'>
    <UncontrolledDropdown>
      <DropdownToggle tag='div' className='btn btn-sm'>
        <MoreVertical size={14} className='cursor-pointer' />
      </DropdownToggle>
      <DropdownMenu container='body'>
        {items
          .filter(i => !i.hidden)
          .map((item, idx) => {
            if (item.divider) return <DropdownItem key={idx} divider />
            const Icon = item.icon
            const props = item.to ? { tag: Link, to: item.to } : { tag: 'button', type: 'button', onClick: item.onClick }
            return (
              <DropdownItem key={idx} className={`w-100 ${item.color ? `text-${item.color}` : ''}`} {...props}>
                {Icon ? <Icon size={14} className='me-50' /> : null}
                <span className='align-middle'>{item.label}</span>
              </DropdownItem>
            )
          })}
      </DropdownMenu>
    </UncontrolledDropdown>
  </div>
)

export const Loader = ({ className = 'p-5' }) => (
  <div className={`d-flex justify-content-center align-items-center ${className}`}>
    <Spinner color='primary' />
  </div>
)

export const EmptyState = ({ text = 'موردی برای نمایش وجود ندارد', icon: Icon = AlertCircle }) => (
  <div className='table-empty-state'>
    <Icon size={28} className='mb-1' />
    <div>{text}</div>
  </div>
)

export const ErrorState = ({ text, onRetry }) => (
  <div className='text-center p-4'>
    <AlertCircle size={28} className='text-danger mb-1' />
    <p className='mb-1'>{text || 'خطا در دریافت اطلاعات'}</p>
    {onRetry ? (
      <button type='button' className='btn btn-sm btn-outline-primary' onClick={onRetry}>
        تلاش مجدد
      </button>
    ) : null}
  </div>
)

export const DetailItem = ({ label, children }) => (
  <li className='mb-75'>
    <span className='fw-bolder me-25'>{label}:</span>
    <span>{children ?? '—'}</span>
  </li>
)
