import { useEffect, useState } from 'react'

import api, { resolveImage, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatNumber, fullName } from '@src/utility/format'

export const pick = (obj, ...keys) => {
  if (!obj) return undefined
  for (const k of keys) {
    const v = obj[k]
    if (v !== undefined && v !== null && v !== '') return v
  }
  return undefined
}

export const truncate = (text, n = 60) => {
  const s = String(text || '')
  return s.length > n ? `${s.slice(0, n)}…` : s
}

export const courseIdOf = c => pick(c, 'courseId', 'id')

export const courseImageOf = c => resolveImage(pick(c, 'tumbImageAddress', 'imageAddress', 'currentImageAddressTumb', 'currentImageAddress', 'image'))

export const teacherNameOf = c => pick(c, 'fullName', 'teacherName') || fullName(c?.teacher) || '—'

export const normalizeReserve = r => ({
  ...r,
  _id: pick(r, 'reserveId', 'id'),
  _courseId: pick(r, 'courseId') || r?.course?.courseId || r?.course?.id,
  _courseName: pick(r, 'courseName', 'courseTitle', 'title') || r?.course?.title || '—',
  _studentId: pick(r, 'studentId', 'userId') ?? r?.student?.id,
  _studentName: pick(r, 'studentName', 'userFullName', 'fullName', 'studentFullName') || fullName(r?.student) || '—',
  _date: pick(r, 'reserverDate', 'reserveDate', 'insertDate', 'inserDate', 'createdAt'),
  _accept: !!pick(r, 'accept', 'isAccept', 'accepted')
})

export const normalizeGroup = g => ({
  ...g,
  _id: pick(g, 'groupId', 'id'),
  _name: pick(g, 'groupName', 'name') || '—',
  _capacity: pick(g, 'groupCapacity', 'capacity'),
  _courseId: pick(g, 'courseId', 'CourseId'),
  _courseName: pick(g, 'courseName', 'courseTitle', 'title') || g?.course?.title,
  _teacherId: pick(g, 'teacherId', 'TeacherId'),
  _teacherName: pick(g, 'teacherName', 'fullName') || fullName(g?.teacher)
})

export const normalizeComment = c => {
  const acceptReplies = Number(pick(c, 'acceptReplysCount', 'acceptReplyCount') || 0)
  const notAcceptReplies = Number(pick(c, 'notAcceptReplysCount', 'notAcceptReplyCount') || 0)
  const replies = pick(c, 'replyCount', 'repliesCount', 'replyCommentCount')
  return {
    ...c,
    _id: pick(c, 'commentId', 'id'),
    _courseId: pick(c, 'courseId') || c?.course?.courseId,
    _courseTitle: pick(c, 'courseTitle', 'courseName') || c?.course?.title || '—',
    _userId: pick(c, 'userId', 'studentId'),
    _userName: pick(c, 'userFullName', 'author', 'fullName', 'userName') || fullName(c?.user) || '—',
    _userPicture: pick(c, 'pictureAddress', 'userPicture', 'userImage'),
    _title: pick(c, 'commentTitle', 'title') || '',
    _describe: pick(c, 'describe', 'commentDescribe', 'text') || '',
    _date: pick(c, 'insertDate', 'inserDate', 'createdAt'),
    _accept: !!pick(c, 'accept', 'isAccept', 'accepted'),
    _parentId: pick(c, 'parentId', 'parentCommentId'),
    _replies: replies !== undefined ? Number(replies) : acceptReplies + notAcceptReplies,
    _likes: pick(c, 'likeCount'),
    _dislikes: pick(c, 'disslikeCount', 'dissLikeCount')
  }
}

export const normalizeCourseUser = u => ({
  ...u,
  _id: pick(u, 'courseUserId', 'id', 'studentId'),
  _studentId: pick(u, 'studentId', 'userId'),
  _name: pick(u, 'studentName', 'fullName', 'userFullName') || fullName(u) || fullName(u?.student) || '—',
  _paid: !!pick(u, 'peymentDone', 'paymentDone', 'isPaid'),
  _group: pick(u, 'groupName', 'courseGroupName'),
  _date: pick(u, 'insertDate', 'inserDate', 'registerDate')
})

const lowerKeys = obj => (obj && typeof obj === 'object' ? Object.keys(obj).reduce((m, k) => ((m[k.toLowerCase()] = k), m), {}) : {})

const pickCI = (obj, ...keys) => {
  if (!obj || typeof obj !== 'object') return undefined
  const map = lowerKeys(obj)
  for (const k of keys) {
    const real = map[k.toLowerCase()]
    const v = real !== undefined ? obj[real] : undefined
    if (v !== undefined && v !== null && v !== '') return v
  }
  return undefined
}

const findByKey = (obj, re, test = () => true) => {
  if (!obj || typeof obj !== 'object') return undefined
  const key = Object.keys(obj).find(k => re.test(k) && obj[k] !== null && obj[k] !== '' && test(obj[k]))
  return key !== undefined ? obj[key] : undefined
}

const isNumberLike = v => (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && !isNaN(Number(v)))) && typeof v !== 'boolean'
const isDateLike = v => typeof v === 'string' && /\d{4}-\d{2}-\d{2}/.test(v) && !isNaN(new Date(v).getTime())

const personOf = p => {
  const nested = ['student', 'user', 'studentUser', 'payer', 'customer'].map(k => pickCI(p, k)).find(x => x && typeof x === 'object')
  return nested
}

