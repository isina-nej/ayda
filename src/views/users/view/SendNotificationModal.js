import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Col, FormFeedback, Input, Label } from 'reactstrap'

import { FormModal } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess } from '@src/services/api'

const SendNotificationModal = ({ open, toggle, userId, userName }) => {
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: { message: '' } })

  useEffect(() => {
    if (open) reset({ message: '' })
  }, [open])

  const onSubmit = async ({ message }) => {
    setSaving(true)
    try {
      const res = ensureSuccess(await api.post('/v2/notification/alert/add', { message: message.trim(), userId: Number(userId) }))
      notifySuccess(res, 'اعلان ارسال شد')
      toggle()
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
      title='ارسال اعلان'
      subtitle={userName ? `گیرنده: ${userName}` : undefined}
      submitText='ارسال'
      onSubmit={handleSubmit(onSubmit)}
      loading={saving}
    >
      <Col xs={12}>
        <Label className='form-label' for='notif-message'>
          متن اعلان <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='message'
          control={control}
          rules={{ required: 'متن اعلان الزامی است', validate: v => !!v.trim() || 'متن اعلان الزامی است' }}
          render={({ field }) => <Input id='notif-message' type='textarea' rows={4} placeholder='متن پیام برای کاربر...' invalid={!!errors.message} {...field} />}
        />
        {errors.message && <FormFeedback>{errors.message.message}</FormFeedback>}
      </Col>
    </FormModal>
  )
}

export default SendNotificationModal
