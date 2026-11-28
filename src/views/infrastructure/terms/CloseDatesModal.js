import { useEffect, useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Alert, Button, Col, Form, FormFeedback, Input, Label, Modal, ModalBody, ModalHeader, Row, Spinner, Table } from 'reactstrap'
import { Calendar as CalendarIcon, Edit2, Plus, X } from 'react-feather'

import { DateInput, ErrorState, Loader } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDate, toInputDate } from '@src/utility/format'

const dateOnlyISO = value => {
  const day = toInputDate(value)
  return day ? `${day}T00:00:00.000Z` : undefined
}

const emptyForm = { startCloseDate: '', endCloseDate: '', closeReason: '' }

const extractCloseDates = payload => {
  if (!payload || typeof payload !== 'object') return null
  const candidates = ['termCloseDates', 'closeDates', 'termCloseDateDtos', 'closeDateDtos', 'termCloseDate', 'closeDate']
  for (const key of candidates) if (Array.isArray(payload[key])) return payload[key]
  const anyArray = Object.values(payload).find(v => Array.isArray(v) && v.some(i => i && (i.startCloseDate || i.closeReason)))
  return anyArray || null
}

const CloseDatesModal = ({ open, toggle, term }) => {
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const termId = term?.id

  const detail = useApi(() => (termId ? api.get(`/Term/${termId}`) : Promise.resolve(null)), [termId, open], { immediate: true })
  const detailMismatch = detail.data && detail.data.id && termId && String(detail.data.id) !== String(termId)
  const closeDates = useMemo(() => (detailMismatch ? null : extractCloseDates(detail.data)), [detail.data, detailMismatch])

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors }
  } = useForm({ defaultValues: emptyForm })

  useEffect(() => {
    if (open) {
      setEditingId(null)
      reset(emptyForm)
    }
  }, [open, termId])

  const startEdit = item => {
    setEditingId(item.id)
    reset({ startCloseDate: item.startCloseDate || '', endCloseDate: item.endCloseDate || '', closeReason: item.closeReason || '' })
  }

  const cancelEdit = () => {
    setEditingId(null)
    reset(emptyForm)
  }

  const onSubmit = async values => {
    setSaving(true)
    try {
      const body = { startCloseDate: dateOnlyISO(values.startCloseDate), endCloseDate: dateOnlyISO(values.endCloseDate), termId, closeReason: values.closeReason.trim() }
      const res = editingId ? await api.put('/Term/UpdateTermCloseDate', { ...body, id: editingId }) : await api.post('/Term/AddTermCloseDate', body)
      ensureSuccess(res)
      notifySuccess(res, editingId ? 'روز تعطیل ویرایش شد' : 'روز تعطیل ثبت شد')
      cancelEdit()
      detail.reload()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  const startValue = watch('startCloseDate')

  return (
    <Modal isOpen={open} toggle={toggle} className='modal-dialog-centered' size='lg'>
      <ModalHeader className='bg-transparent' toggle={toggle}></ModalHeader>
      <ModalBody className='px-sm-5 mx-50 pb-4'>
        <div className='text-center mb-2'>
          <h1 className='mb-1'>روزهای تعطیل ترم</h1>
          <p className='mb-25 fw-bolder'>{term?.termName || '—'}</p>
          {term ? (
            <small className='text-muted'>
              از {formatDate(term.startDate)} تا {formatDate(term.endDate)}
            </small>
          ) : null}
        </div>

        <h5 className='mb-1'>تعطیلی‌های ثبت‌شده</h5>
        {detail.loading ? (
          <Loader className='p-2' />
        ) : detail.error ? (
          <ErrorState text={detail.error} onRetry={detail.reload} />
        ) : closeDates && closeDates.length ? (
          <Table responsive size='sm' className='mb-2'>
            <thead>
              <tr>
                <th className='text-nowrap'>از تاریخ</th>
                <th className='text-nowrap'>تا تاریخ</th>
                <th>علت</th>
                <th style={{ width: 60 }}></th>
              </tr>
            </thead>
            <tbody>
              {closeDates.map((c, i) => (
                <tr key={c.id ?? i} className={editingId && editingId === c.id ? 'table-active' : ''}>
                  <td className='text-nowrap'>{formatDate(c.startCloseDate)}</td>
                  <td className='text-nowrap'>{formatDate(c.endCloseDate)}</td>
                  <td>{c.closeReason || '—'}</td>
                  <td className='text-end'>
                    {c.id !== undefined ? (
                      <Button size='sm' color='flat-primary' className='btn-icon' onClick={() => startEdit(c)} title='ویرایش'>
                        <Edit2 size={14} />
                      </Button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <Alert color='info' className='mb-2'>
            <div className='alert-body'>
              {closeDates ? 'برای این ترم هنوز روز تعطیلی ثبت نشده است.' : 'فهرست تعطیلی‌های ثبت‌شده از سرور دریافت نشد؛ تعطیلی جدید را می‌توانید از فرم زیر ثبت کنید.'}
            </div>
          </Alert>
        )}

        <div className='border rounded p-2'>
          <div className='d-flex align-items-center justify-content-between mb-1'>
            <h5 className='mb-0 d-flex align-items-center'>
              <CalendarIcon size={16} className='me-50' />
              {editingId ? 'ویرایش تعطیلی' : 'افزودن تعطیلی'}
            </h5>
            {editingId ? (
              <Button size='sm' color='flat-secondary' onClick={cancelEdit}>
                <X size={14} className='me-50' />
                انصراف از ویرایش
              </Button>
            ) : null}
          </div>
          <Form onSubmit={handleSubmit(onSubmit)}>
            <Row className='gy-1'>
              <Col md={6} xs={12}>
                <Label className='form-label'>
                  از تاریخ <span className='text-danger'>*</span>
                </Label>
                <Controller
                  name='startCloseDate'
                  control={control}
                  rules={{ required: 'تاریخ شروع الزامی است' }}
                  render={({ field }) => <DateInput value={field.value} onChange={field.onChange} invalid={!!errors.startCloseDate} />}
                />
                {errors.startCloseDate && <div className='invalid-feedback d-block'>{errors.startCloseDate.message}</div>}
              </Col>
              <Col md={6} xs={12}>
                <Label className='form-label'>
                  تا تاریخ <span className='text-danger'>*</span>
                </Label>
                <Controller
                  name='endCloseDate'
                  control={control}
                  rules={{
                    required: 'تاریخ پایان الزامی است',
                    validate: v => !startValue || !v || new Date(v) >= new Date(startValue) || 'تاریخ پایان باید بعد از تاریخ شروع باشد'
                  }}
                  render={({ field }) => (
                    <DateInput value={field.value} onChange={field.onChange} invalid={!!errors.endCloseDate} options={startValue ? { minDate: startValue } : {}} />
                  )}
                />
                {errors.endCloseDate && <div className='invalid-feedback d-block'>{errors.endCloseDate.message}</div>}
              </Col>
              <Col xs={12}>
                <Label className='form-label' for='closeReason'>
                  علت تعطیلی <span className='text-danger'>*</span>
                </Label>
                <Controller
                  name='closeReason'
                  control={control}
                  rules={{ required: 'علت تعطیلی الزامی است' }}
                  render={({ field }) => <Input id='closeReason' placeholder='مثلا: تعطیلات نوروز' invalid={!!errors.closeReason} {...field} />}
                />
                {errors.closeReason && <FormFeedback>{errors.closeReason.message}</FormFeedback>}
              </Col>
              <Col xs={12} className='text-end'>
                <Button type='submit' color='primary' disabled={saving || !termId}>
                  {saving ? <Spinner size='sm' className='me-50' /> : editingId ? <Edit2 size={14} className='me-50' /> : <Plus size={14} className='me-50' />}
                  {editingId ? 'ذخیره تغییرات' : 'ثبت تعطیلی'}
                </Button>
              </Col>
            </Row>
          </Form>
        </div>
      </ModalBody>
    </Modal>
  )
}

export default CloseDatesModal
