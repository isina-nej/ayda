import { useEffect, useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Col, FormFeedback, FormText, Input, Label } from 'reactstrap'

import { CourseSelect, DateInput, FormModal, SelectInput } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList } from '@src/services/api'

import { dateOnlyISO, isoToHHmm } from './utils'

const defaultTime = (h, m = 0) => {
  const d = new Date()
  d.setHours(h, m, 0, 0)
  return d.toISOString()
}

const makeDefaults = date => ({
  course: null,
  courseGroupId: '',
  startDate: date ? new Date(date).toISOString() : '',
  startTime: defaultTime(14),
  endTime: defaultTime(16),
  weekNumber: 1,
  rowEffect: 1
})

const AddSessionModal = ({ open, toggle, initialDate, onSaved }) => {
  const [saving, setSaving] = useState(false)
  const [groups, setGroups] = useState([])
  const [groupsLoading, setGroupsLoading] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors }
  } = useForm({ defaultValues: makeDefaults() })

  useEffect(() => {
    if (open) {
      reset(makeDefaults(initialDate))
      setGroups([])
    }
  }, [open, initialDate])

  const course = watch('course')
  const startTime = watch('startTime')

  useEffect(() => {
    setValue('courseGroupId', '')
    setGroups([])
    if (!course) return
    const c = course.course || {}
    const teacherId = c.teacherId ?? c.teacher?.id ?? c.userId
    let cancelled = false
    setGroupsLoading(true)
    api
      .get('/CourseGroup/GetCourseGroup', { params: { TeacherId: teacherId, CourseId: course.value } })
      .then(res => {
        if (!cancelled) setGroups(unwrapList(res.data))
      })
      .catch(e => {
        if (!cancelled) notifyError(e, 'دریافت گروه‌های دوره ناموفق بود')
      })
      .finally(() => {
        if (!cancelled) setGroupsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [course?.value])

  const groupOptions = useMemo(
    () => groups.map(g => ({
        value: g.groupId ?? g.id ?? g.courseGroupId,
        label: `${g.groupName || g.name || `گروه ${g.groupId ?? g.id}`}${g.groupCapacity ? ` (ظرفیت ${Number(g.groupCapacity).toLocaleString('fa-IR')})` : ''}`
      })),
    [groups]
  )

  const onSubmit = async values => {
    setSaving(true)
    try {
      const body = {
        courseGroupId: values.courseGroupId,
        startDate: dateOnlyISO(values.startDate),
        startTime: isoToHHmm(values.startTime),
        endTime: isoToHHmm(values.endTime),
        weekNumber: Number(values.weekNumber),
        rowEffect: Number(values.rowEffect)
      }
      const res = ensureSuccess(await api.post('/Schedual/AddSchedualSingle', body, { params: { currentCurseId: values.course.value } }))
      notifySuccess(res, 'جلسه به برنامه اضافه شد')
      toggle()
      onSaved()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormModal isOpen={open} toggle={toggle} title='افزودن جلسه' subtitle='یک جلسه برای یکی از گروه‌های دوره ثبت کنید' onSubmit={handleSubmit(onSubmit)} loading={saving} size='lg'>
      <Col md={6} xs={12}>
        <Label className='form-label'>
          دوره <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='course'
          control={control}
          rules={{ required: 'دوره را انتخاب کنید' }}
          render={({ field }) => <CourseSelect value={field.value} onChange={field.onChange} invalid={!!errors.course} />}
        />
        {errors.course && <div className='invalid-feedback d-block'>{errors.course.message}</div>}
      </Col>
      <Col md={6} xs={12}>
        <Label className='form-label'>
          گروه دوره <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='courseGroupId'
          control={control}
          rules={{ validate: v => (v !== '' && v !== null && v !== undefined) || 'گروه را انتخاب کنید' }}
          render={({ field }) => (
            <SelectInput
              options={groupOptions}
              value={field.value}
              onChange={v => field.onChange(v ?? '')}
              isLoading={groupsLoading}
              isDisabled={!course}
              placeholder={course ? 'انتخاب گروه...' : 'ابتدا دوره را انتخاب کنید'}
              invalid={!!errors.courseGroupId}
            />
          )}
        />
        {errors.courseGroupId && <div className='invalid-feedback d-block'>{errors.courseGroupId.message}</div>}
        {course && !groupsLoading && !groups.length ? <FormText className='text-warning'>این دوره گروهی ندارد؛ ابتدا از صفحه دوره گروه بسازید.</FormText> : null}
      </Col>
      <Col md={4} xs={12}>
        <Label className='form-label'>
          تاریخ جلسه <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='startDate'
          control={control}
          rules={{ required: 'تاریخ الزامی است' }}
          render={({ field }) => <DateInput value={field.value} onChange={field.onChange} invalid={!!errors.startDate} />}
        />
        {errors.startDate && <div className='invalid-feedback d-block'>{errors.startDate.message}</div>}
      </Col>
      <Col md={4} xs={6}>
        <Label className='form-label'>
          ساعت شروع <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='startTime'
          control={control}
          rules={{ required: 'ساعت شروع الزامی است' }}
          render={({ field }) => <DateInput noCalendar enableTime placeholder='HH:mm' value={field.value} onChange={field.onChange} invalid={!!errors.startTime} />}
        />
        {errors.startTime && <div className='invalid-feedback d-block'>{errors.startTime.message}</div>}
      </Col>
      <Col md={4} xs={6}>
        <Label className='form-label'>
          ساعت پایان <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='endTime'
          control={control}
          rules={{
            required: 'ساعت پایان الزامی است',
            validate: v => !startTime || !v || isoToHHmm(v) > isoToHHmm(startTime) || 'پایان باید بعد از شروع باشد'
          }}
          render={({ field }) => <DateInput noCalendar enableTime placeholder='HH:mm' value={field.value} onChange={field.onChange} invalid={!!errors.endTime} />}
        />
        {errors.endTime && <div className='invalid-feedback d-block'>{errors.endTime.message}</div>}
      </Col>
      <Col md={6} xs={12}>
        <Label className='form-label' for='weekNumber'>
          شماره هفته <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='weekNumber'
          control={control}
          rules={{ required: 'شماره هفته الزامی است', min: { value: 1, message: 'حداقل مقدار ۱ است' } }}
          render={({ field }) => <Input id='weekNumber' type='number' min={1} invalid={!!errors.weekNumber} {...field} />}
        />
        {errors.weekNumber && <FormFeedback>{errors.weekNumber.message}</FormFeedback>}
      </Col>
      <Col md={6} xs={12}>
        <Label className='form-label' for='rowEffect'>
          ردیف اثر <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='rowEffect'
          control={control}
          rules={{ required: 'ردیف اثر الزامی است', min: { value: 0, message: 'عدد نامعتبر است' } }}
          render={({ field }) => <Input id='rowEffect' type='number' min={0} invalid={!!errors.rowEffect} {...field} />}
        />
        {errors.rowEffect && <FormFeedback>{errors.rowEffect.message}</FormFeedback>}
        <FormText>شماره جلسه‌ای که این زمان‌بندی روی آن اعمال می‌شود</FormText>
      </Col>
    </FormModal>
  )
}

export default AddSessionModal
