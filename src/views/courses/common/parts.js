import { Link } from 'react-router-dom'
import { Badge, Card, CardBody, CardText, CardTitle } from 'reactstrap'
import { BookOpen } from 'react-feather'

import { AvatarCell, EntityAvatar, ErrorState } from '@src/components'

const STATUS_COLORS = [
  [/پیش\s*فروش/, 'light-info'],
  [/برگ[زذ]اری/, 'light-success'],
  [/اتمام/, 'light-warning'],
  [/تمام\s*شده/, 'light-secondary'],
  [/منقضی/, 'light-danger']
]

const FIT = { contain: 'inline-size', minWidth: 0 }

export const statusColorOf = name => (STATUS_COLORS.find(([re]) => re.test(name || '')) || [])[1] || 'light-primary'

export const CourseStatusBadge = ({ name }) => (name ? (
    <Badge color={statusColorOf(name)} pill className='text-nowrap'>
      {name}
    </Badge>
  ) : (
    <span className='text-muted'>—</span>
  ))

export const Fit = ({ children, className = '' }) => (
  <div className={`w-100 ${className}`} style={FIT}>
    {children}
  </div>
)

export const CourseLink = ({ id, title, className = '' }) => {
  const text = title || 'بدون عنوان'
  return id ? (
    <Link to={`/courses/${id}`} className={`d-block w-100 text-truncate ${className}`} title={text} style={FIT}>
      {text}
    </Link>
  ) : (
    <span className={`d-block w-100 text-truncate ${className}`} title={text} style={FIT}>
      {text}
    </span>
  )
}

export const CourseCell = ({ id, title, subtitle, image }) => (
  <div className='d-flex align-items-center w-100 py-50' style={FIT}>
    <EntityAvatar src={image} icon={BookOpen} />
    <div className='d-flex flex-column flex-grow-1' style={{ minWidth: 0 }}>
      <CourseLink id={id} title={title} className='fw-bolder text-body' />
      {subtitle ? (
        <small className='text-muted text-truncate' title={subtitle}>
          {subtitle}
        </small>
      ) : null}
    </div>
  </div>
)

export const TruncText = ({ text, className = '' }) => (text ? (
    <span className={`d-block w-100 text-truncate ${className}`} title={text} style={FIT}>
      {text}
    </span>
  ) : (
    <span className='text-muted'>—</span>
  ))

export const IconTitleCell = ({ icon, color = 'light-info', text }) => (
  <div className='d-flex align-items-center w-100' style={FIT}>
    <EntityAvatar icon={icon} color={color} />
    <div className='flex-grow-1' style={{ minWidth: 0 }}>
      <TruncText text={text} className='fw-bolder' />
    </div>
  </div>
)

export const PersonCell = props => (
  <Fit>
    <AvatarCell {...props} />
  </Fit>
)

export const CardHead = ({ title, subtitle, children }) => (
  <div className='card-header border-bottom flex-wrap gap-1'>
    <div>
      <CardTitle tag='h4'>{title}</CardTitle>
      {subtitle ? <CardText className='font-small-3 text-muted mb-0 mt-25'>{subtitle}</CardText> : null}
    </div>
    {children}
  </div>
)

export const ErrorCard = ({ text, onRetry }) => (
  <Card>
    <CardBody>
      <ErrorState text={text} onRetry={onRetry} />
    </CardBody>
  </Card>
)

export const isUrl = v => /^(https?:\/\/|tg:\/\/)\S+$/i.test(String(v || '').trim())

export const GroupLink = ({ href }) => {
  if (!href) return <span className='text-muted'>—</span>
  return (
    <Fit>
      {isUrl(href) ? (
        <a href={href} target='_blank' rel='noreferrer' className='ltr-text text-truncate align-middle' title={href} style={{ maxWidth: '100%' }}>
          {href}
        </a>
      ) : (
        <span className='d-block text-truncate text-muted' title={href}>
          {href}
        </span>
      )}
    </Fit>
  )
}
