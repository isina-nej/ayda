import { Link } from 'react-router-dom'
import { BookOpen, Heart, Star } from 'react-feather'
import { Badge, Card, CardBody, CardHeader, CardTitle, Table } from 'reactstrap'

import { EmptyState, EntityAvatar, ErrorState, Loader, StatusBadge, UserAvatar } from '@src/components'
import api, { unwrapList, unwrapTotal } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDate, formatNumber, formatPrice } from '@src/utility/format'

import { userName, userPicture } from '@src/views/users/constants'

const State = ({ loading, error, onRetry, empty, children }) => {
  if (loading) return <Loader />
  if (error) return <ErrorState text={error} onRetry={onRetry} />
  if (empty) return <EmptyState />
  return children
}

const Header = ({ title, to }) => (
  <CardHeader>
    <CardTitle tag='h4'>{title}</CardTitle>
    {to ? (
      <Link to={to} className='font-small-3'>
        مشاهده همه
      </Link>
    ) : null}
  </CardHeader>
)

const fetchLatestUsers = async (count = 5) => {
  const first = await api.get('/User/UserMannage', { params: { PageNumber: 1, RowsOfPage: count, SortingCol: 'InsertDate', SortType: 'DESC' } })
  const firstList = unwrapList(first.data, 'listUser')
  const total = unwrapTotal(first.data, firstList)
  if (total <= count) return firstList
  const lastPage = Math.ceil(total / count)
  const pages = [lastPage, lastPage - 1].filter(p => p > 1)
  const results = await Promise.all(pages.map(p => api.get('/User/UserMannage', { params: { PageNumber: p, RowsOfPage: count } })))
  const seen = new Set()
  const merged = [...firstList, ...results.flatMap(r => unwrapList(r.data, 'listUser'))].filter(u => !seen.has(u.id) && seen.add(u.id))
  const time = u => new Date(u.insertDate).getTime() || 0
  return merged.sort((a, b) => time(b) - time(a) || (Number(b.id) || 0) - (Number(a.id) || 0)).slice(0, count)
}

export const LatestUsersCard = () => {
  const { data, loading, error, reload } = useApi(fetchLatestUsers, [], { initialData: [] })
  return (
    <Card className='card-company-table'>
      <Header title='آخرین کاربران' to='/users' />
      <State loading={loading} error={error} onRetry={reload} empty={!data.length}>
        <Table responsive className='mb-0'>
          <thead>
            <tr>
              <th>کاربر</th>
              <th>تاریخ عضویت</th>
              <th>وضعیت</th>
            </tr>
          </thead>
          <tbody>
            {data.map(u => (
              <tr key={u.id}>
                <td>
                  <div className='d-flex align-items-center'>
                    <UserAvatar src={userPicture(u)} name={userName(u)} />
                    <div style={{ minWidth: 0 }}>
                      <Link to={`/users/${u.id}`} className='fw-bolder text-body d-block text-truncate'>
                        {userName(u)}
                      </Link>
                      <small className='text-muted ltr-text'>{u.gmail || u.phoneNumber || ''}</small>
                    </div>
                  </div>
                </td>
                <td className='text-nowrap'>{formatDate(u.insertDate)}</td>
                <td>
                  <StatusBadge active={u.active && !u.isDelete} falseText={u.isDelete ? 'حذف‌شده' : 'غیرفعال'} />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </State>
    </Card>
  )
}

const CourseRow = ({ c, meta }) => (
  <div className='transaction-item'>
    <div className='d-flex align-items-center' style={{ minWidth: 0 }}>
      <EntityAvatar src={c.tumbImageAddress || c.imageAddress} icon={BookOpen} size='lg' />
      <div style={{ minWidth: 0 }}>
        <Link to={`/courses/${c.courseId ?? c.id}`} className='transaction-title fw-bolder text-body d-block text-truncate'>
          {c.title || 'بدون عنوان'}
        </Link>
        <small className='text-muted'>{c.teacherName || c.fullName || c.teacher?.fullName || '—'}</small>
      </div>
    </div>
    <div className='text-end text-nowrap ms-1'>{meta}</div>
  </div>
)

export const LatestCoursesCard = () => {
  const { data, loading, error, reload } = useApi(() => api.get('/Course/CourseList', { params: { PageNumber: 1, RowsOfPage: 5 } }), [], {
    initialData: [],
    select: d => unwrapList(d, 'courseDtos')
  })
  return (
    <Card className='card-transaction'>
      <Header title='آخرین دوره‌ها' to='/courses' />
      <CardBody>
        <State loading={loading} error={error} onRetry={reload} empty={!data.length}>
          {data.map(c => (
            <CourseRow
              key={c.courseId ?? c.id}
              c={c}
              meta={
                <>
                  <div className='fw-bolder'>{formatPrice(c.cost)}</div>
                  <small className='text-muted'>{formatDate(c.lastUpdate || c.startTime)}</small>
                </>
              }
            />
          ))}
        </State>
      </CardBody>
    </Card>
  )
}

export const TopCoursesCard = () => {
  const { data, loading, error, reload } = useApi(() => api.get('/Home/GetCoursesTop', { params: { Count: 5 } }), [], {
    initialData: [],
    select: d => unwrapList(d).slice(0, 5)
  })
  return (
    <Card className='card-transaction'>
      <Header title='دوره‌های برتر' to='/courses' />
      <CardBody>
        <State loading={loading} error={error} onRetry={reload} empty={!data.length}>
          {data.map((c, i) => (
            <CourseRow
              key={c.courseId ?? i}
              c={c}
              meta={
                <div className='d-flex flex-column align-items-end'>
                  <Badge color='light-warning' pill className='mb-25'>
                    <Star size={12} className='me-25' />
                    {formatNumber(Math.round(((typeof c.courseRate === 'object' ? c.courseRate?.avg : c.courseRate) ?? 0) * 10) / 10)}
                  </Badge>
                  <small className='text-muted'>
                    <Heart size={12} className='me-25' />
                    {formatNumber(c.likeCount)}
                  </small>
                </div>
              }
            />
          ))}
        </State>
      </CardBody>
    </Card>
  )
}
