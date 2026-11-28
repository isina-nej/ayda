import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Button, Col, FormFeedback, Input, Label, Modal, ModalBody, ModalHeader, Table } from 'reactstrap'
import { BookOpen, Eye, Plus } from 'react-feather'

import { DetailItem, EmptyState, ErrorState, FormModal, Loader } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDateTime, formatNumber } from '@src/utility/format'

const hwTitle = h => h.hwTitle || h.title || h.homeWorkTitle || h.homeworkTitle || 'بدون عنوان'
const hwDescribe = h => h.hwDescribe || h.describe || h.description || h.homeWorkDescribe || ''
const hwDate = h => h.insertDate || h.inserDate || h.createdAt || h.date

const HomeworkDetailModal = ({ item, toggle }) => (
  <Modal isOpen={!!item} toggle={toggle} className='modal-dialog-centered' size='md'>
    <ModalHeader toggle={toggle}>جزئیات تکلیف</ModalHeader>
    <ModalBody className='pb-3'>
      {item ? (
        <ul className='list-unstyled mb-0'>
          <DetailItem label='عنوان'>{hwTitle(item)}</DetailItem>
          <DetailItem label='تاریخ ثبت'>{hwDate(item) ? formatDateTime(hwDate(item)) : '—'}</DetailItem>
          <li className='mt-1'>
            <span className='fw-bolder d-block mb-50'>توضیحات:</span>
            {hwDescribe(item) ? <p className='mb-0' style={{ whiteSpace: 'pre-wrap', lineHeight: 2 }}>{hwDescribe(item)}</p> : <span className='text-muted'>—</span>}
          </li>
        </ul>
      ) : null}
    </ModalBody>
  </Modal>
)

const SessionHomework = ({ sessionId }) => {
  const { data, loading, error, reload } = useApi(
    () => (sessionId ? api.get('/Session/GetSessionHomeWork', { params: { SessionId: sessionId } }) : Promise.resolve({ data: [], status: 200 })),
    [sessionId],
    { initialData: [], select: d => unwrapList(d) }
  )
  const [addOpen, setAddOpen] = useState(false)
  const [detail, setDetail] = useState(null)
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: { hwTitle: '', hwDescribe: '' } })

  const list = data || []

  const openAdd = () => {
    reset({ hwTitle: '', hwDescribe: '' })
    setAddOpen(true)
  }

  const onSubmit = async values => {
    setSaving(true)
    try {
      const res = ensureSuccess(await api.post('/Session/AddSessionHomeWork', { sessionId, hwTitle: values.hwTitle, hwDescribe: values.hwDescribe }))
      notifySuccess(res, 'تکلیف جلسه ثبت شد')
      setAddOpen(false)
      reload()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  if (sessionId === undefined) {
    return <EmptyState text='شناسه جلسه در دسترس نیست؛ امکان مدیریت تکالیف وجود ندارد.' />
  }

  return (
    <div>
      <div className='d-flex justify-content-between align-items-center mb-1'>
        <h6 className='fw-bolder mb-0'>تکالیف جلسه</h6>
        <Button size='sm' color='primary' onClick={openAdd}>
          <Plus size={14} className='me-25' />
          تعریف تکلیف
        </Button>
      </div>

      {loading ? (
        <Loader className='py-3' />
      ) : error ? (
        <ErrorState text={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <EmptyState text='برای این جلسه تکلیفی تعریف نشده است.' icon={BookOpen} />
      ) : (
        <div className='table-responsive'>
          <Table className='mb-0' borderless>
            <thead className='table-light'>
              <tr>
                <th style={{ width: 48 }}>#</th>
                <th>عنوان تکلیف</th>
                <th className='text-nowrap'>تاریخ ثبت</th>
                <th style={{ width: 70 }} className='text-center'>عملیات</th>
              </tr>
            </thead>
            <tbody>
              {list.map((h, i) => (
                <tr key={h.id ?? h.hwId ?? i}>
                  <td className='text-muted'>{formatNumber(i + 1)}</td>
                  <td>
                    <span className='fw-bolder d-block text-truncate' style={{ maxWidth: 260 }} title={hwTitle(h)}>
                      {hwTitle(h)}
                    </span>
                    {hwDescribe(h) ? (
                      <small className='text-muted d-block text-truncate' style={{ maxWidth: 260 }} title={hwDescribe(h)}>
                        {hwDescribe(h)}
                      </small>
                    ) : null}
                  </td>
                  <td className='text-nowrap'>{hwDate(h) ? formatDateTime(hwDate(h)) : '—'}</td>
                  <td className='text-center'>
                    <Button size='sm' color='flat-primary' className='btn-icon' title='مشاهده جزئیات' onClick={() => setDetail(h)}>
                      <Eye size={16} />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}

      <FormModal
        isOpen={addOpen}
        toggle={() => setAddOpen(false)}
        title='تعریف تکلیف جلسه'
        subtitle='عنوان و شرح تکلیف را وارد کنید'
        onSubmit={handleSubmit(onSubmit)}
        loading={saving}
        submitText='ثبت تکلیف'
      >
        <Col xs={12}>
          <Label className='form-label' for='hwTitle'>
            عنوان تکلیف <span className='text-danger'>*</span>
          </Label>
          <Controller
            name='hwTitle'
            control={control}
            rules={{ required: 'عنوان تکلیف الزامی است' }}
            render={({ field }) => <Input id='hwTitle' invalid={!!errors.hwTitle} placeholder='مثلاً تمرین سری اول' {...field} />}
          />
          {errors.hwTitle ? <FormFeedback>{errors.hwTitle.message}</FormFeedback> : null}
        </Col>
        <Col xs={12}>
          <Label className='form-label' for='hwDescribe'>
            توضیحات
          </Label>
          <Controller name='hwDescribe' control={control} render={({ field }) => <Input id='hwDescribe' type='textarea' rows={4} placeholder='شرح تکلیف...' {...field} />} />
        </Col>
      </FormModal>

      <HomeworkDetailModal item={detail} toggle={() => setDetail(null)} />
    </div>
  )
}

export default SessionHomework
