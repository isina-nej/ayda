import { lazy } from 'react'

const page = loader => lazy(loader)

const Dashboard = page(() => import('../../views/dashboard'))

const UsersList = page(() => import('../../views/users/list'))
const UserView = page(() => import('../../views/users/view'))
const JobHistories = page(() => import('../../views/job-histories'))
const Notifications = page(() => import('../../views/notifications'))
const BanSystem = page(() => import('../../views/ban'))

const CoursesList = page(() => import('../../views/courses/list'))
const CourseForm = page(() => import('../../views/courses/form'))
const CourseView = page(() => import('../../views/courses/view'))
const CourseGroups = page(() => import('../../views/courses/groups'))
const CourseReserves = page(() => import('../../views/courses/reserves'))
const CourseComments = page(() => import('../../views/courses/comments'))
const CoursePayments = page(() => import('../../views/courses/payments'))
const CourseSocialGroups = page(() => import('../../views/courses/social-groups'))

const CourseAssistants = page(() => import('../../views/assistance/assistants'))
const AssistanceWorks = page(() => import('../../views/assistance/works'))
const Schedules = page(() => import('../../views/schedules'))

const Tournaments = page(() => import('../../views/tournaments/list'))
const TournamentView = page(() => import('../../views/tournaments/view'))
const Mentors = page(() => import('../../views/tournaments/mentors'))

const NewsList = page(() => import('../../views/news/list'))
const NewsForm = page(() => import('../../views/news/form'))
const NewsView = page(() => import('../../views/news/view'))
const NewsCategories = page(() => import('../../views/news/categories'))

const Tickets = page(() => import('../../views/tickets/list'))
const TicketChat = page(() => import('../../views/tickets/chat'))

const Terms = page(() => import('../../views/infrastructure/terms'))
const Buildings = page(() => import('../../views/infrastructure/buildings'))
const ClassRooms = page(() => import('../../views/infrastructure/classrooms'))
const Departments = page(() => import('../../views/infrastructure/departments'))
const Technologies = page(() => import('../../views/base-data/technologies'))
const CourseStatuses = page(() => import('../../views/base-data/statuses'))
const CourseLevels = page(() => import('../../views/base-data/levels'))

const RequestLogs = page(() => import('../../views/logs'))
const AccountSettings = page(() => import('../../views/account'))

const AppRoutes = [
  { path: '/dashboard', element: <Dashboard /> },

  { path: '/users', element: <UsersList /> },
  { path: '/users/:id', element: <UserView /> },
  { path: '/job-histories', element: <JobHistories /> },
  { path: '/notifications', element: <Notifications /> },
  { path: '/ban-system', element: <BanSystem /> },

  { path: '/courses', element: <CoursesList /> },
  { path: '/courses/new', element: <CourseForm /> },
  { path: '/courses/:id', element: <CourseView /> },
  { path: '/courses/:id/edit', element: <CourseForm /> },
  { path: '/course-groups', element: <CourseGroups /> },
  { path: '/course-reserves', element: <CourseReserves /> },
  { path: '/course-comments', element: <CourseComments /> },
  { path: '/course-payments', element: <CoursePayments /> },
  { path: '/course-social-groups', element: <CourseSocialGroups /> },

  { path: '/course-assistants', element: <CourseAssistants /> },
  { path: '/assistance-works', element: <AssistanceWorks /> },
  { path: '/schedules', element: <Schedules />, meta: { appLayout: true, className: 'app-calendar' } },

  { path: '/tournaments', element: <Tournaments /> },
  { path: '/tournaments/:id', element: <TournamentView /> },
  { path: '/mentors', element: <Mentors /> },

  { path: '/news', element: <NewsList /> },
  { path: '/news/new', element: <NewsForm /> },
  { path: '/news/:id', element: <NewsView /> },
  { path: '/news/:id/edit', element: <NewsForm /> },
  { path: '/news-categories', element: <NewsCategories /> },

  { path: '/tickets', element: <Tickets /> },
  { path: '/tickets/:id', element: <TicketChat /> },

  { path: '/terms', element: <Terms /> },
  { path: '/buildings', element: <Buildings /> },
  { path: '/classrooms', element: <ClassRooms /> },
  { path: '/departments', element: <Departments /> },
  { path: '/technologies', element: <Technologies /> },
  { path: '/course-statuses', element: <CourseStatuses /> },
  { path: '/course-levels', element: <CourseLevels /> },

  { path: '/request-logs', element: <RequestLogs /> },
  { path: '/account-settings', element: <AccountSettings /> }
]

export default AppRoutes
