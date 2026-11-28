import { Link } from 'react-router-dom'
import { Award, BookOpen, CreditCard, Users } from 'react-feather'
import { Button, Card, CardBody, CardHeader, CardText, CardTitle, Col, Row } from 'reactstrap'

import Avatar from '@components/avatar'
import medal from '@src/assets/images/illustration/badge.svg'
import { ErrorState, Loader } from '@src/components'
import { formatNumber, formatPrice } from '@src/utility/format'

const greeting = () => {
  const h = new Date().getHours()
  if (h < 12) return 'صبح بخیر'
  if (h < 17) return 'روز بخیر'
  return 'عصر بخیر'
}

const compactFmt = new Intl.NumberFormat('fa-IR', { notation: 'compact', maximumFractionDigits: 1 })

export const compactPrice = value => {
  const n = Number(value)
  if (!isFinite(n)) return '—'
  if (Math.abs(n) < 1e4) return formatNumber(n)
  if (Math.abs(n) >= 1e15) return '+۱۰۰۰ تریلیون'
  return compactFmt.format(n)
}

export const WelcomeCard = ({ user, report }) => {
  const name = user?.fullName || user?.fName || user?.email || 'مدیر'
  return (
    <Card className='card-congratulations-medal'>
      <CardBody>
        <h5 className='text-truncate pe-5'>
          {greeting()}، {name} 🎉
        </h5>
        <CardText className='font-small-3'>رزروهای تأییدشده تا امروز</CardText>
        <h3 className='mb-75 mt-2 pt-50'>
          <Link to='/course-reserves'>
            {report ? `${formatNumber(report.allReserveAccept)} از ${formatNumber(report.allReserve)}` : '—'}
          </Link>
        </h3>
        <Button tag={Link} to='/course-reserves' color='primary'>
          مشاهده رزروها
        </Button>
        <img className='congratulation-medal' src={medal} alt='' />
      </CardBody>
    </Card>
  )
}

export const StatisticsCard = ({ report, landing, loading, error, onRetry }) => {
  const items = [
    { title: report?.allUser, subtitle: 'کل کاربران', color: 'light-primary', icon: <Users size={24} /> },
    { title: landing?.teacherCount, subtitle: 'اساتید', color: 'light-info', icon: <Award size={24} /> },
    { title: landing?.courseCount, subtitle: 'دوره‌ها', color: 'light-danger', icon: <BookOpen size={24} /> },
    { title: report?.allPaymentCost, subtitle: 'پرداخت‌ها (تومان)', color: 'light-success', icon: <CreditCard size={24} />, price: true }
  ]

  return (
    <Card className='card-statistics'>
      <CardHeader>
        <CardTitle tag='h4'>آمار کلی</CardTitle>
        <CardText className='card-text font-small-2 mb-0 text-muted'>به‌روز شده همین حالا</CardText>
      </CardHeader>
      <CardBody className='statistics-body'>
        {loading ? (
          <Loader />
        ) : error ? (
          <ErrorState text={error} onRetry={onRetry} />
        ) : (
          <Row className='gy-2'>
            {items.map((item, index) => {
              const value = item.price ? compactPrice(item.title) : formatNumber(item.title)
              return (
                <Col key={index} xl='3' sm='6' xs='12'>
                  <div className='d-flex align-items-center'>
                    <Avatar color={item.color} icon={item.icon} className='me-1 flex-shrink-0' />
                    <div className='my-auto' style={{ minWidth: 0 }}>
                      <h4 className='fw-bolder mb-0 text-truncate' title={item.price ? formatPrice(item.title) : undefined}>
                        {value}
                      </h4>
                      <CardText className='font-small-3 mb-0 text-nowrap text-muted'>{item.subtitle}</CardText>
                    </div>
                  </div>
                </Col>
              )
            })}
          </Row>
        )}
      </CardBody>
    </Card>
  )
}
