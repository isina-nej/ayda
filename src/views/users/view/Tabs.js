import { Fragment, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Card, CardBody, CardHeader, CardText, CardTitle, Nav, NavItem, NavLink, TabContent, TabPane } from 'reactstrap'
import { BookOpen, Calendar, CreditCard, FileText, Shield, Star } from 'react-feather'
import { normalizePayment } from '@src/views/courses/common/utils'

import { DataTableCard, EmptyState, EntityAvatar, ErrorState, Loader, StatusBadge } from '@src/components'
import api, { resolveImage, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDate, formatNumber, formatPrice } from '@src/utility/format'

import { UnavailableState, allowMissing } from '../constants'

import RolesTab from './RolesTab'
import { COURSE_KEYS, RESERVE_KEYS } from './helpers'
import { findArrayCI, useCourseRows } from './courseRows'

const pick = (obj, keys) => {
  for (const k of keys) if (obj?.[k] !== undefined && obj?.[k] !== null && obj?.[k] !== '') return obj[k]
  return undefined
}


const rowTitle = r => r._title || '—'

const CourseCell = ({ row, subtitle }) => {
  const id = row._courseId
  const title = rowTitle(row)
  return (
    <div className='d-flex align-items-center w-100'>
      <EntityAvatar src={row._image} icon={BookOpen} className='me-1 flex-shrink-0' />
      <div className='d-flex flex-column' style={{ minWidth: 0, width: 0, flexGrow: 1 }}>
        {id ? (
          <Link to={`/courses/${id}`} className='fw-bolder text-body text-truncate' title={title}>
            {title}
          </Link>
        ) : (
          <span className='fw-bolder text-truncate' title={title}>
            {title}
          </span>
        )}
        {subtitle ? (
          <small className='text-muted text-truncate' title={subtitle}>
            {subtitle}
          </small>
        ) : null}
      </div>
    </div>
  )
}

const Muted = () => <span className='text-muted'>—</span>
const DateText = ({ value }) => (value ? <span className='text-nowrap'>{formatDate(value)}</span> : <Muted />)
const Money = ({ value }) => {
  if (value === undefined || value === null || value === '') return <Muted />
  if (Number(value) === 0) return <span className='text-nowrap'>رایگان</span>
  return <span className='text-nowrap'>{formatPrice(value)}</span>
}

const teacherOf = r => [r._teacher, r._term || r._group].filter(Boolean).join(' · ')

const CoursesTab = ({ rows }) => {
  const data = useCourseRows(rows)
  return (
    <DataTableCard
      title='دوره‌های کاربر'
      data={data}
      exportName='user-courses'
      searchKeys={[rowTitle, teacherOf]}
      noDataText='کاربر در دوره‌ای ثبت‌نام نکرده است'
      columns={[
        { name: 'دوره', minWidth: '260px', selector: rowTitle, cell: r => <CourseCell row={r} subtitle={teacherOf(r)} /> },
        { name: 'هزینه', minWidth: '130px', maxWidth: '170px', selector: r => r._cost ?? '', cell: r => <Money value={r._cost} /> },
        {
          name: 'وضعیت دوره',
          minWidth: '120px',
          maxWidth: '150px',
          selector: r => r._status || '',
          cell: r => (r._status ? <Badge color='light-info' pill>{r._status}</Badge> : <Muted />)
        },
        { name: 'تاریخ', minWidth: '120px', maxWidth: '150px', selector: r => formatDate(r._date), cell: r => <DateText value={r._date} /> }
      ]}
    />
  )
}

const ReservesTab = ({ rows }) => {
  const data = useCourseRows(rows)
  return (
    <DataTableCard
      title='رزروهای کاربر'
      data={data}
      exportName='user-reserves'
      searchKeys={[rowTitle]}
      noDataText='رزروی برای این کاربر ثبت نشده است'
      columns={[
        { name: 'دوره', minWidth: '260px', selector: rowTitle, cell: r => <CourseCell row={r} subtitle={r._teacher} /> },
        { name: 'تاریخ رزرو', minWidth: '130px', maxWidth: '160px', selector: r => formatDate(r._reserveDate), cell: r => <DateText value={r._reserveDate} /> },
        {
          name: 'وضعیت',
          minWidth: '120px',
          maxWidth: '140px',
          selector: r => (r._accept ? 'تأییدشده' : 'در انتظار تأیید'),
          cell: r => <StatusBadge active={r._accept} trueText='تأییدشده' falseText='در انتظار تأیید' falseColor='light-warning' />
        }
      ]}
    />
  )
}

const skillName = s => (typeof s === 'string' ? s : pick(s, ['techName', 'skillName', 'name', 'title', 'skill']) || '—')
const skillLevel = s => {
  if (!s || typeof s !== 'object') return null
  if (s.level) return s.level
  const p = Number(s.percent)
  return isFinite(p) && s.percent !== null && s.percent !== undefined ? `${formatNumber(p)}٪` : null
}

