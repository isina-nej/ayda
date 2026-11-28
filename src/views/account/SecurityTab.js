import { Fragment, useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Alert, Button, Card, CardBody, CardHeader, CardTitle, Col, Form, FormFeedback, Input, Label, Row, Spinner } from 'reactstrap'

import InputPasswordToggle from '@components/input-password-toggle'
import { ErrorState, Loader } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess } from '@src/services/api'
import { useApi } from '@hooks/useApi'

const PasswordCard = () => {
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    getValues,
    formState: { errors }
  } = useForm({ defaultValues: { oldPassword: '', newPassword: '', confirmPassword: '' } })

  const onSubmit = async v => {
    setSaving(true)
    try {
      const res = ensureSuccess(await api.post('/SharePanel/ChangePassword', { oldPassword: v.oldPassword, newPassword: v.newPassword }))
      notifySuccess(res, 'رمز عبور تغییر کرد')
      reset()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  const pwd = (name, label, rules) => (
    <Col sm='6' className='mb-1'>
      <Controller
        name={name}
        control={control}
        rules={rules}
        render={({ field }) => (
          <InputPasswordToggle label={label} htmlFor={`sec-${name}`} className='input-group-merge' invalid={!!errors[name]} autoComplete='new-password' {...field} />
        )}
      />
      {errors[name] && <FormFeedback className='d-block'>{errors[name].message}</FormFeedback>}
    </Col>
  )

  return (
    <Card>
      <CardHeader className='border-bottom'>
        <CardTitle tag='h4'>تغییر رمز عبور</CardTitle>
      </CardHeader>
      <CardBody className='pt-1'>
        <Form onSubmit={handleSubmit(onSubmit)}>
          <Row>
            {pwd('oldPassword', 'رمز عبور فعلی', { required: 'رمز عبور فعلی الزامی است' })}
          </Row>
          <Row>
            {pwd('newPassword', 'رمز عبور جدید', {
              required: 'رمز عبور جدید الزامی است',
              minLength: { value: 8, message: 'رمز عبور باید حداقل ۸ کاراکتر باشد' },
              validate: v => v !== getValues('oldPassword') || 'رمز جدید باید با رمز فعلی متفاوت باشد'
            })}
            {pwd('confirmPassword', 'تکرار رمز عبور جدید', {
              required: 'تکرار رمز عبور الزامی است',
              validate: v => v === getValues('newPassword') || 'تکرار رمز عبور مطابقت ندارد'
            })}
            <Col xs={12}>
              <p className='fw-bolder'>الزامات رمز عبور:</p>
              <ul className='ps-1 ms-25'>
                <li className='mb-50'>حداقل ۸ کاراکتر – هرچه طولانی‌تر بهتر</li>
                <li className='mb-50'>ترکیبی از حروف کوچک و بزرگ</li>
                <li>حداقل یک عدد یا نماد</li>
              </ul>
            </Col>
            <Col className='mt-1' sm='12'>
              <Button type='submit' className='me-1' color='primary' disabled={saving}>
                {saving && <Spinner size='sm' className='me-50' />}
                تغییر رمز عبور
              </Button>
              <Button color='secondary' outline type='button' onClick={() => reset()} disabled={saving}>
                انصراف
              </Button>
            </Col>
          </Row>
        </Form>
      </CardBody>
    </Card>
  )
}

const toValues = d => ({
  twoStepAuth: !!d?.twoStepAuth,
  recoveryEmail: d?.recoveryEmail ?? '',
  telegramUsername: d?.telegramUsername ?? d?.telegramLink ?? d?.telegram ?? ''
})

const SecuritySettingsCard = () => {
  const { data, loading, error, reload } = useApi(() => api.get('/SharePanel/GetSecurityInfo'), [], {
    select: d => (d && d.data && typeof d.data === 'object' && !Array.isArray(d.data) ? d.data : d)
  })
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors }
  } = useForm({ defaultValues: toValues(null) })
  const twoStep = watch('twoStepAuth')

  useEffect(() => {
    if (data) reset(toValues(data))
  }, [data])

  const onSubmit = async v => {
    setSaving(true)
    try {
      const body = { twoStepAuth: !!v.twoStepAuth, recoveryEmail: v.recoveryEmail.trim(), telegramUsername: v.telegramUsername.trim() }
      const res = ensureSuccess(await api.put('/SharePanel/EditSecurity', body))
      notifySuccess(res, 'تنظیمات امنیتی ذخیره شد')
      reload()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader className='border-bottom'>
        <CardTitle tag='h4'>تنظیمات امنیتی</CardTitle>
      </CardHeader>
      <CardBody className='pt-1'>
        {loading && !data ? (
          <Loader />
        ) : error && !data ? (
          <ErrorState text={error} onRetry={reload} />
        ) : (
          <Form onSubmit={handleSubmit(onSubmit)}>
            <Row>
              <Col xs={12} className='mb-1'>
                <Controller
                  name='twoStepAuth'
                  control={control}
                  render={({ field }) => (
                    <div className='form-switch form-check-primary d-flex align-items-center'>
                      <Input type='switch' id='sec-twoStepAuth' checked={!!field.value} onChange={e => field.onChange(e.target.checked)} />
                      <Label className='form-check-label ms-50 mb-0 fw-bolder' for='sec-twoStepAuth'>
                        ورود دو مرحله‌ای
                      </Label>
                    </div>
                  )}
                />
                <Alert color={twoStep ? 'success' : 'warning'} className='mt-1 mb-0'>
                  <div className='alert-body'>
                    {twoStep ? 'ورود دو مرحله‌ای فعال است؛ هنگام ورود یک کد تأیید برای شما ارسال می‌شود.' : 'ورود دو مرحله‌ای غیرفعال است. برای امنیت بیشتر آن را فعال کنید.'}
                  </div>
                </Alert>
              </Col>
              <Col sm='6' className='mb-1'>
                <Label className='form-label' for='sec-recoveryEmail'>
                  ایمیل بازیابی
                </Label>
                <Controller
                  name='recoveryEmail'
                  control={control}
                  rules={{ pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'ایمیل معتبر نیست' } }}
                  render={({ field }) => <Input id='sec-recoveryEmail' type='email' dir='ltr' invalid={!!errors.recoveryEmail} {...field} />}
                />
                {errors.recoveryEmail && <FormFeedback>{errors.recoveryEmail.message}</FormFeedback>}
              </Col>
              <Col sm='6' className='mb-1'>
                <Label className='form-label' for='sec-telegramUsername'>
                  نام کاربری تلگرام
                </Label>
                <Controller name='telegramUsername' control={control} render={({ field }) => <Input id='sec-telegramUsername' dir='ltr' placeholder='@username' {...field} />} />
              </Col>
              <Col className='mt-1' sm='12'>
                <Button type='submit' color='primary' disabled={saving}>
                  {saving && <Spinner size='sm' className='me-50' />}
                  ذخیره تنظیمات
                </Button>
              </Col>
            </Row>
          </Form>
        )}
      </CardBody>
    </Card>
  )
}

const SecurityTab = () => (
  <Fragment>
    <PasswordCard />
    <SecuritySettingsCard />
  </Fragment>
)

export default SecurityTab
