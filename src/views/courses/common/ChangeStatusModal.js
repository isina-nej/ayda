import { useEffect, useState } from 'react'
import { Col, FormFeedback, Label } from 'reactstrap'

import { FormModal, SelectInput } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, toFormData } from '@src/services/api'

const ChangeStatusModal = ({ open, toggle, course, statusOptions = [], onSaved }) => {
  const [statusId, setStatusId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (open) {
      setStatusId(course?.statusId ?? null)
      setTouched(false)
    }
  }, [open, course?.id])

  const onSubmit = async e => {
    e.preventDefault()
    setTouched(true)
    if (!statusId) return
    setSaving(true)
    try {
      const res = ensureSuccess(await api.put('/Course/UpdateCourseStatus', toFormData({ CourseId: course.id, StatusId: statusId })))
      notifySuccess(res, 'وضعیت دوره تغییر کرد')
      toggle()
      if (onSaved) onSaved()
    } catch (err) {
      notifyError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormModal isOpen={open} toggle={toggle} title='تغییر وضعیت دوره' subtitle={course?.title} onSubmit={onSubmit} loading={saving}>
      <Col xs={12}>
        <Label className='form-label'>وضعیت جدید</Label>
        <SelectInput options={statusOptions} value={statusId} onChange={setStatusId} invalid={touched && !statusId} />
        {touched && !statusId && <FormFeedback className='d-block'>انتخاب وضعیت الزامی است</FormFeedback>}
      </Col>
    </FormModal>
  )
}

export default ChangeStatusModal