const nameOfPerson = o => {
  if (!o || typeof o !== 'object') return ''
  return (
    fullName({
      fullName: pickCI(o, 'fullName', 'studentName', 'userFullName', 'name'),
      fName: pickCI(o, 'fName', 'fname', 'firstName'),
      lName: pickCI(o, 'lName', 'lname', 'lastName'),
      userName: pickCI(o, 'userName', 'username'),
      gmail: pickCI(o, 'gmail', 'email'),
      phoneNumber: pickCI(o, 'phoneNumber', 'phone')
    }) || ''
  )
}

export const normalizePayment = p => {
  const person = personOf(p)
  const course = ['course', 'courseGroup', 'group'].map(k => pickCI(p, k)).find(x => x && typeof x === 'object')
  const studentName =
    pickCI(p, 'studentName', 'userFullName', 'studentFullName', 'fullName', 'userName', 'name') ||
    nameOfPerson(person) ||
    findByKey(p, /(student|user).*name|name.*(student|user)/i, v => typeof v === 'string')
  const paid =
    pickCI(p, 'paid', 'peyment', 'payment', 'amount', 'cost', 'price', 'paymentAmount', 'paidAmount', 'mablagh') ??
    findByKey(p, /paid|pay|amount|cost|price/i, isNumberLike)
  const date =
    pickCI(p, 'peymentDate', 'paymentDate', 'payDate', 'paidDate', 'insertDate', 'inserDate', 'createdAt', 'created_at', 'date') ??
    findByKey(p, /date|time|at$/i, isDateLike)
  return {
    ...p,
    _id: pickCI(p, 'id', 'paymentId', '_id'),
    _studentId: pickCI(p, 'studentId', 'userId') ?? pickCI(person, 'id', 'userId', 'studentId'),
    _studentName: studentName || '',
    _courseName: pickCI(p, 'courseName', 'courseTitle', 'title') || pickCI(course, 'title', 'courseName'),
    _groupName: pickCI(p, 'groupName', 'courseGroupName') || pickCI(course, 'groupName'),
    _paid: paid !== undefined && isNumberLike(paid) ? Number(paid) : undefined,
    _date: date,
    _invoice: pickCI(p, 'paymentInvoiceNumber', 'invoiceNumber', 'trackingCode', 'refId', 'authority') ?? findByKey(p, /invoice|tracking|refid|authority/i, v => typeof v !== 'object'),
    _accept: !!pickCI(p, 'accept', 'isAccept', 'accepted', 'isAccepted', 'verified'),
    _image: pickCI(p, 'paymentInvoiceImage', 'invoiceImage', 'receiptImage', 'imageAddress', 'image') ?? findByKey(p, /invoice.*image|receipt|image/i, v => typeof v === 'string')
  }
}

const userNameCache = new Map()

export const fetchUserName = async id => {
  if (id === undefined || id === null || id === '') return ''
  if (!userNameCache.has(id)) {
    userNameCache.set(
      id,
      api
        .get(`/User/UserDetails/${id}`)
        .then(res => {
          const d = res?.data
          const u = (d && (d.data || d.user)) || d
          return nameOfPerson(u)
        })
        .catch(() => '')
    )
  }
  return userNameCache.get(id)
}

export const useStudentNames = rows => {
  const [names, setNames] = useState({})
  const missing = Array.from(new Set((rows || []).filter(r => !r._studentName && r._studentId !== undefined).map(r => r._studentId)))
  const key = missing.join(',')
  useEffect(() => {
    let alive = true
    if (!missing.length) return undefined
    Promise.all(missing.map(id => fetchUserName(id).then(n => [id, n]))).then(pairs => {
      if (alive) setNames(prev => ({ ...prev, ...Object.fromEntries(pairs.filter(([, n]) => n)) }))
    })
    return () => {
      alive = false
    }
  }, [key])
  return (rows || []).map(r => (r._studentName ? r : { ...r, _studentName: names[r._studentId] || (r._studentId !== undefined ? `کاربر ${formatNumber(r._studentId)}` : '—') }))
}

export const useStatuses = () => {
  const { data, loading } = useApi(() => api.get('/Status'), [], { initialData: [], select: d => unwrapList(d) })
  const options = (data || []).map(s => ({ value: s.id, label: s.statusName || s.name || s.id }))
  const nameOf = id => options.find(o => String(o.value) === String(id))?.label
  return { statuses: data, options, nameOf, loading }
}

export const fetchCourseTeacherId = async courseId => {
  try {
    const res = await api.get('/Home/GetCourseDetails', { params: { CourseId: courseId } })
    return res?.data?.teacherId
  } catch (e) {
    return undefined
  }
}

export const fetchCourseGroups = async (courseId, teacherId) => {
  const tId = teacherId ?? (await fetchCourseTeacherId(courseId))
  const res = await api.get('/CourseGroup/GetCourseGroup', { params: { CourseId: courseId, TeacherId: tId } })
  return unwrapList(res.data).map(normalizeGroup)
}

export const loadCourse = async id => {
  const [admin, details] = await Promise.allSettled([api.get(`/Course/${id}`), api.get('/Home/GetCourseDetails', { params: { CourseId: id } })])
  const okObj = r => r.status === 'fulfilled' && r.value?.data && typeof r.value.data === 'object' && r.value.data.success !== false
  const a = okObj(admin) ? admin.value.data : {}
  const d = okObj(details) ? details.value.data : {}
  const wrapped = [a.courseDto, a.course, a.data].find(x => x && typeof x === 'object' && !Array.isArray(x))
  const adminCourse = wrapped ? { ...a, ...wrapped } : a
  if (!Object.keys(adminCourse).length && !Object.keys(d).length) {
    throw admin.status === 'rejected' ? admin.reason : new Error('not found')
  }
  return { ...d, ...adminCourse, _publicDetails: d }
}

