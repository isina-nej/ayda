import { Fragment } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge, Button, Card, CardBody, Col, Row } from 'reactstrap'
import { BookOpen, Clock, Edit, Heart, Power, RefreshCw, Star, ThumbsDown, Trash2, Users } from 'react-feather'

import Avatar from '@components/avatar'
import { DetailItem } from '@src/components'
import { formatDate, formatDateTime, formatNumber, formatPrice } from '@src/utility/format'
import { courseImageOf, pick } from '../common/utils'
import { statusColorOf } from '../common/parts'

const Stat = ({ icon, color, value, label }) => (
  <div className='d-flex align-items-center'>
    <Avatar color={`light-${color}`} icon={icon} className='rounded flex-shrink-0 m-0' />
    <div className='ms-75' style={{ minWidth: 0 }}>
      <h5 className='mb-0 fw-bolder text-nowrap'>{value}</h5>
      <small className='text-muted text-nowrap'>{label}</small>
    </div>
  </div>
)

const CourseInfoCard = ({ course, statusName, isActive, isExpire, onToggleActive, onToggleExpire, onChangeStatus, onDelete }) => {
  const navigate = useNavigate()
  const img = courseImageOf({ imageAddress: course.imageAddress, tumbImageAddress: course.tumbImageAddress })
  const techs = (course._publicDetails?.courseTech || course.courseTech || course.technologies || [])
    .map(t => t?.tech?.techName || t?.techName)
    .filter(Boolean)
  const rate = pick(course, 'courseRate', 'currentRate')
  const students = pick(course, 'studentCount', 'courseUserTotal', 'currentRegistrants')
  const typeName = pick(course, 'courseTypeName', 'typeName')
  const termName = pick(course, 'termName')
  const className = pick(course, 'classRoomName', 'courseClassRoomName')

  return (
    <Card>
      <CardBody>
        <div className='user-avatar-section'>
          {img ? (
            <img src={img} alt={course.title} className='w-100 rounded object-fit-cover mb-2' style={{ height: 190 }} />
          ) : (
            <div className='w-100 rounded bg-light-primary d-flex align-items-center justify-content-center mb-2' style={{ height: 190 }}>
              <BookOpen size={56} />
            </div>
          )}
          <div className='text-center'>
            <h4 className='mb-50 text-break'>{course.title}</h4>
            {course.miniDescribe ? <p className='text-muted mb-75'>{course.miniDescribe}</p> : null}
            <div className='d-flex justify-content-center flex-wrap gap-50'>
              {statusName ? (
                <Badge color={statusColorOf(statusName)} pill>
                  {statusName}
                </Badge>
              ) : null}
              <Badge color={isActive ? 'light-success' : 'light-secondary'} pill>
                {isActive ? 'فعال' : 'غیرفعال'}
              </Badge>
              {isExpire ? (
                <Badge color='light-danger' pill>
                  منقضی
                </Badge>
              ) : null}
            </div>
          </div>
        </div>
        <Row className='gy-2 my-2'>
          <Col xs={6}>
            <Stat icon={<Users size={18} />} color='primary' value={`${formatNumber(students)} / ${formatNumber(course.capacity, '—')}`} label='دانشجو / ظرفیت' />
          </Col>
          <Col xs={6}>
            <Stat icon={<Star size={18} />} color='warning' value={rate !== undefined ? Number(rate).toLocaleString('fa-IR', { maximumFractionDigits: 1 }) : '—'} label='امتیاز' />
          </Col>
          <Col xs={6}>
            <Stat icon={<Heart size={18} />} color='danger' value={formatNumber(course.likeCount)} label='پسند' />
          </Col>
          <Col xs={6}>
            <Stat icon={<ThumbsDown size={18} />} color='secondary' value={formatNumber(pick(course, 'dissLikeCount', 'disslikeCount'))} label='نپسندیدن' />
          </Col>
        </Row>
        <h4 className='fw-bolder border-bottom pb-50 mb-1'>جزئیات</h4>
        <div className='info-container'>
          <ul className='list-unstyled'>
            <DetailItem label='مدرس'>{pick(course, 'teacherName', 'fullName') || '—'}</DetailItem>
            <DetailItem label='قیمت'>{Number(course.cost) ? formatPrice(course.cost) : 'رایگان'}</DetailItem>
            <DetailItem label='سطح'>{pick(course, 'courseLevelName', 'levelName') || '—'}</DetailItem>
            {typeName ? <DetailItem label='نوع'>{typeName}</DetailItem> : null}
            {termName ? <DetailItem label='ترم'>{termName}</DetailItem> : null}
            {className ? <DetailItem label='کلاس'>{className}</DetailItem> : null}
            {course.sessionNumber ? <DetailItem label='تعداد جلسات'>{formatNumber(course.sessionNumber)}</DetailItem> : null}
            <DetailItem label='تاریخ شروع'>{formatDate(course.startTime)}</DetailItem>
            <DetailItem label='تاریخ پایان'>{formatDate(course.endTime)}</DetailItem>
            {course.lastUpdate ? <DetailItem label='آخرین بروزرسانی'>{formatDateTime(course.lastUpdate)}</DetailItem> : null}
            {techs.length ? (
              <DetailItem label='تکنولوژی‌ها'>
                <Fragment>
                  {techs.map((t, i) => (
                    <Badge key={i} color='light-info' pill className='me-25 mb-25'>
                      {t}
                    </Badge>
                  ))}
                </Fragment>
              </DetailItem>
            ) : null}
            <DetailItem label='شناسه'>
              <span className='ltr-text font-small-2 text-muted text-break'>{course.courseId || course.id}</span>
            </DetailItem>
          </ul>
        </div>
        <Row className='g-1 pt-50'>
          <Col xs={6}>
            <Button color='primary' block className='text-nowrap' onClick={() => navigate(`/courses/${course.courseId || course.id}/edit`)}>
              <Edit size={14} className='me-50' />
              ویرایش
            </Button>
          </Col>
          <Col xs={6}>
            <Button color='primary' outline block className='text-nowrap' onClick={onChangeStatus}>
              <RefreshCw size={14} className='me-50' />
              تغییر وضعیت
            </Button>
          </Col>
          <Col xs={6}>
            <Button color={isActive ? 'warning' : 'success'} outline block className='text-nowrap' onClick={onToggleActive}>
              <Power size={14} className='me-50' />
              {isActive ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
            </Button>
          </Col>
          <Col xs={6}>
            <Button color='secondary' outline block className='text-nowrap' onClick={onToggleExpire}>
              <Clock size={14} className='me-50' />
              {isExpire ? 'خروج از انقضا' : 'منقضی کردن'}
            </Button>
          </Col>
          <Col xs={12}>
            <Button color='danger' outline block onClick={onDelete}>
              <Trash2 size={14} className='me-50' />
              حذف دوره
            </Button>
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default CourseInfoCard
