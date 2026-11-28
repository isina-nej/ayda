import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import classnames from 'classnames'
import { Card, CardBody, Col, Row, Spinner } from 'reactstrap'
import { Lock, Menu } from 'react-feather'

import '@fullcalendar/react/dist/vdom'
import FullCalendar from '@fullcalendar/react'
import listPlugin from '@fullcalendar/list'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import faLocale from '@fullcalendar/core/locales/fa'

import api, { notifyError, unwrapList } from '@src/services/api'

import SidebarLeft from './SidebarLeft'
import AddSessionModal from './AddSessionModal'
import SessionDetailModal from './SessionDetailModal'
import { availableSources, lockValue, sessionId, statusColor, statusFilters, toEvent } from './utils'
import { formatNumber } from '@src/utility/format'

import '@styles/react/apps/app-calendar.scss'
import './schedules.scss'

const isSmallScreen = typeof window !== 'undefined' && window.innerWidth < 768

const Schedules = () => {
  const calendarRef = useRef(null)
  const [range, setRange] = useState(null)
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(statusFilters.map(f => f.key))
  const [onlyLocked, setOnlyLocked] = useState(false)
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(false)
  const [addModal, setAddModal] = useState({ open: false, date: null })
  const [detail, setDetail] = useState({ open: false, session: null })
  const sources = useMemo(availableSources, [])
  const [source, setSource] = useState(() => sources[0]?.key || 'admin')

  const load = useCallback(async () => {
    if (!range) return
    setLoading(true)
    try {
      const endpoint = sources.find(s => s.key === source)?.endpoint || '/Schedual/GetAdminScheduals'
      const res = await api.get(endpoint, { params: { startDate: range.start.toISOString(), endDate: range.end.toISOString() } })
      setSessions(unwrapList(res.data))
    } catch (e) {
      setSessions([])
      notifyError(e, 'دریافت برنامه جلسات ناموفق بود')
    } finally {
      setLoading(false)
    }
  }, [range?.start?.getTime(), range?.end?.getTime(), source])

  useEffect(() => {
    load()
  }, [load])

  const allEvents = useMemo(() => sessions.map(toEvent).filter(Boolean), [sessions])
  const counts = useMemo(
    () => allEvents.reduce((acc, e) => ({ ...acc, [e.extendedProps.status]: (acc[e.extendedProps.status] || 0) + 1 }), {}),
    [allEvents]
  )
  const events = useMemo(
    () => allEvents.filter(e => selected.includes(e.extendedProps.status) && (!onlyLocked || lockValue(e.extendedProps.raw))),
    [allEvents, selected, onlyLocked]
  )

  const updateSession = updated => {
    setSessions(list => list.map(s => (sessionId(s) === sessionId(updated) ? { ...s, ...updated } : s)))
    setDetail(d => ({ ...d, session: updated }))
  }

  const calendarOptions = {
    ref: calendarRef,
    events,
    plugins: [interactionPlugin, dayGridPlugin, timeGridPlugin, listPlugin],
    initialView: isSmallScreen ? 'listMonth' : 'dayGridMonth',
    views: { dayGridMonth: { dayHeaderFormat: { weekday: isSmallScreen ? 'narrow' : 'long' } } },
    locale: faLocale,
    direction: 'rtl',
    headerToolbar: {
      start: 'sidebarToggle, prev,next, title',
      end: 'dayGridMonth,timeGridWeek,timeGridDay,listMonth'
    },
    buttonText: { today: 'امروز', month: 'ماه', week: 'هفته', day: 'روز', list: 'فهرست' },
    noEventsText: 'جلسه‌ای در این بازه وجود ندارد',
    dayMaxEvents: 3,
    moreLinkContent: arg => (isSmallScreen ? `+${formatNumber(arg.num)}` : `${formatNumber(arg.num)} جلسه دیگر`),
    allDayText: 'تمام روز',
    navLinks: true,
    editable: false,
    eventTimeFormat: { hour: '2-digit', minute: '2-digit', hour12: false },
    slotLabelFormat: { hour: '2-digit', minute: '2-digit', hour12: false },
    eventClassNames({ event }) {
      const color = statusColor[event.extendedProps.status] || 'primary'
      return [`bg-light-${color}`, 'session-event']
    },
    eventContent(arg) {
      const locked = lockValue(arg.event.extendedProps.raw)
      const isList = arg.view.type.startsWith('list')
      return (
        <div className='session-event-content' title={`${arg.event.title}${locked ? ' (حضور و غیاب قفل)' : ''}`}>
          {locked ? <Lock size={11} className='flex-shrink-0' /> : null}
          {!isList && arg.timeText ? <span className='session-event-time'>{arg.timeText}</span> : null}
          <span className='session-event-title'>{arg.event.title}</span>
        </div>
      )
    },
    eventClick({ event, jsEvent }) {
      jsEvent?.preventDefault?.()
      setDetail({ open: true, session: event.extendedProps.raw })
    },
    dateClick(info) {
      setAddModal({ open: true, date: info.date })
    },
    datesSet(info) {
      setRange(r => (r && r.start.getTime() === info.start.getTime() && r.end.getTime() === info.end.getTime() ? r : { start: info.start, end: info.end }))
    },
    customButtons: {
      sidebarToggle: {
        text: <Menu className='d-xl-none d-block' />,
        click() {
          setLeftSidebarOpen(true)
        }
      }
    }
  }

  return (
    <Fragment>
      <div className='app-calendar overflow-hidden border w-100'>
        <Row className='g-0'>
          <Col
            id='app-calendar-sidebar'
            className={classnames('col app-calendar-sidebar flex-grow-0 overflow-hidden d-flex flex-column', { show: leftSidebarOpen })}
          >
            <SidebarLeft
              selected={selected}
              setSelected={setSelected}
              onlyLocked={onlyLocked}
              setOnlyLocked={setOnlyLocked}
              onAdd={() => setAddModal({ open: true, date: null })}
              toggleSidebar={setLeftSidebarOpen}
              counts={counts}
              sources={sources}
              source={source}
              setSource={setSource}
              loading={loading}
            />
          </Col>
          <Col className='position-relative'>
            <Card className='shadow-none border-0 mb-0 rounded-0'>
              <CardBody className='pb-0 position-relative'>
                {loading ? (
                  <div className='position-absolute top-0 end-0 m-1' style={{ zIndex: 5 }}>
                    <Spinner size='sm' color='primary' />
                  </div>
                ) : null}
                <FullCalendar {...calendarOptions} />
              </CardBody>
            </Card>
          </Col>
          <div className={classnames('body-content-overlay', { show: leftSidebarOpen })} onClick={() => setLeftSidebarOpen(false)}></div>
        </Row>
      </div>
      <AddSessionModal open={addModal.open} initialDate={addModal.date} toggle={() => setAddModal(m => ({ ...m, open: false }))} onSaved={load} />
      <SessionDetailModal open={detail.open} session={detail.session} toggle={() => setDetail(d => ({ ...d, open: false }))} onChanged={updateSession} />
    </Fragment>
  )
}

export default Schedules
