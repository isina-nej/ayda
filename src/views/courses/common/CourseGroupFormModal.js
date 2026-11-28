import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Col, FormFeedback, Input, Label } from 'reactstrap'

import { CourseSelect, FormModal } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, toFormData } from '@src/services/api'

const empty = { course: null, groupName: '', groupCapacity: '' }

const CourseGroupFormModal = ({ open, toggle, editing, fixedCourse, onSaved }) => {
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: empty })

  useEffect(() => {
    if (!open) return
    if (editing) {
      reset({
        course: editing._courseId ? { value: editing._courseId, label: editing._courseName || 'دوره فعلی' } : null,
        groupName: editing._name === '—' ? '' : editing._name,
        groupCapacity: editing._capacity ?? ''
      })
    } else reset(empty)
  }, [open, editing])

  const onSubmit = async values => {
    const courseId = fixedCourse?.id || values.course?.value
    setSaving(true)
    try {
      const body = { GroupName: values.groupName, CourseId: courseId, GroupCapacity: Number(values.groupCapacity) }
      const res = editing ? await api.put('/CourseGroup', toFormData({ ...body, Id: editing._id })) : await api.post('/CourseGroup', toFormData(body))
      ensureSuccess(res)
      notifySuccess(res, editing ? 'گروه ویرایش شد' : 'گروه افزوده شد')
      toggle()
      if (onSaved) onSaved()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormModal
      isOpen={open}
      toggle={toggle}
      title={editing ? 'ویرایش گروه دوره' : 'افزودن گروه دوره'}
      subtitle={fixedCourse?.title}
      onSubmit={handleSubmit(onSubmit)}
      loading={saving}
    >
      {!fixedCourse && (
        <Col xs={12}>
          <Label className='form-label'>دوره</Label>
          <Controller
            name='course'
            control={control}
            rules={{ required: 'انتخاب دوره الزامی است' }}
            render={({ field }) => <CourseSelect value={field.value} onChange={field.onChange} invalid={!!errors.course} />}
          />
          {errors.course && <FormFeedback className='d-block'>{errors.course.message}</FormFeedback>}
        </Col>
      )}
      <Col md={8} xs={12}>
        <Label className='form-label' for='groupName'>
          نام گروه
        </Label>
        <Controller
          name='groupName'
          control={control}
          rules={{ required: 'نام گروه الزامی است' }}
          render={({ field }) => <Input id='groupName' invalid={!!errors.groupName} {...field} />}
        />
        {errors.groupName && <FormFeedback>{errors.groupName.message}</FormFeedback>}
      </Col>
      <Col md={4} xs={12}>
        <Label className='form-label' for='groupCapacity'>
          ظرفیت
        </Label>
        <Controller
          name='groupCapacity'
          control={control}
          rules={{ required: 'ظرفیت الزامی است', min: { value: 1, message: 'ظرفیت باید بیشتر از صفر باشد' } }}
          render={({ field }) => <Input id='groupCapacity' type='number' invalid={!!errors.groupCapacity} {...field} />}
        />
        {errors.groupCapacity && <FormFeedback>{errors.groupCapacity.message}</FormFeedback>}
      </Col>
    </FormModal>
  )
}

export default CourseGroupFormModal
