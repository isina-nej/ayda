import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { Controller, useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Badge, Button, Card, CardBody, CardHeader, CardText, CardTitle, Col, FormFeedback, Input, Label, Spinner } from 'reactstrap'
import { LogIn, Plus, Trash2, User as UserIcon, Users } from 'react-feather'

import InputPasswordToggle from '@components/input-password-toggle'
import { EmptyState, EntityAvatar, ErrorState, FormModal, Loader, UserAvatar, confirmAction } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList } from '@src/services/api'
import { getToken, setToken } from '@src/services/authStorage'
import { buildSession, extractToken, hasPanelAccess } from '@src/services/session'
import { handleLogin } from '@store/authentication'
import { useApi } from '@hooks/useApi'
import { formatDateTime, fullName } from '@src/utility/format'

const accId = a => a?.id ?? a?._id ?? a?.accountId ?? a?.userId
const accName = a => fullName(a) || a?.name || a?.phoneOrGmail || a?.gmail || a?.phoneNumber || 'حساب بدون نام'
const accSub = a => a?.phoneOrGmail || a?.gmail || a?.email || a?.phoneNumber || ''
const accActive = a => !!(a?.isActive ?? a?.active ?? a?.isCurrent ?? a?.current)

const AddAccountModal = ({ open, toggle, onSaved }) => {
  const [saving, setSaving] = useState(false)
  const defaults = { phoneOrGmail: '', password: '', rememberMe: true }
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: defaults })

  useEffect(() => {
    if (open) reset(defaults)
  }, [open])

  const onSubmit = async v => {
    setSaving(true)
    try {
      const res = ensureSuccess(await api.post('/v2/multiAccount/addAccount', { phoneOrGmail: v.phoneOrGmail.trim(), password: v.password, rememberMe: !!v.rememberMe }))
      notifySuccess(res, 'حساب جدید متصل شد')
      toggle()
      onSaved?.()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormModal isOpen={open} toggle={toggle} title='اتصال حساب دیگر' subtitle='با اطلاعات ورود حساب دیگر خود وارد شوید.' submitText='اتصال حساب' onSubmit={handleSubmit(onSubmit)} loading={saving}>
      <Col xs={12}>
        <Label className='form-label' for='ma-phoneOrGmail'>
          ایمیل یا شماره موبایل
        </Label>
        <Controller
          name='phoneOrGmail'
          control={control}
          rules={{ required: 'ایمیل یا موبایل الزامی است' }}
          render={({ field }) => <Input id='ma-phoneOrGmail' dir='ltr' invalid={!!errors.phoneOrGmail} {...field} />}
        />
        {errors.phoneOrGmail && <FormFeedback>{errors.phoneOrGmail.message}</FormFeedback>}
      </Col>
      <Col xs={12}>
        <Controller
          name='password'
          control={control}
          rules={{ required: 'رمز عبور الزامی است' }}
          render={({ field }) => <InputPasswordToggle label='رمز عبور' htmlFor='ma-password' className='input-group-merge' invalid={!!errors.password} {...field} />}
        />
        {errors.password && <FormFeedback className='d-block'>{errors.password.message}</FormFeedback>}
      </Col>
      <Col xs={12}>
        <Controller
          name='rememberMe'
          control={control}
          render={({ field }) => (
            <div className='form-check'>
              <Input type='checkbox' id='ma-rememberMe' checked={!!field.value} onChange={e => field.onChange(e.target.checked)} />
              <Label className='form-check-label' for='ma-rememberMe'>
                مرا به خاطر بسپار
              </Label>
            </div>
          )}
        />
      </Col>
    </FormModal>
  )
}

