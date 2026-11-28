import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Controller, useForm } from 'react-hook-form'
import { Alert, Badge, Button, Col, FormFeedback, Input, Label, Nav, NavItem, NavLink, Spinner } from 'reactstrap'
import { CheckCircle, Clock, Inbox, MessageSquare, Plus, Search, User } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import { AvatarCell, DataTableCard, EntityAvatar, FormModal, RowActions, confirmAction } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList, unwrapTotal } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { useDebounce } from '@hooks/useDebounce'
import { formatDateTime } from '@src/utility/format'

import {
  Clamp,
  LtrLine,
  RateStars,
  TicketStatusBadge,
  ticketDate,
  ticketDescribe,
  ticketId,
  ticketRate,
  ticketStatus,
  ticketTitle,
  ticketUser,
  ticketUserAvatar,
  ticketUserContact
} from '../shared'

const STATUS_COLOR = { open: 'light-warning', closed: 'light-secondary', solved: 'light-success' }

const TABS = [
  { key: 'all', label: 'همه تیکت‌ها', icon: Inbox, url: '/ticket/AllTickets' },
  { key: 'notAccepted', label: 'پذیرفته‌نشده', icon: Clock, url: '/ticket/AllTicketsNotAccepted' },
  { key: 'mine', label: 'تیکت‌های من', icon: User, url: '/ticket/AllTicketsMine' }
]

