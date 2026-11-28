import { Fragment, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert, Col, Nav, NavItem, NavLink, Row, TabContent, TabPane } from 'reactstrap'
import { BookOpen, Bookmark, CreditCard, FileText, Layers, MessageSquare, Share2, UserCheck, Users } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import { Loader } from '@src/components'
import { getErrorMessage } from '@src/services/api'

import CourseInfoCard from './CourseInfoCard'
import { AssistantsTab, CommentsTab, DescriptionTab, GroupsTab, PaymentsTab, ReservesTab, SocialGroupsTab, StudentsTab } from './tabs'
import ChangeStatusModal from '../common/ChangeStatusModal'
import { deleteCourse, toggleCourseActive, toggleCourseExpire } from '../common/courseActions'
import { loadCourse, pick, truncate, useStatuses } from '../common/utils'

import '@styles/react/apps/app-users.scss'

const TABS = [
  { id: 'description', label: 'توضیحات', icon: FileText },
  { id: 'groups', label: 'گروه‌ها', icon: Layers },
  { id: 'reserves', label: 'رزروها', icon: Bookmark },
  { id: 'students', label: 'دانشجویان', icon: Users },
  { id: 'payments', label: 'پرداخت‌ها', icon: CreditCard },
  { id: 'comments', label: 'نظرات', icon: MessageSquare },
  { id: 'social', label: 'گروه‌های اجتماعی', icon: Share2 },
  { id: 'assistants', label: 'دستیاران', icon: UserCheck }
]

const CourseView = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [course, setCourse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [active, setActive] = useState('description')
  const [visited, setVisited] = useState({ description: true })
  const [statusOpen, setStatusOpen] = useState(false)
  const { options: statusOptions, nameOf } = useStatuses()

  const fetchCourse = (silent = false) => {
    if (!silent) setLoading(true)
    setError(null)
    return loadCourse(id)
      .then(c => (c && (c.title || c.courseId) ? setCourse(c) : setError('دوره یافت نشد')))
      .catch(e => setError(getErrorMessage(e, 'دوره یافت نشد')))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchCourse()
  }, [id])

  const toggleTab = tab => {
    setActive(tab)
    setVisited(v => ({ ...v, [tab]: true }))
  }

  if (loading) return <Loader />

  if (error || !course) {
    return (
      <Alert color='danger'>
        <h4 className='alert-heading'>دوره یافت نشد</h4>
        <div className='alert-body'>
          {error || 'اطلاعات دوره در دسترس نیست.'} بازگشت به <Link to='/courses'>لیست دوره‌ها</Link>
        </div>
      </Alert>
    )
  }

  const courseId = course.courseId || course.id || id
  const isActive = !!(course.isActive ?? course.active)
  const isExpire = !!course.isExpire
  const statusName = nameOf(course.statusId) || pick(course, 'statusName', 'courseStatusName')
  const teacherId = course.teacherId

  const refresh = ok => ok && fetchCourse(true)

  const renderTab = tabId => {
    if (!visited[tabId]) return null
    switch (tabId) {
      case 'description':
        return <DescriptionTab course={course} />
      case 'groups':
        return <GroupsTab courseId={courseId} courseTitle={course.title} teacherId={teacherId} />
      case 'reserves':
        return <ReservesTab courseId={courseId} teacherId={teacherId} />
      case 'students':
        return <StudentsTab courseId={courseId} />
      case 'payments':
        return <PaymentsTab courseId={courseId} />
      case 'comments':
        return <CommentsTab courseId={courseId} />
      case 'social':
        return <SocialGroupsTab courseId={courseId} courseTitle={course.title} />
      case 'assistants':
        return <AssistantsTab courseId={courseId} />
      default:
        return null
    }
  }

  return (
    <Fragment>
      <Breadcrumbs title='جزئیات دوره' data={[{ title: 'دوره‌ها', link: '/courses' }, { title: truncate(course.title, 40) || 'دوره' }]} />
      <div className='app-user-view'>
        <Nav pills className='mb-2 flex-nowrap overflow-auto pb-25'>
          {TABS.map(t => {
            const Icon = t.icon || BookOpen
            return (
              <NavItem key={t.id}>
                <NavLink active={active === t.id} onClick={() => toggleTab(t.id)} className='text-nowrap'>
                  <Icon size={16} className='me-50' />
                  <span className='fw-bold'>{t.label}</span>
                </NavLink>
              </NavItem>
            )
          })}
        </Nav>
        <Row>
          <Col xl='4' lg='5' xs='12'>
            <CourseInfoCard
              course={course}
              statusName={statusName}
              isActive={isActive}
              isExpire={isExpire}
              onToggleActive={async () => refresh(await toggleCourseActive(courseId, course.title, isActive))}
              onToggleExpire={async () => refresh(await toggleCourseExpire(courseId, course.title, isExpire))}
              onChangeStatus={() => setStatusOpen(true)}
              onDelete={async () => (await deleteCourse(courseId, course.title)) && navigate('/courses')}
            />
          </Col>
          <Col xl='8' lg='7' xs='12'>
            <TabContent activeTab={active}>
              {TABS.map(t => (
                <TabPane key={t.id} tabId={t.id}>
                  {renderTab(t.id)}
                </TabPane>
              ))}
            </TabContent>
          </Col>
        </Row>
      </div>
      <ChangeStatusModal
        open={statusOpen}
        toggle={() => setStatusOpen(false)}
        course={{ id: courseId, title: course.title, statusId: course.statusId }}
        statusOptions={statusOptions}
        onSaved={() => fetchCourse(true)}
      />
    </Fragment>
  )
}

export default CourseView
