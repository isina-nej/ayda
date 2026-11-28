import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import classnames from 'classnames'
import PerfectScrollbar from 'react-perfect-scrollbar'
import Rating from 'react-rating'
import { ArrowRight, CheckCircle, Headphones, MessageSquare, RefreshCw, Send, Star } from 'react-feather'
import { Button, Card, CardBody, CardHeader, CardTitle, Col, Form, FormFeedback, Input, InputGroup, Label, Row, Spinner } from 'reactstrap'

import Breadcrumbs from '@components/breadcrumbs'
import { EmptyState, EntityAvatar, ErrorState, Loader, UserAvatar, confirmAction } from '@src/components'
import api, { ensureSuccess, getErrorMessage, notifyError, notifySuccess } from '@src/services/api'
import { formatDate, formatDateTime, formatNumber, formatTime, fullName } from '@src/utility/format'

import {
  LtrLine,
  RateStars,
  TicketStatusBadge,
  ticketDate,
  ticketDescribe,
  ticketRate,
  ticketStatus,
  ticketSupporter,
  ticketTitle,
  ticketUser,
  ticketUserAvatar,
  ticketUserContact,
  ticketId
} from '../shared'

import '@styles/base/pages/app-chat-list.scss'

const POLL_MS = 10000

const MSG_KEYS = ['messages', 'message', 'chats', 'chat', 'messageList', 'listMessage', 'ticketMessages', 'items', 'data']

const findMessages = obj => {
  if (!obj || typeof obj !== 'object') return null
  for (const k of MSG_KEYS) if (Array.isArray(obj[k])) return obj[k]
  return null
}

const normalizeChat = payload => {
  if (Array.isArray(payload)) return { ticket: null, messages: payload }
  const root = payload?.data && typeof payload.data === 'object' && !Array.isArray(payload.data) ? payload.data : payload || {}
  const ticketObj = root.ticket || root.ticketInfo || root.ticketDetail || root.detail || null
  const messages = findMessages(root) || findMessages(ticketObj) || findMessages(payload) || []
  const ticket = ticketObj || (Object.keys(root).some(k => ['problem', 'title', 'describe', 'status'].includes(k)) ? root : null)
  return { ticket, messages }
}

const msgId = m => m?.id ?? m?._id ?? m?.messageId
const msgText = m => m?.text ?? m?.message ?? m?.content ?? m?.body ?? m?.describe ?? ''
const msgDate = m => m?.createdAt ?? m?.insertDate ?? m?.date ?? m?.sendDate ?? m?.created_at
const msgSenderId = m => m?.senderId ?? m?.userId ?? m?.sender?.id ?? m?.user?.id ?? m?.from
const msgSeen = m => m?.seen ?? m?.isSeen ?? m?.read ?? m?.isRead

const isSupportMessage = (m, myId) => {
  const role = String(m?.senderType ?? m?.sender ?? m?.type ?? m?.role ?? m?.from ?? '').toLowerCase()
  if (m?.isSupport === true || m?.isSupporter === true || m?.fromSupport === true || m?.isAdmin === true) return true
  if (m?.isSupport === false || m?.isSupporter === false || m?.fromSupport === false) return false
  if (['support', 'supporter', 'admin', 'superadmin'].includes(role)) return true
  if (['user', 'student', 'client'].includes(role)) return false
  const sender = msgSenderId(m)
  return myId !== undefined && myId !== null && sender !== undefined && String(sender) === String(myId)
}

const senderName = m => {
  const s = m?.sender && typeof m.sender === 'object' ? m.sender : m?.user
  return m?.senderName || m?.fullName || (s ? fullName(s) : '') || ''
}

