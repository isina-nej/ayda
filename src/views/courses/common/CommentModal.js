import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Col, FormFeedback, Input, Label } from 'reactstrap'

import { FormModal } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, toFormData } from '@src/services/api'

const CommentModal = ({ open, toggle, mode = 'reply', comment, onSaved }) => {
  const [saving, setSaving] = useState(false)
  const isEdit = mode === 'edit'
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: { title: '', describe: '' } })

  useEffect(() => {
    if (open) reset(isEdit ? { title: comment?._title || '', describe: comment?._describe || '' } : { title: '', describe: '' })
  }, [open, comment, mode])

  const onSubmit = async values => {
    setSaving(true)
    try {
      const body = toFormData({ CommentId: comment._id, CourseId: comment._courseId, Title: values.title, Describe: values.describe })
      const res = isEdit ? await api.put('/Course/UpdateCourseComment', body) : await api.post('/Course/AddReplyCourseComment', body)
      ensureSuccess(res)
      notifySuccess(res, isEdit ? 'نظر ویرایش شد' : 'پاسخ ثبت شد')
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
      title={isEdit ? 'ویرایش نظر' : 'پاسخ به نظر'}
      subtitle={comment ? (isEdit ? comment._userName : `در پاسخ به ${comment._userName}`) : undefined}
      onSubmit={handleSubmit(onSubmit)}
      loading={saving}
      submitText={isEdit ? 'ذخیره' : 'ارسال پاسخ'}
    >
      {!isEdit && comment?._describe ? (
        <Col xs={12}>
          <div className='p-1 rounded border'>
            {comment._title ? <h6 className='fw-bolder mb-25'>{comment._title}</h6> : null}
            <p className='mb-0 text-break'>{comment._describe}</p>
          </div>
        </Col>
      ) : null}
      <Col xs={12}>
        <Label className='form-label' for='commentTitle'>
          {isEdit ? 'عنوان نظر' : 'عنوان پاسخ'}
        </Label>
        <Controller
          name='title'
          control={control}
          rules={{ required: 'عنوان الزامی است', minLength: { value: 3, message: 'عنوان باید حداقل ۳ کاراکتر باشد' } }}
          render={({ field }) => <Input id='commentTitle' invalid={!!errors.title} {...field} />}
        />
        {errors.title && <FormFeedback>{errors.title.message}</FormFeedback>}
      </Col>
      <Col xs={12}>
        <Label className='form-label' for='commentDescribe'>
          {isEdit ? 'متن نظر' : 'متن پاسخ'}
        </Label>
        <Controller
          name='describe'
          control={control}
          rules={{ required: 'متن الزامی است', minLength: { value: 3, message: 'متن باید حداقل ۳ کاراکتر باشد' } }}
          render={({ field }) => <Input id='commentDescribe' type='textarea' rows={4} invalid={!!errors.describe} {...field} />}
        />
        {errors.describe && <FormFeedback>{errors.describe.message}</FormFeedback>}
      </Col>
    </FormModal>
  )
}

export default CommentModal
