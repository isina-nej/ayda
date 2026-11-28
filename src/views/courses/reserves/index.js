import { Fragment, useMemo, useState } from 'react'
import { Col, Label, Row } from 'reactstrap'
import { Bookmark, CheckCircle, Clock } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import StatsHorizontal from '@components/widgets/stats/StatsHorizontal'
import { CourseSelect, SelectInput } from '@src/components'
import api, { unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatNumber } from '@src/utility/format'

import ReservesTable from '../common/ReservesTable'
import { normalizeReserve } from '../common/utils'
import { ErrorCard } from '../common/parts'

const STATUS_OPTIONS = [
  { value: 'all', label: 'همه' },
  { value: 'pending', label: 'در انتظار تایید' },
  { value: 'accepted', label: 'تایید شده' }
]

const CourseReserves = () => {
  const [status, setStatus] = useState('pending')
  const [course, setCourse] = useState(null)
  const { data, loading, error, reload } = useApi(() => api.get('/CourseReserve'), [], {
    initialData: [],
    select: d => unwrapList(d).map(normalizeReserve)
  })

  const rows = useMemo(
    () => data.filter(r => (status === 'all' || (status === 'accepted' ? r._accept : !r._accept)) && (!course || String(r._courseId) === String(course.value))),
    [data, status, course]
  )
  const acceptedCount = data.filter(r => r._accept).length

  return (
    <Fragment>
      <Breadcrumbs title='رزرو دوره‌ها' data={[{ title: 'مدیریت دوره‌ها' }, { title: 'رزروها' }]} />
      <Row className='match-height'>
        <Col md={4}>
          <StatsHorizontal color='primary' statTitle='کل رزروها' icon={<Bookmark size={20} />} renderStats={<h3 className='fw-bolder mb-75'>{formatNumber(data.length)}</h3>} />
        </Col>
        <Col md={4}>
          <StatsHorizontal color='warning' statTitle='در انتظار تایید' icon={<Clock size={20} />} renderStats={<h3 className='fw-bolder mb-75'>{formatNumber(data.length - acceptedCount)}</h3>} />
        </Col>
        <Col md={4}>
          <StatsHorizontal color='success' statTitle='تایید شده' icon={<CheckCircle size={20} />} renderStats={<h3 className='fw-bolder mb-75'>{formatNumber(acceptedCount)}</h3>} />
        </Col>
      </Row>
      {error ? (
        <ErrorCard text={error} onRetry={reload} />
      ) : (
        <ReservesTable
          rows={rows}
          loading={loading}
          reload={reload}
          noDataText={status === 'pending' ? 'رزرو در انتظار تاییدی وجود ندارد' : 'رزروی با این فیلترها یافت نشد'}
          filters={
            <Row className='gy-1'>
              <Col md={4} xs={12}>
                <Label className='form-label'>وضعیت</Label>
                <SelectInput options={STATUS_OPTIONS} value={status} onChange={v => setStatus(v || 'all')} />
              </Col>
              <Col md={8} xs={12}>
                <Label className='form-label'>دوره</Label>
                <CourseSelect value={course} onChange={setCourse} placeholder='همه دوره‌ها' />
              </Col>
            </Row>
          }
        />
      )}
    </Fragment>
  )
}

export default CourseReserves
