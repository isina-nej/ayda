import { Fragment, useState } from 'react'
import toast from 'react-hot-toast'
import { Controller, useForm } from 'react-hook-form'
import { Badge, Button, Card, CardBody, CardHeader, CardText, CardTitle, Col, Form, FormFeedback, Input, Label, Row, Spinner } from 'reactstrap'
import { Bell, Check, CheckCircle, RefreshCw, Send } from 'react-feather'

import Avatar from '@components/avatar'
import Breadcrumbs from '@components/breadcrumbs'
import { EmptyState, ErrorState, Loader, UserSelect } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDateTime, formatNumber } from '@src/utility/format'

const notifId = n => n?.id ?? n?._id ?? n?.notificationId ?? n?.alertId
const notifText = n => (typeof n === 'string' ? n : n?.message || n?.text || n?.title || n?.body || '—')
const notifDate = n => n?.createdAt || n?.insertDate || n?.date || n?.created_at || n?.createDate

const SendCard = () => {
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: { user: null, message: '' } })

  const onSubmit = async values => {
    setSaving(true)
    try {
      const res = ensureSuccess(await api.post('/v2/notification/alert/add', { message: values.message.trim(), userId: Number(values.user.value) }))
      notifySuccess(res, `اعلان برای «${values.user.label}» ارسال شد`)
      reset({ user: null, message: '' })
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader className='border-bottom'>
        <div>
          <CardTitle tag='h4'>ارسال اعلان</CardTitle>
          <CardText className='font-small-3 text-muted mb-0 mt-25'>پیام در بخش اعلان‌های پنل کاربر نمایش داده می‌شود</CardText>
        </div>
      </CardHeader>
      <CardBody className='pt-2'>
        <Form onSubmit={handleSubmit(onSubmit)}>
          <div className='mb-1'>
            <Label className='form-label'>
              گیرنده <span className='text-danger'>*</span>
            </Label>
            <Controller
              name='user'
              control={control}
              rules={{ required: 'انتخاب کاربر الزامی است' }}
              render={({ field }) => <UserSelect value={field.value} onChange={field.onChange} invalid={!!errors.user} />}
            />
            {errors.user && <div className='invalid-feedback d-block'>{errors.user.message}</div>}
          </div>
          <div className='mb-1'>
            <Label className='form-label' for='notification-message'>
              متن اعلان <span className='text-danger'>*</span>
            </Label>
            <Controller
              name='message'
              control={control}
              rules={{ required: 'متن اعلان الزامی است', validate: v => !!v.trim() || 'متن اعلان الزامی است' }}
              render={({ field }) => (
                <Input id='notification-message' type='textarea' rows={5} placeholder='متن پیام برای کاربر...' invalid={!!errors.message} {...field} />
              )}
            />
            {errors.message && <FormFeedback>{errors.message.message}</FormFeedback>}
          </div>
          <div className='d-flex flex-wrap gap-1 mt-2'>
            <Button type='submit' color='primary' disabled={saving}>
              {saving ? <Spinner size='sm' className='me-50' /> : <Send size={14} className='me-50' />}
              ارسال اعلان
            </Button>
            <Button type='button' color='secondary' outline disabled={saving} onClick={() => reset({ user: null, message: '' })}>
              پاک کردن فرم
            </Button>
          </div>
        </Form>
      </CardBody>
    </Card>
  )
}

