import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Col, FormFeedback, Input, Label } from 'reactstrap'

import { DateInput, FormModal } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess } from '@src/services/api'
import { toISO } from '@src/utility/format'

import { historyId } from './shared'

const empty = {
  jobTitle: '',
  companyName: '',
  companyWebSite: '',
  companyLinkdin: '',
  workStartDate: '',
  workEndDate: '',
  inWork: false,
  aboutJob: ''
}

const JobHistoryFormModal = ({ open, toggle, editing, onSaved }) => {
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors }
  } = useForm({ defaultValues: empty })
  const inWork = watch('inWork')

  useEffect(() => {
    if (open) {
      reset(
        editing ? Object.fromEntries(Object.keys(empty).map(k => [k, editing[k] ?? empty[k]])) : empty
      )
    }
  }, [open, editing])

  const onSubmit = async values => {
    setSaving(true)
    try {
      const body = {
        jobTitle: values.jobTitle.trim(),
        aboutJob: values.aboutJob || '',
        companyWebSite: values.companyWebSite || '',
        companyLinkdin: values.companyLinkdin || '',
        companyName: values.companyName.trim(),
        workStartDate: toISO(values.workStartDate),
        workEndDate: values.inWork ? null : toISO(values.workEndDate) ?? null,
        inWork: !!values.inWork
      }
      const res = editing ? await api.post('/SharePanel/UpdateJobHistory', { ...body, id: historyId(editing), userId: editing.userId }) : await api.post('/SharePanel/CreateJobHistory', body)
      ensureSuccess(res)
      notifySuccess(res, editing ? 'سابقه شغلی ویرایش شد' : 'سابقه شغلی افزوده شد')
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
      <Label className='form-label' for={`job-${name}`}>
        {label} {rules?.required ? <span className='text-danger'>*</span> : null}
      </Label>
      <Controller name={name} control={control} rules={rules} render={({ field }) => <Input id={`job-${name}`} invalid={!!errors[name]} {...props} {...field} />} />
      {errors[name] && <FormFeedback>{errors[name].message}</FormFeedback>}
    </Col>
  )

  return (
    <FormModal
      isOpen={open}
      toggle={toggle}
      size='lg'
      title={editing ? 'ویرایش سابقه شغلی' : 'افزودن سابقه شغلی'}
      onSubmit={handleSubmit(onSubmit)}
      loading={saving}
    >
      {text('jobTitle', 'عنوان شغل', { rules: { required: 'عنوان شغل الزامی است' } })}
      {text('companyName', 'نام شرکت', { rules: { required: 'نام شرکت الزامی است' } })}
      {text('companyWebSite', 'وب‌سایت شرکت', { dir: 'ltr', placeholder: 'https://example.com' })}
      {text('companyLinkdin', 'لینکدین شرکت', { dir: 'ltr', placeholder: 'linkedin.com/company/...' })}
      <Col md={6} xs={12}>
        <Label className='form-label'>
          تاریخ شروع <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='workStartDate'
          control={control}
          rules={{ required: 'تاریخ شروع الزامی است' }}
          render={({ field }) => <DateInput value={field.value} onChange={field.onChange} invalid={!!errors.workStartDate} />}
        />
        {errors.workStartDate && <div className='invalid-feedback d-block'>{errors.workStartDate.message}</div>}
      </Col>
      <Col md={6} xs={12}>
        <Label className='form-label'>تاریخ پایان {!inWork ? <span className='text-danger'>*</span> : null}</Label>
        <Controller
          name='workEndDate'
          control={control}
          rules={{ validate: v => inWork || !!v || 'تاریخ پایان الزامی است' }}
          render={({ field }) => (inWork ? <Input disabled value='هنوز مشغول به کار' readOnly /> : <DateInput value={field.value} onChange={field.onChange} invalid={!!errors.workEndDate} />)}
        />
        {errors.workEndDate && !inWork && <div className='invalid-feedback d-block'>{errors.workEndDate.message}</div>}
      </Col>
      <Col xs={12}>
        <Controller
          name='inWork'
          control={control}
          render={({ field }) => (
            <div className='form-switch form-check-primary d-flex align-items-center'>
              <Input type='switch' id='job-inWork' checked={!!field.value} onChange={e => field.onChange(e.target.checked)} />
              <Label className='form-check-label ms-50 mb-0' for='job-inWork'>
                در حال حاضر در این شرکت مشغول به کار هستم
              </Label>
            </div>
          )}
        />
      </Col>
      {text('aboutJob', 'توضیحات', { md: 12, type: 'textarea', rows: 3 })}
    </FormModal>
  )
}

export default JobHistoryFormModal