const SkillsTab = ({ userId }) => {
  const { data, loading, error, reload } = useApi(() => allowMissing(api.get(`/User/UserSkills/${userId}`)), [userId], {
    initialData: { list: [], unavailable: false },
    select: d => (d?.unavailable ? { list: [], unavailable: true } : { list: unwrapList(d), unavailable: false })
  })
  return (
    <Card>
      <CardHeader className='border-bottom'>
        <div>
          <CardTitle tag='h4'>مهارت‌ها</CardTitle>
          <CardText className='font-small-3 text-muted mb-0 mt-25'>مهارت‌ها و فناوری‌هایی که کاربر در پروفایل خود ثبت کرده است</CardText>
        </div>
      </CardHeader>
      <CardBody className='pt-2'>
        {loading ? (
          <Loader />
        ) : error ? (
          <ErrorState text={error} onRetry={reload} />
        ) : data.unavailable ? (
          <UnavailableState icon={Star} title='مهارت‌ها به‌زودی' text='نمایش مهارت‌های کاربران هنوز روی سرور فعال نشده است. پس از راه‌اندازی، مهارت‌ها همین‌جا نمایش داده می‌شوند.' />
        ) : !data.list.length ? (
          <EmptyState icon={Star} text='مهارتی برای این کاربر ثبت نشده است' />
        ) : (
          <div className='d-flex flex-wrap gap-1'>
            {data.list.map((s, i) => {
              const level = skillLevel(s)
              return (
                <Badge key={s?.id ?? i} color='light-primary' pill className='px-1 py-50 font-small-3'>
                  <bdi>{skillName(s)}</bdi>
                  {level ? <bdi className='opacity-75 ms-50'>{level}</bdi> : null}
                </Badge>
              )
            })}
          </div>
        )}
      </CardBody>
    </Card>
  )
}

const PaymentsTab = ({ userId }) => {
  const { data, loading } = useApi(() => api.get('/CoursePayment/UserPayList', { params: { StudentId: userId } }), [userId], {
    initialData: [],
    select: d => unwrapList(d)
  })
  const rows = useCourseRows(data)
  const amount = r => normalizePayment(r)._paid
  const payDate = r => normalizePayment(r)._date
  return (
    <DataTableCard
      title='پرداخت‌ها'
      data={rows}
      loading={loading}
      exportName='user-payments'
      searchKeys={[rowTitle, r => r._group || '']}
      noDataText='پرداختی برای این کاربر ثبت نشده است'
      columns={[
        { name: 'دوره', minWidth: '200px', selector: rowTitle, cell: r => <CourseCell row={r} subtitle={r._group} /> },
        {
          name: 'مبلغ و تاریخ',
          minWidth: '150px',
          maxWidth: '190px',
          selector: r => `${amount(r) ?? ''} - ${formatDate(payDate(r))}`,
          cell: r => (
            <div className='d-flex flex-column'>
              <span className='fw-bolder'>
                <Money value={amount(r)} />
              </span>
              <small className='text-muted text-nowrap'>{payDate(r) ? formatDate(payDate(r)) : '—'}</small>
            </div>
          )
        },
        {
          name: 'وضعیت',
          minWidth: '120px',
          maxWidth: '140px',
          selector: r => (normalizePayment(r)._accept ? 'تأییدشده' : 'در انتظار تأیید'),
          cell: r => <StatusBadge active={normalizePayment(r)._accept} trueText='تأییدشده' falseText='در انتظار تأیید' falseColor='light-warning' />
        },
        {
          name: 'رسید',
          width: '70px',
          center: true,
          cell: r => {
            const img = resolveImage(normalizePayment(r)._image)
            return img ? (
              <a href={img} target='_blank' rel='noopener noreferrer' title='مشاهده رسید' aria-label='مشاهده رسید'>
                <FileText size={16} />
              </a>
            ) : (
              <Muted />
            )
          }
        }
      ]}
    />
  )
}

const UserTabs = ({ user, onChanged }) => {
  const courses = findArrayCI(user, COURSE_KEYS)
  const reserves = findArrayCI(user, RESERVE_KEYS)

  const tabs = useMemo(
    () => [
      courses && { id: 'courses', label: 'دوره‌ها', icon: BookOpen },
      reserves && { id: 'reserves', label: 'رزروها', icon: Calendar },
      { id: 'roles', label: 'نقش‌ها', icon: Shield },
      { id: 'skills', label: 'مهارت‌ها', icon: Star },
      { id: 'payments', label: 'پرداخت‌ها', icon: CreditCard }
    ].filter(Boolean),
    [!!courses, !!reserves]
  )
  const [active, setActive] = useState(null)
  const current = active && tabs.some(t => t.id === active) ? active : tabs[0].id

  return (
    <Fragment>
      <Nav pills className='mb-2 flex-nowrap overflow-auto'>
        {tabs.map(t => {
          const Icon = t.icon
          return (
            <NavItem key={t.id}>
              <NavLink active={current === t.id} onClick={() => setActive(t.id)} className='text-nowrap'>
                <Icon className='font-medium-3 me-50' />
                <span className='fw-bold'>{t.label}</span>
              </NavLink>
            </NavItem>
          )
        })}
      </Nav>
      <TabContent activeTab={current}>
        {courses ? (
          <TabPane tabId='courses'>
            <CoursesTab rows={courses} />
          </TabPane>
        ) : null}
        {reserves ? (
          <TabPane tabId='reserves'>
            <ReservesTab rows={reserves} />
          </TabPane>
        ) : null}
        <TabPane tabId='roles'>
          <RolesTab user={user} onChanged={onChanged} />
        </TabPane>
        <TabPane tabId='skills'>{current === 'skills' ? <SkillsTab userId={user.id} /> : null}</TabPane>
        <TabPane tabId='payments'>{current === 'payments' ? <PaymentsTab userId={user.id} /> : null}</TabPane>
      </TabContent>
    </Fragment>
  )
}

export default UserTabs