const OverviewForm = ({ ticketIdValue, initialRate, onSaved }) => {
  const [overview, setOverview] = useState('')
  const [rate, setRate] = useState(initialRate ?? 0)
  const [solved, setSolved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (initialRate !== null && initialRate !== undefined) setRate(initialRate)
  }, [initialRate])

  const submit = async e => {
    e.preventDefault()
    setTouched(true)
    if (!overview.trim()) return
    setSaving(true)
    try {
      const res = ensureSuccess(await api.post('/ticket/ExistTicket/addOverview', { overview: overview.trim(), rate: Number(rate) || 0, solved, ticketId: ticketIdValue }))
      notifySuccess(res, 'جمع‌بندی تیکت ثبت شد')
      setOverview('')
      setTouched(false)
      onSaved()
    } catch (err) {
      notifyError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Form onSubmit={submit}>
      <div className='mb-1'>
        <Label className='form-label' for='overview'>
          جمع‌بندی
        </Label>
        <Input
          id='overview'
          type='textarea'
          rows={4}
          value={overview}
          invalid={touched && !overview.trim()}
          onChange={e => setOverview(e.target.value)}
          placeholder='خلاصه‌ای از مشکل و راه‌حل ارائه‌شده...'
        />
        <FormFeedback>متن جمع‌بندی الزامی است</FormFeedback>
      </div>
      <div className='mb-1'>
        <Label className='form-label d-block'>امتیاز پشتیبانی</Label>
        <div className='d-flex align-items-center gap-1'>
          <Rating
            fractions={2}
            initialRating={Number(rate) || 0}
            onChange={v => setRate(v)}
            emptySymbol={<Star size={22} className='text-secondary' />}
            fullSymbol={<Star size={22} className='text-warning' fill='currentColor' />}
          />
          <span className='text-muted text-nowrap'>
            {formatNumber(Number(rate) || 0)} از {formatNumber(5)}
          </span>
        </div>
      </div>
      <div className='form-switch form-check form-check-success mb-2'>
        <Input type='switch' id='solved' checked={solved} onChange={e => setSolved(e.target.checked)} />
        <Label className='form-check-label' for='solved'>
          مشکل حل شده است
        </Label>
      </div>
      <Button type='submit' color='primary' block disabled={saving}>
        {saving ? <Spinner size='sm' className='me-50' /> : <CheckCircle size={14} className='me-50' />}
        ثبت جمع‌بندی
      </Button>
    </Form>
  )
}

