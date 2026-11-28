import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Col, FormFeedback, Input, Label } from 'reactstrap'

import { CourseSelect, FormModal } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess } from '@src/services/api'

const empty = { course: null, groupName: '', groupLink: '' }

const SocialGroupFormModal = ({ open, toggle, editing, fixedCourse, onSaved }) => {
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
        course: editing.courseId ? { value: editing.courseId, label: editing.course?.title || 'دوره فعلی' } : null,
        groupName: editing.groupName || '',
        groupLink: editing.groupLink || ''
      })
    } else reset(empty)
  }, [open, editing])

  const onSubmit = async values => {
    setSaving(true)
    try {
      const body = { groupName: values.groupName, groupLink: values.groupLink, courseId: fixedCourse?.id || values.course?.value }
      const res = editing ? await api.put('/CourseSocialGroup', { ...body, id: editing.id }) : await api.post('/CourseSocialGroup', body)
      ensureSuccess(res)
      notifySuccess(res, editing ? 'گروه اجتماعی ویرایش شد' : 'گروه اجتماعی افزوده شد')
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
      title={editing ? 'ویرایش گروه اجتماعی' : 'افزودن گروه اجتماعی'}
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
      <Col xs={12}>
        <Label className='form-label' for='sgName'>
          نام گروه
        </Label>
        <Controller
          name='groupName'
          control={control}
          rules={{ required: 'نام گروه الزامی است' }}
          render={({ field }) => <Input id='sgName' placeholder='مثلا: گروه تلگرام دوره' invalid={!!errors.groupName} {...field} />}
        />
        {errors.groupName && <FormFeedback>{errors.groupName.message}</FormFeedback>}
      </Col>
      <Col xs={12}>
        <Label className='form-label' for='sgLink'>
          لینک گروه
        </Label>
        <Controller
          name='groupLink'
          control={control}
          rules={{
            required: 'لینک گروه الزامی است',
            pattern: { value: /^(https?:\/\/|tg:\/\/)\S+$/i, message: 'لینک باید با http:// یا https:// شروع شود' }
          }}
          render={({ field }) => <Input id='sgLink' dir='ltr' placeholder='https://t.me/...' invalid={!!errors.groupLink} {...field} />}
        />
        {errors.groupLink && <FormFeedback>{errors.groupLink.message}</FormFeedback>}
      </Col>
    </FormModal>
  )
}

export default SocialGroupFormModal
