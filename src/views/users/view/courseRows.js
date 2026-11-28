import { useEffect, useMemo, useState } from 'react'

import api from '@src/services/api'

const keyMap = obj => (obj && typeof obj === 'object' ? Object.keys(obj).reduce((m, k) => ((m[k.toLowerCase()] = k), m), {}) : {})

export const pickCI = (obj, ...keys) => {
  if (!obj || typeof obj !== 'object') return undefined
  const map = keyMap(obj)
  for (const k of keys) {
    const real = map[k.toLowerCase()]
    const v = real !== undefined ? obj[real] : undefined
    if (v !== undefined && v !== null && v !== '') return v
  }
  return undefined
}

export const findArrayCI = (obj, keys) => {
  if (!obj || typeof obj !== 'object') return null
  const map = keyMap(obj)
  for (const k of keys) {
    const real = map[k.toLowerCase()]
    if (real !== undefined && Array.isArray(obj[real])) return obj[real]
  }
  return null
}

const nestedCourse = item => ['course', 'courses', 'courseDto', 'courseInfo'].map(k => pickCI(item, k)).find(x => x && typeof x === 'object' && !Array.isArray(x))

export const normalizeCourseRow = item => {
  if (item === null || item === undefined) return null
  if (typeof item !== 'object') return { _courseId: String(item) }
  const course = nestedCourse(item) || {}
  const both = (...keys) => pickCI(item, ...keys) ?? pickCI(course, ...keys)
  return {
    ...item,
    _courseId: both('courseId', 'coursesId', 'course_id') ?? pickCI(course, 'id') ?? (pickCI(item, 'title', 'courseName') ? pickCI(item, 'id') : undefined),
    _title: both('title', 'courseName', 'courseTitle', 'name'),
    _image: both('tumbImageAddress', 'imageAddress', 'image', 'currentImageAddressTumb'),
    _cost: both('cost', 'price', 'coursePrice'),
    _teacher: both('teacherName', 'teacherFullName', 'fullName') || pickCI(pickCI(course, 'teacher') || {}, 'fullName', 'name'),
    _term: both('termName'),
    _group: both('groupName', 'courseGroupName'),
    _date: both('lastUpdate', 'insertDate', 'inserDate', 'startTime', 'createdAt'),
    _reserveDate: both('reserverDate', 'reserveDate', 'insertDate', 'inserDate', 'createdAt'),
    _accept: !!both('accept', 'isAccept', 'accepted')
  }
}

const detailsCache = new Map()

const fetchCourseDetails = id => {
  if (!detailsCache.has(id)) {
    detailsCache.set(
      id,
      api
        .get('/Home/GetCourseDetails', { params: { CourseId: id } })
        .then(res => res?.data || null)
        .catch(() => null)
    )
  }
  return detailsCache.get(id)
}

export const useCourseRows = rawRows => {
  const rows = useMemo(() => (rawRows || []).map(normalizeCourseRow).filter(Boolean), [rawRows])
  const [details, setDetails] = useState({})
  const missing = Array.from(new Set(rows.filter(r => r._courseId && (!r._title || r._cost === undefined || !r._image)).map(r => r._courseId)))
  const key = missing.join(',')

  useEffect(() => {
    let alive = true
    if (!missing.length) return undefined
    Promise.all(missing.map(id => fetchCourseDetails(id).then(d => [id, d]))).then(pairs => {
      if (alive) setDetails(prev => ({ ...prev, ...Object.fromEntries(pairs.filter(([, d]) => d && d.title)) }))
    })
    return () => {
      alive = false
    }
  }, [key])

  return rows.map(r => {
    const d = details[r._courseId]
    if (!d) return r
    return {
      ...r,
      _title: r._title || d.title,
      _image: r._image || d.tumbImageAddress || d.imageAddress,
      _cost: r._cost ?? d.cost,
      _teacher: r._teacher || d.teacherName,
      _date: r._date || d.startTime,
      _status: d.statusName || d.courseStatusName
    }
  })
}
