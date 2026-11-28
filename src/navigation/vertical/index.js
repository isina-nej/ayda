import {
  Home,
  Users,
  Briefcase,
  Bell,
  Slash,
  BookOpen,
  Circle,
  UserCheck,
  Calendar
} from 'react-feather'

const sub = (id, title, navLink) => ({ id, title, icon: <Circle size={12} />, navLink })

export default [
  { id: 'dashboard', title: 'داشبورد', icon: <Home size={20} />, navLink: '/dashboard' },

  { header: 'کاربران' },
  { id: 'users', title: 'مدیریت کاربران', icon: <Users size={20} />, navLink: '/users' },
  { id: 'jobHistories', title: 'سوابق شغلی', icon: <Briefcase size={20} />, navLink: '/job-histories' },
  { id: 'notifications', title: 'اعلان‌ها', icon: <Bell size={20} />, navLink: '/notifications' },
  { id: 'ban', title: 'سیستم مسدودسازی', icon: <Slash size={20} />, navLink: '/ban-system' },

  { header: 'آموزش' },
  {
    id: 'courses',
    title: 'دوره‌ها',
    icon: <BookOpen size={20} />,
    children: [
      sub('coursesList', 'لیست دوره‌ها', '/courses'),
      sub('courseNew', 'افزودن دوره', '/courses/new'),
      sub('courseGroups', 'گروه‌های دوره', '/course-groups'),
      sub('courseReserves', 'رزروها', '/course-reserves'),
      sub('courseComments', 'نظرات دوره‌ها', '/course-comments'),
      sub('coursePayments', 'پرداخت‌ها', '/course-payments'),
      sub('courseSocial', 'گروه‌های اجتماعی', '/course-social-groups'),
      {
        id: 'baseData',
        title: 'داده‌های پایه دوره',
        icon: <Circle size={12} />,
        children: [
          sub('technologies', 'تکنولوژی‌ها', '/technologies'),
          sub('courseStatuses', 'وضعیت‌های دوره', '/course-statuses'),
          sub('courseLevels', 'سطوح دوره', '/course-levels')
        ]
      }
    ]
  },
  {
    id: 'assistance',
    title: 'دستیاران آموزشی',
    icon: <UserCheck size={20} />,
    children: [sub('assistants', 'دستیاران دوره', '/course-assistants'), sub('assistanceWorks', 'وظایف دستیاران', '/assistance-works')]
  },
  { id: 'schedules', title: 'برنامه زمانی', icon: <Calendar size={20} />, navLink: '/schedules' }
]

