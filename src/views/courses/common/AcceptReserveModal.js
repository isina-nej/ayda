import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Col, FormFeedback, Label, Spinner } from 'reactstrap'

import { FormModal, SelectInput } from '@src/components'
import api, { ensureSuccess, getErrorMessage, notifyError, notifySuccess } from '@src/services/api'
import { formatNumber } from '@src/utility/format'
import { fetchCourseGroups } from './utils'

const AcceptReserveModal = ({ open, toggle, reserve, teacherId, onSaved }) => {
  const [groups, setGroups] = useState([])
  const [loadingGroups, setLoadingGroups] = useState(false)
  const [loadError, setLoadError] = useState(null)
  const [groupId, setGroupId] = useState(null)
  const [touched, setTouched] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open || !reserve?._courseId) return
    let alive = true
    setGroupId(null)
    setTouched(false)
    setLoadError(null)
    setLoadingGroups(true)
    fetchCourseGroups(reserve._courseId, teacherId)
      .then(list => {
        if (!alive) return
        setGroups(list)
        if (list.length === 1) setGroupId(list[0]._id)
      })
      .catch(e => alive && setLoadError(getErrorMessage(e)))
      .finally(() => alive && setLoadingGroups(false))
    return () => {
      alive = false
    }
  }, [open, reserve, teacherId])

  const onSubmit = async e => {
    e.preventDefault()
    setTouched(true)
    if (!groupId) return
    setSaving(true)
    try {
      const res = ensureSuccess(
        await api.post('/CourseReserve/SendReserveToCourse', {
          courseId: reserve._courseId,
          courseGroupId: groupId,
          studentId: reserve._studentId
        })
      )
      notifySuccess(res, 'رزرو تایید شد و دانشجو به دوره اضافه شد')
      toggle()
      if (onSaved) onSaved()
    } catch (err) {
      notifyError(err)
    } finally {
      setSaving(false)
    }
  }

  const options = groups.map(g => ({
    value: g._id,
    label: `${g._name}${g._capacity !== undefined ? ` (ظرفیت ${formatNumber(g._capacity)})` : ''}`
  }))

  return (
    <FormModal
      isOpen={open}
      toggle={toggle}
      title='تایید رزرو'
      subtitle={reserve ? `${reserve._studentName} – ${reserve._courseName}` : ''}
      onSubmit={onSubmit}
      loading={saving}
      submitText='تایید و افزودن به دوره'
    >
      <Col xs={12}>
        <Label className='form-label'>گروه دوره</Label>
        {loadingGroups ? (
          <div className='py-1'>
            <Spinner size='sm' color='primary' className='me-50' />
            در حال دریافت گروه‌ها...
          </div>
        ) : (
          <SelectInput options={options} value={groupId} onChange={setGroupId} invalid={touched && !groupId} placeholder='یک گروه انتخاب کنید' />
        )}
        {touched && !groupId && <FormFeedback className='d-block'>انتخاب گروه الزامی است</FormFeedback>}
        {loadError && <FormFeedback className='d-block'>{loadError}</FormFeedback>}
        {!loadingGroups && !loadError && !groups.length && (
          <Alert color='warning' className='mt-1'>
            <div className='alert-body'>
              این دوره هنوز گروهی ندارد. ابتدا از بخش <Link to='/course-groups'>گروه‌های دوره</Link> یک گروه بسازید.
            </div>
          </Alert>
        )}
      </Col>
    </FormModal>
  )
}

export default AcceptReserveModal