const TicketChat = () => {
  const { id } = useParams()
  const me = useSelector(s => s.authentication?.userData) || {}

  const [chat, setChat] = useState({ ticket: null, messages: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [msg, setMsg] = useState('')
  const [sending, setSending] = useState(false)
  const [closing, setClosing] = useState(false)
  const [chatRef, setChatRef] = useState(null)

  const seenRef = useRef(new Set())
  const mounted = useRef(true)
  const lastCount = useRef(0)

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true)
      else setRefreshing(true)
      try {
        const res = await api.get(`/ticket/message/chatDetailUser/${id}`)
        if (!mounted.current) return
        setChat(normalizeChat(res.data))
        setError(null)
      } catch (e) {
        if (!mounted.current) return
        if (!silent) setError(getErrorMessage(e))
      } finally {
        if (mounted.current) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [id]
  )

  useEffect(() => {
    mounted.current = true
    seenRef.current = new Set()
    load()
    const timer = setInterval(() => {
      if (document.visibilityState !== 'hidden') load(true)
    }, POLL_MS)
    return () => {
      mounted.current = false
      clearInterval(timer)
    }
  }, [load])

  const messages = useMemo(() => {
    const list = [...(chat.messages || [])]
    list.sort((a, b) => new Date(msgDate(a) || 0) - new Date(msgDate(b) || 0))
    return list
  }, [chat.messages])

  const ticket = chat.ticket || {}
  const status = ticketStatus(ticket)
  const customerName = ticketUser(ticket) || senderName(messages.find(m => !isSupportMessage(m, me.id))) || 'کاربر'
  const customerAvatar = ticketUserAvatar(ticket)

  useEffect(() => {
    messages.forEach(m => {
      const mid = msgId(m)
      if (mid === undefined || mid === null) return
      if (isSupportMessage(m, me.id)) return
      if (msgSeen(m) !== false) return
      if (seenRef.current.has(mid)) return
      seenRef.current.add(mid)
      api.patch(`/message/seen/${mid}`).catch(() => seenRef.current.delete(mid))
    })
  }, [messages, me.id])

  useEffect(() => {
    if (chatRef && messages.length !== lastCount.current) {
      chatRef.scrollTop = Number.MAX_SAFE_INTEGER
      lastCount.current = messages.length
    }
  }, [chatRef, messages.length])

  const groups = useMemo(() => {
    const out = []
    messages.forEach(m => {
      const support = isSupportMessage(m, me.id)
      const day = formatDate(msgDate(m), '')
      const last = out[out.length - 1]
      if (last && last.support === support && last.day === day) last.messages.push(m)
      else out.push({ support, day, newDay: !last || last.day !== day, messages: [m] })
    })
    return out
  }, [messages, me.id])

  const handleSend = async e => {
    e.preventDefault()
    const text = msg.trim()
    if (!text || sending) return
    setSending(true)
    try {
      ensureSuccess(await api.post('/ticket/message/sendSupport', { text, ticketId: id }))
      setMsg('')
      await load(true)
    } catch (err) {
      notifyError(err, 'ارسال پیام ناموفق بود')
    } finally {
      setSending(false)
    }
  }

  const closeTicket = async () => {
    const ok = await confirmAction({ title: 'بستن تیکت', text: 'این تیکت به عنوان حل‌شده بسته شود؟', confirmText: 'بله، بسته شود' })
    if (!ok) return
    setClosing(true)
    try {
      const res = ensureSuccess(await api.patch(`/ticket/acceptTicket/${id}`))
      notifySuccess(res, 'تیکت بسته شد')
      load(true)
    } catch (e) {
      notifyError(e)
    } finally {
      setClosing(false)
    }
  }

  const title = ticketTitle(ticket)
  const describe = ticketDescribe(ticket)
  const overviewText = typeof ticket.overview === 'string' ? ticket.overview : ticket.overview?.overview
  const contact = ticketUserContact(ticket)

  const header = (
    <Breadcrumbs
      title='گفتگوی تیکت'
      data={[{ title: 'پشتیبانی' }, { title: 'تیکت‌ها', link: '/tickets' }, { title: 'گفتگو' }]}
      actions={
        <Button tag={Link} to='/tickets' color='secondary' outline>
          <ArrowRight size={14} className='me-50' />
          بازگشت به تیکت‌ها
        </Button>
      }
    />
  )

  if (loading) {
    return (
      <Fragment>
        {header}
        <Card>
          <Loader />
        </Card>
      </Fragment>
    )
  }

  if (error) {
    return (
      <Fragment>
        {header}
        <Card>
          <ErrorState text={error} onRetry={() => load()} />
        </Card>
      </Fragment>
    )
  }

  const infoRows = [
    { label: 'شناسه', value: <span className='ltr-text'>{ticketId(ticket) ?? id}</span> },
    { label: 'وضعیت', value: <TicketStatusBadge ticket={ticket} /> },
    { label: 'پشتیبان', value: ticketSupporter(ticket) || '—' },
    { label: 'تاریخ ثبت', value: <span className='text-nowrap'>{formatDateTime(ticketDate(ticket))}</span> },
    { label: 'تعداد پیام‌ها', value: formatNumber(messages.length) },
    { label: 'امتیاز', value: <RateStars value={ticketRate(ticket)} size={13} /> }
  ]

  return (
    <Fragment>
      {header}
      <Row>
        <Col xl={8} lg={7} xs={12}>
          <Card className='chat-widget'>
            <CardHeader className='border-bottom flex-nowrap gap-1'>
              <div className='d-flex align-items-center' style={{ minWidth: 0 }}>
                <UserAvatar src={customerAvatar} name={customerName} className='me-1 flex-shrink-0' />
                <div style={{ minWidth: 0 }}>
                  <h5 className='mb-0 text-truncate'>{customerName}</h5>
                  <small className='text-muted text-truncate d-block' title={title}>
                    {title}
                  </small>
                </div>
              </div>
              <div className='d-flex align-items-center gap-50 flex-shrink-0'>
                <TicketStatusBadge ticket={ticket} />
                <Button color='flat-secondary' size='sm' className='btn-icon' onClick={() => load(true)} title='به‌روزرسانی' aria-label='به‌روزرسانی'>
                  {refreshing ? <Spinner size='sm' /> : <RefreshCw size={16} />}
                </Button>
              </div>
            </CardHeader>
            <div className='chat-app-window'>
              <PerfectScrollbar
                containerRef={el => setChatRef(el)}
                className='user-chats scroll-area'
                style={{ height: '55vh', minHeight: 320 }}
                options={{ wheelPropagation: false }}
              >
                {groups.length ? (
                  <div className='chats'>
                    {groups.map((g, gi) => (
                      <Fragment key={gi}>
                        {g.newDay && g.day ? (
                          <div className='divider my-1'>
                            <div className='divider-text font-small-2 text-muted'>{g.day}</div>
                          </div>
                        ) : null}
                        <div className={classnames('chat', { 'chat-left': !g.support })}>
                          <div className='chat-avatar'>
                            {g.support ? (
                              <EntityAvatar icon={Headphones} color='light-success' className='box-shadow-1' />
                            ) : (
                              <UserAvatar src={customerAvatar} name={customerName} className='box-shadow-1' />
                            )}
                          </div>
                          <div className='chat-body'>
                            {g.messages.map((m, mi) => (
                              <div key={msgId(m) ?? `${gi}-${mi}`} className='chat-content'>
                                <p className='text-break' style={{ whiteSpace: 'pre-wrap' }}>
                                  {msgText(m)}
                                </p>
                                <small className='d-block mt-25 opacity-75 text-nowrap' title={formatDateTime(msgDate(m))}>
                                  {formatTime(msgDate(m), '')}
                                </small>
                              </div>
                            ))}
                          </div>
                        </div>
                      </Fragment>
                    ))}
                  </div>
                ) : (
                  <EmptyState icon={MessageSquare} text='هنوز پیامی در این گفتگو ثبت نشده است؛ اولین پاسخ را از کادر پایین بفرستید.' />
                )}
              </PerfectScrollbar>
              <Form className='chat-app-form' onSubmit={handleSend}>
                <InputGroup className='input-group-merge me-1 form-send-message'>
                  <Input value={msg} onChange={e => setMsg(e.target.value)} placeholder='پاسخ خود را بنویسید...' disabled={sending} />
                </InputGroup>
                <Button className='send text-nowrap' color='primary' type='submit' disabled={sending || !msg.trim()}>
                  {sending ? <Spinner size='sm' /> : <Send size={14} />}
                  <span className='d-none d-lg-inline ms-50'>ارسال</span>
                </Button>
              </Form>
            </div>
          </Card>
        </Col>
        <Col xl={4} lg={5} xs={12}>
          <Card>
            <CardBody>
              <div className='d-flex align-items-center pb-1 mb-1 border-bottom'>
                <UserAvatar src={customerAvatar} name={customerName} size='lg' className='me-1 flex-shrink-0' />
                <div style={{ minWidth: 0 }}>
                  <h5 className='mb-0 text-truncate'>{customerName}</h5>
                  {contact ? <LtrLine text={contact} className='text-muted font-small-3' /> : <small className='text-muted'>اطلاعات تماس ثبت نشده</small>}
                </div>
              </div>
              <h6 className='fw-bolder mb-50'>{title}</h6>
              <p className='text-muted mb-0 text-break' style={{ whiteSpace: 'pre-wrap' }}>
                {describe || 'شرحی برای این تیکت ثبت نشده است.'}
              </p>
              <ul className='list-unstyled mt-1 pt-1 border-top mb-0'>
                {infoRows.map(r => (
                  <li key={r.label} className='d-flex justify-content-between align-items-center gap-1 mb-75'>
                    <span className='text-muted text-nowrap'>{r.label}</span>
                    <span className='fw-bolder text-end'>{r.value}</span>
                  </li>
                ))}
              </ul>
              {overviewText ? (
                <div className='mt-1 p-1 rounded bg-light-success'>
                  <h6 className='fw-bolder mb-25'>جمع‌بندی ثبت‌شده</h6>
                  <p className='mb-0'>{overviewText}</p>
                </div>
              ) : null}
              <Button color='success' outline block className='mt-1' onClick={closeTicket} disabled={closing || status !== 'open'}>
                {closing ? <Spinner size='sm' className='me-50' /> : <CheckCircle size={14} className='me-50' />}
                {status === 'open' ? 'بستن تیکت' : 'این تیکت بسته شده است'}
              </Button>
            </CardBody>
          </Card>
          <Card>
            <CardHeader className='border-bottom'>
              <div>
                <CardTitle tag='h4'>جمع‌بندی پشتیبان</CardTitle>
                <p className='font-small-3 text-muted mb-0 mt-25'>خلاصه مشکل، راه‌حل و امتیاز را ثبت کنید</p>
              </div>
            </CardHeader>
            <CardBody className='pt-1'>
              <OverviewForm ticketIdValue={id} initialRate={ticketRate(ticket)} onSaved={() => load(true)} />
            </CardBody>
          </Card>
        </Col>
      </Row>
    </Fragment>
  )
}

export default TicketChat