const LinkedAccountsTab = () => {
  const dispatch = useDispatch()
  const { data, loading, error, reload } = useApi(() => api.get('/v2/multiAccount/myAccounts'), [], {
    initialData: [],
    select: d => unwrapList(d)
  })
  const [addOpen, setAddOpen] = useState(false)
  const [busy, setBusy] = useState(null)

  const remove = async a => {
    if (!(await confirmAction({ title: 'حذف حساب متصل', text: `اتصال حساب «${accName(a)}» حذف شود؟`, confirmText: 'بله، حذف شود', danger: true }))) return
    setBusy(`r-${accId(a)}`)
    try {
      const res = ensureSuccess(await api.patch(`/v2/multiAccount/removeAccount/${accId(a)}`))
      notifySuccess(res, 'حساب از لیست حذف شد')
      reload()
    } catch (e) {
      notifyError(e)
    } finally {
      setBusy(null)
    }
  }

  const activate = async a => {
    if (!(await confirmAction({ title: 'ورود با این حساب', text: `پنل با حساب «${accName(a)}» بارگذاری مجدد می‌شود.`, confirmText: 'بله، جابه‌جا شو' }))) return
    setBusy(`a-${accId(a)}`)
    const previousToken = getToken()
    try {
      const res = ensureSuccess(await api.patch(`/v2/multiAccount/activeAccount/${accId(a)}`))
      const token = extractToken(res.data)
      if (!token) {
        notifySuccess(res, 'حساب فعال شد')
        reload()
        return
      }
      setToken(token)
      const session = await buildSession(res.data)
      if (!hasPanelAccess(session.roles)) {
        if (previousToken) setToken(previousToken)
        toast.error('این حساب دسترسی به پنل مدیریت ندارد')
        return
      }
      dispatch(handleLogin(session))
      toast.success('حساب فعال شد، در حال بارگذاری مجدد...')
      setTimeout(() => window.location.reload(), 600)
    } catch (e) {
      notifyError(e)
    } finally {
      setBusy(null)
    }
  }

  return (
    <Card>
      <CardHeader className='border-bottom'>
        <div>
          <CardTitle tag='h4'>حساب‌های متصل</CardTitle>
          <CardText className='font-small-3 text-muted mb-0 mt-25'>بین حساب‌های خود بدون خروج جابه‌جا شوید</CardText>
        </div>
        <Button color='primary' onClick={() => setAddOpen(true)}>
          <Plus size={14} className='me-50' />
          اتصال حساب
        </Button>
      </CardHeader>
      <CardBody className='pt-2'>
        {loading ? (
          <Loader />
        ) : error ? (
          <ErrorState text={error} onRetry={reload} />
        ) : !data.length ? (
          <EmptyState icon={Users} text='هنوز حساب دیگری متصل نکرده‌اید؛ با «اتصال حساب» یکی اضافه کنید' />
        ) : (
          data.map((a, i) => {
            const id = accId(a)
            const named = !!(fullName(a) || a?.name)
            const sub = accSub(a)
            const last = i === data.length - 1
            return (
              <div key={id ?? i} className={`d-flex align-items-center justify-content-between flex-wrap gap-1 ${last ? '' : 'mb-1 pb-1 border-bottom'}`}>
                <div className='d-flex align-items-center' style={{ minWidth: 0 }}>
                  {named ? (
                    <UserAvatar src={a.currentPictureAddress || a.pictureAddress || a.avatar} name={accName(a)} size='lg' />
                  ) : (
                    <EntityAvatar src={a.currentPictureAddress || a.pictureAddress || a.avatar} icon={UserIcon} size='lg' color='light-secondary' />
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div className='d-flex align-items-center'>
                      <h6 className='mb-0 text-truncate' title={accName(a)} dir={named ? undefined : 'ltr'}>
                        {accName(a)}
                      </h6>
                      {accActive(a) ? (
                        <Badge color='light-success' pill className='ms-50 flex-shrink-0'>
                          حساب فعلی
                        </Badge>
                      ) : null}
                    </div>
                    {named && sub ? (
                      <small className='text-muted d-block text-truncate' dir='ltr' style={{ textAlign: 'right' }} title={sub}>
                        {sub}
                      </small>
                    ) : null}
                    {a.createdAt || a.insertDate ? <small className='text-muted d-block'>افزوده‌شده در {formatDateTime(a.createdAt || a.insertDate)}</small> : null}
                  </div>
                </div>
                <div className='d-flex gap-50'>
                  <Button size='sm' color='primary' outline onClick={() => activate(a)} disabled={busy !== null || id === undefined || accActive(a)}>
                    {busy === `a-${id}` ? <Spinner size='sm' className='me-50' /> : <LogIn size={14} className='me-50' />}
                    ورود با این حساب
                  </Button>
                  <Button size='sm' color='danger' outline onClick={() => remove(a)} disabled={busy !== null || id === undefined}>
                    {busy === `r-${id}` ? <Spinner size='sm' className='me-50' /> : <Trash2 size={14} className='me-50' />}
                    حذف
                  </Button>
                </div>
              </div>
            )
          })
        )}
      </CardBody>
      <AddAccountModal open={addOpen} toggle={() => setAddOpen(o => !o)} onSaved={reload} />
    </Card>
  )
}

export default LinkedAccountsTab