const MyNotificationsCard = () => {
  const { data, setData, loading, error, reload } = useApi(() => api.get('/v2/notification/alert/mineNoSeen'), [], {
    initialData: [],
    select: d => unwrapList(d)
  })
  const [busy, setBusy] = useState(null)

  const markSeen = async n => {
    const id = notifId(n)
    setBusy(id)
    try {
      const res = ensureSuccess(await api.patch(`/v2/notification/alert/see/${id}`))
      notifySuccess(res, 'اعلان خوانده شد')
      setData(list => list.filter(x => notifId(x) !== id))
    } catch (e) {
      notifyError(e)
    } finally {
      setBusy(null)
    }
  }

  const markAll = async () => {
    setBusy('all')
    let failed = 0
    for (const n of data) {
      try {
        ensureSuccess(await api.patch(`/v2/notification/alert/see/${notifId(n)}`))
      } catch (e) {
        failed++
      }
    }
    setBusy(null)
    if (failed) toast.error(`${formatNumber(failed)} اعلان علامت‌گذاری نشد`)
    else toast.success('همه اعلان‌ها خوانده شدند')
    reload()
  }

  return (
    <Card>
      <CardHeader className='border-bottom gap-1'>
        <div>
          <div className='d-flex align-items-center'>
            <CardTitle tag='h4' className='me-50 text-nowrap'>
              اعلان‌های خوانده‌نشده من
            </CardTitle>
            {data.length ? (
              <Badge pill color='light-primary'>
                {`${formatNumber(data.length)} جدید`}
              </Badge>
            ) : null}
          </div>
          <CardText className='font-small-3 text-muted mb-0 mt-25'>اعلان‌هایی که برای حساب شما ارسال شده است</CardText>
        </div>
        <div className='d-flex gap-50'>
          {data.length > 1 ? (
            <Button size='sm' color='primary' outline className='text-nowrap' onClick={markAll} disabled={busy !== null}>
              {busy === 'all' ? <Spinner size='sm' className='me-50' /> : <CheckCircle size={14} className='me-50' />}
              خواندن همه
            </Button>
          ) : null}
          <Button size='sm' color='secondary' outline className='btn-icon' onClick={reload} disabled={loading} aria-label='بارگذاری مجدد' title='بارگذاری مجدد'>
            <RefreshCw size={14} />
          </Button>
        </div>
      </CardHeader>
      <CardBody className='pt-2'>
        {loading ? (
          <Loader />
        ) : error ? (
          <ErrorState text={error} onRetry={reload} />
        ) : !data.length ? (
          <EmptyState icon={CheckCircle} text='همه اعلان‌ها را خوانده‌اید؛ اعلان تازه‌ای ندارید' />
        ) : (
          data.map((n, i) => {
            const id = notifId(n)
            const date = notifDate(n)
            const last = i === data.length - 1
            return (
              <div key={id ?? i} className={`d-flex align-items-start justify-content-between ${last ? '' : 'border-bottom pb-1 mb-1'}`}>
                <div className='d-flex align-items-start' style={{ minWidth: 0 }}>
                  <Avatar color='light-primary' icon={<Bell size={16} />} className='me-1 flex-shrink-0' />
                  <div style={{ minWidth: 0 }}>
                    <p className='mb-25 text-break' style={{ whiteSpace: 'pre-line' }}>
                      {notifText(n)}
                    </p>
                    {date ? <small className='text-muted text-nowrap'>{formatDateTime(date)}</small> : null}
                  </div>
                </div>
                {id !== undefined ? (
                  <Button size='sm' color='success' outline className='ms-1 text-nowrap flex-shrink-0' onClick={() => markSeen(n)} disabled={busy !== null}>
                    {busy === id ? <Spinner size='sm' className='me-50' /> : <Check size={14} className='me-50' />}
                    خواندم
                  </Button>
                ) : null}
              </div>
            )
          })
        )}
      </CardBody>
    </Card>
  )
}

const Notifications = () => (
  <Fragment>
    <Breadcrumbs title='اعلان‌ها' data={[{ title: 'مدیریت کاربران' }, { title: 'اعلان‌ها' }]} />
    <Row className='match-height'>
      <Col lg='5' xs='12'>
        <SendCard />
      </Col>
      <Col lg='7' xs='12'>
        <MyNotificationsCard />
      </Col>
    </Row>
  </Fragment>
)

export default Notifications
