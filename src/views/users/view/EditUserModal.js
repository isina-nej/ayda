import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Col, FormFeedback, Input, Label } from 'reactstrap'

import { DateInput, FormModal, SelectInput } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess } from '@src/services/api'
import { toISO } from '@src/utility/format'

import { buildUpdateBody } from './helpers'

const genderOptions = [
  { value: 'true', label: 'مرد' },
  { value: 'false', label: 'زن' }
]

const toValues = u => {
  const b = buildUpdateBody(u || {})
  return {
    fName: b.fName,
    lName: b.lName,
    userName: b.userName,
    gmail: b.gmail,
    phoneNumber: b.phoneNumber,
    nationalCode: b.nationalCode || '',
    gender: String(b.gender),
    birthDay: b.birthDay || '',
    homeAdderess: b.homeAdderess || '',
    linkdinProfile: b.linkdinProfile || '',
    telegramLink: b.telegramLink || '',
    recoveryEmail: b.recoveryEmail || '',
    userAbout: b.userAbout || '',
    latitude: b.latitude || '',
    longitude: b.longitude || '',
    twoStepAuth: !!b.twoStepAuth,
    receiveMessageEvent: !!b.receiveMessageEvent,
    isTecher: !!b.isTecher,
    isStudent: !!b.isStudent
  }
}

const EditUserModal = ({ open, toggle, user, onSaved }) => {
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: toValues(user) })

  useEffect(() => {
    if (open) reset(toValues(user))
  }, [open, user])

  const onSubmit = async values => {
    setSaving(true)
    try {
      const body = buildUpdateBody(user, {
        ...values,
        gender: values.gender === 'true',
        birthDay: toISO(values.birthDay) ?? null,
        recoveryEmail: values.recoveryEmail || null
      })
      const res = ensureSuccess(await api.put('/User/UpdateUser', body))
      notifySuccess(res, 'اطلاعات کاربر ویرایش شد')
      toggle()
      onSaved?.()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  const text = (name, label, { md = 6, rules, ...props } = {}) => (
    <Col md={md} xs={12}>
      <Label className='form-label' for={`edit-${name}`}>
        {label} {rules?.required ? <span className='text-danger'>*</span> : null}
      </Label>
      <Controller name={name} control={control} rules={rules} render={({ field }) => <Input id={`edit-${name}`} invalid={!!errors[name]} {...props} {...field} />} />
      {errors[name] && <FormFeedback>{errors[name].message}</FormFeedback>}
    </Col>
  )

  const check = (name, label) => (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <div className='form-switch form-check-primary d-flex align-items-center'>
          <Input type='switch' id={`edit-${name}`} checked={!!field.value} onChange={e => field.onChange(e.target.checked)} />
          <Label className='form-check-label ms-50 mb-0' for={`edit-${name}`}>
            {label}
          </Label>
        </div>
      )}
    />
  )

  return (
    <FormModal
      isOpen={open}
      toggle={toggle}
      size='lg'
      title='ویرایش اطلاعات کاربر'
      subtitle='تغییرات بلافاصله روی حساب کاربر اعمال می‌شود.'
      onSubmit={handleSubmit(onSubmit)}
      loading={saving}
    >
      {text('fName', 'نام', { rules: { required: 'نام الزامی است' } })}
      {text('lName', 'نام خانوادگی', { rules: { required: 'نام خانوادگی الزامی است' } })}
      {text('userName', 'نام کاربری', { dir: 'ltr' })}
      {text('gmail', 'ایمیل', {
        dir: 'ltr',
        type: 'email',
        rules: { required: 'ایمیل الزامی است', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'ایمیل معتبر نیست' } }
      })}
      {text('phoneNumber', 'شماره موبایل', { dir: 'ltr', rules: { required: 'شماره موبایل الزامی است' } })}
      {text('nationalCode', 'کد ملی', {
        dir: 'ltr',
        rules: { pattern: { value: /^\d{10}$/, message: 'کد ملی باید ۱۰ رقم باشد' } }
      })}
      <Col md={6} xs={12}>
        <Label className='form-label'>جنسیت</Label>
        <Controller name='gender' control={control} render={({ field }) => <SelectInput options={genderOptions} value={field.value} onChange={v => field.onChange(v)} />} />
      </Col>
      <Col md={6} xs={12}>
        <Label className='form-label'>تاریخ تولد</Label>
        <Controller name='birthDay' control={control} render={({ field }) => <DateInput value={field.value} onChange={field.onChange} />} />
      </Col>
      {text('recoveryEmail', 'ایمیل بازیابی', { dir: 'ltr', type: 'email' })}
      {text('telegramLink', 'تلگرام', { dir: 'ltr', placeholder: '@username' })}
      {text('linkdinProfile', 'لینکدین', { dir: 'ltr', md: 12, placeholder: 'https://linkedin.com/in/...' })}
      {text('homeAdderess', 'آدرس', { md: 12 })}
      {text('latitude', 'عرض جغرافیایی', { dir: 'ltr' })}
      {text('longitude', 'طول جغرافیایی', { dir: 'ltr' })}
      {text('userAbout', 'درباره کاربر', { md: 12, type: 'textarea', rows: 3 })}
      <Col xs={12}>
        <Label className='form-label d-block'>نقش‌ها و تنظیمات</Label>
      </Col>
      <Col xs={12} className='d-flex flex-wrap gap-2 mt-0'>
        {check('isStudent', 'دانشجو')}
        {check('isTecher', 'استاد')}
        {check('twoStepAuth', 'ورود دو مرحله‌ای')}
        {check('receiveMessageEvent', 'دریافت پیام رویدادها')}
      </Col>
    </FormModal>
  )
}

export default EditUserModal
