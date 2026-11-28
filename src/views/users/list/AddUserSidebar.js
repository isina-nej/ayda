import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Button, Col, Form, FormFeedback, FormText, Input, Label, Row, Spinner } from 'reactstrap'

import Sidebar from '@components/sidebar'
import api, { ensureSuccess, notifyError, notifySuccess } from '@src/services/api'

const defaultValues = { firstName: '', lastName: '', gmail: '', phoneNumber: '', password: '', isStudent: true, isTeacher: false }

const AddUserSidebar = ({ open, toggleSidebar, onSaved }) => {
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues })

  const onSubmit = async values => {
    setSaving(true)
    try {
      const body = {
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        gmail: values.gmail.trim(),
        password: values.password,
        phoneNumber: values.phoneNumber.trim(),
        isStudent: !!values.isStudent,
        isTeacher: !!values.isTeacher
      }
      const res = ensureSuccess(await api.post('/User/CreateUser', body))
      notifySuccess(res, 'کاربر جدید ایجاد شد')
      toggleSidebar()
      onSaved?.()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  const field = (name, label, props = {}, rules = {}) => (
    <div className='mb-1'>
      <Label className='form-label' for={`new-${name}`}>
        {label} {rules.required ? <span className='text-danger'>*</span> : null}
      </Label>
      <Controller
        name={name}
        control={control}
        rules={rules}
        render={({ field: f }) => <Input id={`new-${name}`} invalid={!!errors[name]} {...props} {...f} />}
      />
      {errors[name] && <FormFeedback>{errors[name].message}</FormFeedback>}
    </div>
  )

  return (
    <Sidebar
      size='lg'
      open={open}
      title='افزودن کاربر'
      headerClassName='mb-1'
      contentClassName='pt-0'
      toggleSidebar={toggleSidebar}
      onClosed={() => reset(defaultValues)}
    >
      <Form onSubmit={handleSubmit(onSubmit)}>
        <Row>
          <Col sm='6'>{field('firstName', 'نام', { placeholder: 'مثلاً علی' }, { required: 'نام الزامی است' })}</Col>
          <Col sm='6'>{field('lastName', 'نام خانوادگی', { placeholder: 'مثلاً محمدی' }, { required: 'نام خانوادگی الزامی است' })}</Col>
        </Row>
        {field(
          'gmail',
          'ایمیل',
          { type: 'email', dir: 'ltr', placeholder: 'user@gmail.com' },
          {
            required: 'ایمیل الزامی است',
            pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'ایمیل معتبر نیست' }
          }
        )}
        {field(
          'phoneNumber',
          'شماره موبایل',
          { dir: 'ltr', placeholder: '09123456789' },
          {
            required: 'شماره موبایل الزامی است',
            pattern: { value: /^(\+98|0)?9\d{9}$/, message: 'شماره موبایل معتبر نیست' }
          }
        )}
        {field(
          'password',
          'رمز عبور',
          { type: 'password', dir: 'ltr', autoComplete: 'new-password' },
          { required: 'رمز عبور الزامی است', minLength: { value: 6, message: 'رمز عبور حداقل ۶ کاراکتر باشد' } }
        )}
        <Label className='form-label d-block'>نقش اولیه</Label>
        <div className='d-flex gap-2 mb-50'>
          <Controller
            name='isStudent'
            control={control}
            render={({ field: f }) => (
              <div className='form-check'>
                <Input type='checkbox' id='new-isStudent' checked={!!f.value} onChange={e => f.onChange(e.target.checked)} />
                <Label className='form-check-label' for='new-isStudent'>
                  دانشجو
                </Label>
              </div>
            )}
          />
          <Controller
            name='isTeacher'
            control={control}
            render={({ field: f }) => (
              <div className='form-check'>
                <Input type='checkbox' id='new-isTeacher' checked={!!f.value} onChange={e => f.onChange(e.target.checked)} />
                <Label className='form-check-label' for='new-isTeacher'>
                  استاد
                </Label>
              </div>
            )}
          />
        </div>
        <FormText color='muted' className='d-block mb-2'>
          نقش‌ها بعداً از صفحه جزئیات کاربر هم قابل تغییر است.
        </FormText>
        <Button type='submit' className='me-1' color='primary' disabled={saving}>
          {saving && <Spinner size='sm' className='me-50' />}
          ثبت کاربر
        </Button>
        <Button type='button' color='secondary' outline onClick={toggleSidebar} disabled={saving}>
          انصراف
        </Button>
      </Form>
    </Sidebar>
  )
}

export default AddUserSidebar
