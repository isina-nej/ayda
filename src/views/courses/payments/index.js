import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, CardBody, Col, Label, Nav, NavItem, NavLink, Row, TabContent, TabPane } from 'reactstrap'
import { CreditCard, DollarSign, Eye, User, Users } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import StatsHorizontal from '@components/widgets/stats/StatsHorizontal'
import { CourseSelect, EmptyState, UserSelect } from '@src/components'
import api, { unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatNumber, formatPrice } from '@src/utility/format'

import { PaymentsTable, WhoPaidView } from '../common/PaymentsParts'
import { normalizePayment } from '../common/utils'
import { ErrorCard } from '../common/parts'

const CoursePaymentsTab = ({ courseId }) => {
  const { data, loading, error, reload } = useApi(() => api.get('/CoursePayment', { params: { CourseId: courseId } }), [courseId], {
    initialData: [],
    select: d => unwrapList(d)
  })
  if (error) return <ErrorCard text={error} onRetry={reload} />
  const total = data.map(normalizePayment).reduce((s, p) => s + (Number(p._paid) || 0), 0)
  return (
    <Fragment>
      <Row className='match-height'>
        <Col md={6}>
          <StatsHorizontal color='primary' statTitle='تعداد پرداخت‌ها' icon={<CreditCard size={20} />} renderStats={<h3 className='fw-bolder mb-75'>{formatNumber(data.length)}</h3>} />
        </Col>
        <Col md={6}>
          <StatsHorizontal color='success' statTitle='جمع مبالغ' icon={<DollarSign size={20} />} renderStats={<h3 className='fw-bolder mb-75'>{formatPrice(total)}</h3>} />
        </Col>
      </Row>
      <PaymentsTable title='پرداخت‌های ثبت‌شده' rows={data} loading={loading} />
    </Fragment>
  )
}

const StudentPaymentsTab = ({ courseId }) => {
  const [student, setStudent] = useState(null)
  const studentId = student?.value
  const { data, loading, error, reload } = useApi(
    () => (studentId ? api.get('/CoursePayment/UserPayList', { params: { CourseId: courseId, StudentId: studentId } }) : Promise.resolve({ data: [], status: 200 })),
    [courseId, studentId],
    { initialData: [], select: d => unwrapList(d) }
  )
  return (
    <Fragment>
      <Card>
        <CardBody>
          <Label className='form-label'>دانشجو</Label>
          <UserSelect value={student} onChange={setStudent} placeholder='جستجوی نام یا شماره دانشجو...' />
        </CardBody>
      </Card>
      {!studentId ? (
        <Card>
          <EmptyState icon={User} text='برای مشاهده پرداخت‌ها یک دانشجو انتخاب کنید' />
        </Card>
      ) : error ? (
        <ErrorCard text={error} onRetry={reload} />
      ) : (
        <PaymentsTable title={`پرداخت‌های ${student.label}`} rows={data} loading={loading} exportName='student-payments' />
      )}
    </Fragment>
  )
}

const CoursePayments = () => {
  const [course, setCourse] = useState(null)
  const [active, setActive] = useState('payments')
  const courseId = course?.value

  return (
    <Fragment>
      <Breadcrumbs title='پرداخت‌های دوره' data={[{ title: 'مدیریت دوره‌ها' }, { title: 'پرداخت‌ها' }]} />
      <Card>
        <CardBody>
          <Row className='align-items-end gy-1'>
            <Col lg={6} md={8} xs={12}>
              <Label className='form-label'>دوره</Label>
              <CourseSelect value={course} onChange={setCourse} />
            </Col>
            {courseId ? (
              <Col lg={6} md={4} xs={12} className='d-flex justify-content-md-end'>
                <Button color='primary' outline tag={Link} to={`/courses/${courseId}`}>
                  <Eye size={14} className='me-50' />
                  مشاهده صفحه دوره
                </Button>
              </Col>
            ) : null}
          </Row>
        </CardBody>
      </Card>
      {!courseId ? (
        <Card>
          <EmptyState icon={CreditCard} text='برای مشاهده پرداخت‌ها ابتدا یک دوره انتخاب کنید' />
        </Card>
      ) : (
        <Fragment>
          <Nav pills className='mb-2 flex-nowrap overflow-auto pb-25'>
            <NavItem>
              <NavLink className='text-nowrap' active={active === 'payments'} onClick={() => setActive('payments')}>
                <CreditCard size={16} className='me-50' />
                <span className='fw-bold'>پرداخت‌ها</span>
              </NavLink>
            </NavItem>
            <NavItem>
              <NavLink className='text-nowrap' active={active === 'who'} onClick={() => setActive('who')}>
                <Users size={16} className='me-50' />
                <span className='fw-bold'>وضعیت پرداخت دانشجویان</span>
              </NavLink>
            </NavItem>
            <NavItem>
              <NavLink className='text-nowrap' active={active === 'student'} onClick={() => setActive('student')}>
                <User size={16} className='me-50' />
                <span className='fw-bold'>به تفکیک دانشجو</span>
              </NavLink>
            </NavItem>
          </Nav>
          <TabContent activeTab={active}>
            <TabPane tabId='payments'>{active === 'payments' && <CoursePaymentsTab courseId={courseId} />}</TabPane>
            <TabPane tabId='who'>{active === 'who' && <WhoPaidView courseId={courseId} />}</TabPane>
            <TabPane tabId='student'>
              <StudentPaymentsTab key={courseId} courseId={courseId} />
            </TabPane>
          </TabContent>
        </Fragment>
      )}
    </Fragment>
  )
}

export default CoursePayments