const CreateTicketModal = ({ open, toggle, onSaved }) => {
  const [saving, setSaving] = useState(false)
  const [checking, setChecking] = useState(false)
  const [checkResult, setCheckResult] = useState(null)
  const [suggestions, setSuggestions] = useState([])
  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors }
  } = useForm({ defaultValues: { problem: '', describe: '' } })

  const problem = watch('problem')
  const debouncedProblem = useDebounce(problem, 600)

  useEffect(() => {
    if (open) {
      reset({ problem: '', describe: '' })
      setCheckResult(null)
      setSuggestions([])
    }
  }, [open])

  useEffect(() => {
    const text = (debouncedProblem || '').trim()
    if (!open || text.length < 3) {
      setSuggestions([])
      return
    }
    let cancelled = false
    api
      .get(`/ticket/autoComplete/${encodeURIComponent(text)}`)
      .then(res => {
        if (cancelled) return
        const list = unwrapList(res.data)
          .map(i => (typeof i === 'string' ? i : ticketTitle(i)))
          .filter(Boolean)
        setSuggestions(Array.from(new Set(list)).slice(0, 6))
      })
      .catch(() => !cancelled && setSuggestions([]))
    return () => {
      cancelled = true
    }
  }, [debouncedProblem, open])

  const checkDuplicate = async () => {
    const title = (problem || '').trim()
    if (!title) return
    setChecking(true)
    setCheckResult(null)
    try {
      const res = await api.patch('/ticket/checkExistTicket', null, { params: { title } })
      const data = res.data
      const list = unwrapList(data)
      const exists =
        list.length > 0 || data?.exist === true || data?.exists === true || data?.isExist === true || data === true || (data?.success === false && !list.length)
      setCheckResult({ exists, list, message: typeof data?.message === 'string' ? data.message : null })
    } catch (e) {
      setCheckResult({ exists: false, error: true, message: null })
      notifyError(e)
    } finally {
      setChecking(false)
    }
  }

  const onSubmit = async values => {
    setSaving(true)
    try {
      const res = ensureSuccess(
        await api.post('/ticket/createTicket', { describe: values.describe, problem: values.problem, errorId: null, ticketTypeId: null })
      )
      notifySuccess(res, 'تیکت ثبت شد')
      toggle()
      onSaved()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormModal isOpen={open} toggle={toggle} title='تیکت جدید' subtitle='موضوع و شرح مشکل را وارد کنید' onSubmit={handleSubmit(onSubmit)} loading={saving} submitText='ثبت تیکت'>
      <Col xs={12}>
        <Label className='form-label' for='problem'>
          موضوع تیکت
        </Label>
        <div className='d-flex gap-1'>
          <div className='flex-grow-1'>
            <Controller
              name='problem'
              control={control}
              rules={{ required: 'موضوع تیکت الزامی است' }}
              render={({ field }) => <Input id='problem' placeholder='مثلاً عدم دسترسی به ویدیوهای دوره' invalid={!!errors.problem} {...field} />}
            />
            {errors.problem && <FormFeedback className='d-block'>{errors.problem.message}</FormFeedback>}
          </div>
          <div>
            <Button type='button' color='secondary' outline onClick={checkDuplicate} disabled={checking || !(problem || '').trim()}>
              {checking ? <Spinner size='sm' /> : <Search size={14} />}
              <span className='ms-50 d-none d-sm-inline text-nowrap'>بررسی تکراری</span>
            </Button>
          </div>
        </div>
        {suggestions.length ? (
          <div className='mt-75'>
            <small className='text-muted d-block mb-50'>موضوعات مشابه ثبت‌شده:</small>
            <div className='d-flex flex-wrap gap-50'>
              {suggestions.map(s => (
                <Badge key={s} color='light-secondary' pill className='text-wrap text-start'>
                  {s}
                </Badge>
              ))}
            </div>
          </div>
        ) : null}
        {checkResult && !checkResult.error ? (
          <Alert color={checkResult.exists ? 'warning' : 'success'} className='mt-1 mb-0'>
            <div className='alert-body'>
              {checkResult.exists ? 'تیکت مشابهی قبلاً ثبت شده است.' : 'تیکت مشابهی یافت نشد.'}
              {checkResult.message ? <div className='mt-25'>{checkResult.message}</div> : null}
              {checkResult.list?.length ? (
                <ul className='mb-0 mt-50 ps-1'>
                  {checkResult.list.slice(0, 5).map((t, i) => (
                    <li key={ticketId(t) ?? i}>{typeof t === 'string' ? t : ticketTitle(t)}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          </Alert>
        ) : null}
      </Col>
      <Col xs={12}>
        <Label className='form-label' for='describe'>
          شرح مشکل
        </Label>
        <Controller
          name='describe'
          control={control}
          rules={{ required: 'شرح تیکت الزامی است' }}
          render={({ field }) => <Input id='describe' type='textarea' rows={5} placeholder='مشکل را با جزئیات توضیح دهید...' invalid={!!errors.describe} {...field} />}
        />
        {errors.describe && <FormFeedback>{errors.describe.message}</FormFeedback>}
      </Col>
    </FormModal>
  )
}

const Tickets = () => {
  const [tab, setTab] = useState('all')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [search, setSearch] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const query = useDebounce(search)

  const current = TABS.find(t => t.key === tab)

  const { data, loading, reload } = useApi(
    () => api.get(current.url, { params: { pageNumber: page, perPage, query: query || undefined } }),
    [tab, page, perPage, query],
    {
      initialData: { list: [], total: 0 },
      select: d => {
        const list = unwrapList(d, 'tickets')
        return { list, total: unwrapTotal(d, list) }
      }
    }
  )

  useEffect(() => setPage(1), [query])

  const closeTicket = async row => {
    const ok = await confirmAction({ title: 'بستن تیکت', text: `تیکت «${ticketTitle(row)}» به عنوان حل‌شده بسته شود؟`, confirmText: 'بله، بسته شود' })
    if (!ok) return
    try {
      const res = ensureSuccess(await api.patch(`/ticket/acceptTicket/${ticketId(row)}`))
      notifySuccess(res, 'تیکت بسته شد')
      reload()
    } catch (e) {
      notifyError(e)
    }
  }

  const columns = [
    {
      name: 'موضوع',
      minWidth: '260px',
      selector: r => ticketTitle(r),
      cell: r => (
        <div className='d-flex align-items-center py-50' style={{ minWidth: 0 }}>
          <EntityAvatar icon={MessageSquare} color={STATUS_COLOR[ticketStatus(r)]} className='me-1 flex-shrink-0' />
          <div className='d-flex flex-column' style={{ minWidth: 0 }}>
            <Clamp tag={Link} to={`/tickets/${ticketId(r)}`} className='fw-bolder text-body' title={ticketTitle(r)}>
              {ticketTitle(r)}
            </Clamp>
            {ticketDescribe(r) ? (
              <Clamp tag='small' className='text-muted' title={ticketDescribe(r)}>
                {ticketDescribe(r)}
              </Clamp>
            ) : null}
          </div>
        </div>
      )
    },
    {
      name: 'کاربر',
      minWidth: '200px',
      maxWidth: '240px',
      selector: r => ticketUser(r),
      cell: r => <AvatarCell src={ticketUserAvatar(r)} title={ticketUser(r) || '—'} subtitle={<LtrLine text={ticketUserContact(r)} />} />
    },
    { name: 'تاریخ ثبت', width: '150px', selector: r => formatDateTime(ticketDate(r)), cell: r => <span className='text-nowrap'>{formatDateTime(ticketDate(r))}</span> },
    { name: 'امتیاز', width: '120px', selector: r => ticketRate(r) ?? '', cell: r => <RateStars value={ticketRate(r)} size={13} /> },
    { name: 'وضعیت', width: '100px', selector: r => ticketStatus(r), cell: r => <TicketStatusBadge ticket={r} /> },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: r => (
        <RowActions
          items={[
            { label: 'مشاهده گفتگو', icon: MessageSquare, to: `/tickets/${ticketId(r)}` },
            { label: 'بستن تیکت', icon: CheckCircle, color: 'success', onClick: () => closeTicket(r), hidden: ticketStatus(r) !== 'open' }
          ]}
        />
      )
    }
  ]

  return (
    <Fragment>
      <Breadcrumbs
        title='تیکت‌ها'
        data={[{ title: 'پشتیبانی' }, { title: 'تیکت‌ها' }]}
        actions={
          <Button color='primary' onClick={() => setCreateOpen(true)}>
            <Plus size={14} className='me-50' />
            تیکت جدید
          </Button>
        }
      />
      <Nav pills className='mb-2 flex-nowrap overflow-auto'>
        {TABS.map(t => {
          const Icon = t.icon
          return (
            <NavItem key={t.key}>
              <NavLink
                active={tab === t.key}
                className='text-nowrap'
                onClick={() => {
                  setTab(t.key)
                  setPage(1)
                }}
              >
                <Icon size={16} className='me-50' />
                <span className='fw-bold'>{t.label}</span>
              </NavLink>
            </NavItem>
          )
        })}
      </Nav>
      <DataTableCard
        columns={columns}
        data={data.list}
        loading={loading}
        serverSide
        total={data.total}
        page={page}
        perPage={perPage}
        onPageChange={setPage}
        onPerPageChange={setPerPage}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder='جستجوی تیکت...'
        exportName='tickets'
        noDataText={query ? 'تیکتی با این عبارت یافت نشد' : 'در این بخش تیکتی وجود ندارد'}
      />
      <CreateTicketModal open={createOpen} toggle={() => setCreateOpen(o => !o)} onSaved={reload} />
    </Fragment>
  )
}

export default Tickets
