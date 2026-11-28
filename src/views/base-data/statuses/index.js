import { Fragment, useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Button, Col, FormFeedback, Input, Label } from 'reactstrap'
import { Edit, Flag, Plus } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import { DataTableCard, EmptyState, EntityAvatar, ErrorState, FormModal, RowActions } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatNumber } from '@src/utility/format'

const emptyForm = { statusName: '', describe: '', statusNumber: '' }

const StatusFormModal = ({ open, toggle, editing, onSaved }) => {
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: emptyForm })

  useEffect(() => {
    if (open) {
      reset(editing ? { statusName: editing.statusName || '', describe: editing.describe || '', statusNumber: editing.statusNumber ?? '' } : emptyForm)
    }
  }, [open, editing])

  const onSubmit = async values => {
    setSaving(true)
    try {
      const body = { statusName: values.statusName.trim(), describe: values.describe.trim(), statusNumber: Number(values.statusNumber) }
      const res = editing ? await api.put('/Status', { ...body, id: editing.id }) : await api.post('/Status', body)
      ensureSuccess(res)
      notifySuccess(res, editing ? 'وضعیت ویرایش شد' : 'وضعیت افزوده شد')
      toggle()
      onSaved()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormModal isOpen={open} toggle={toggle} title={editing ? 'ویرایش وضعیت دوره' : 'افزودن وضعیت دوره'} onSubmit={handleSubmit(onSubmit)} loading={saving}>
      <Col md={8} xs={12}>
        <Label className='form-label' for='statusName'>
          نام وضعیت <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='statusName'
          control={control}
          rules={{ required: 'نام وضعیت الزامی است' }}
          render={({ field }) => <Input id='statusName' placeholder='مثلا: در حال برگزاری' invalid={!!errors.statusName} {...field} />}
        />
        {errors.statusName && <FormFeedback>{errors.statusName.message}</FormFeedback>}
      </Col>
      <Col md={4} xs={12}>
        <Label className='form-label' for='statusNumber'>
          شماره وضعیت <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='statusNumber'
          control={control}
          rules={{ required: 'شماره الزامی است', min: { value: 0, message: 'عدد نامعتبر' } }}
          render={({ field }) => <Input id='statusNumber' type='number' min={0} invalid={!!errors.statusNumber} {...field} />}
        />
        {errors.statusNumber && <FormFeedback>{errors.statusNumber.message}</FormFeedback>}
      </Col>
      <Col xs={12}>
        <Label className='form-label' for='describe'>
          توضیحات <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='describe'
          control={control}
          rules={{ required: 'توضیحات الزامی است' }}
          render={({ field }) => <Input id='describe' type='textarea' rows={3} invalid={!!errors.describe} {...field} />}
        />
        {errors.describe && <FormFeedback>{errors.describe.message}</FormFeedback>}
      </Col>
    </FormModal>
  )
}

const hasValue = v => v !== undefined && v !== null && v !== ''

const CourseStatuses = () => {
  const { data, loading, error, reload } = useApi(() => api.get('/Status'), [], { initialData: [], select: d => unwrapList(d) })
  const [modal, setModal] = useState({ open: false, editing: null })

  const showDescribe = (data || []).some(r => hasValue(r.describe))

  const columns = [
    {
      name: 'نام وضعیت',
      selector: r => r.statusName,
      sortable: true,
      minWidth: '240px',
      grow: 2,
      cell: r => (
        <div className='d-flex align-items-center' style={{ minWidth: 0 }}>
          <EntityAvatar icon={Flag} />
          <div className='d-flex flex-column' style={{ minWidth: 0 }}>
            <span className='fw-bolder py-50' title={r.statusName}>
              {r.statusName || '—'}
            </span>
            {hasValue(r.statusNumber) ? <small className='text-muted'>شماره {formatNumber(r.statusNumber)}</small> : null}
          </div>
        </div>
      )
    },
    ...(showDescribe ? [{ name: 'توضیحات', selector: r => r.describe || '', minWidth: '280px', grow: 3, wrap: true, cell: r => <span className='text-muted py-50'>{r.describe || '—'}</span> }] : []),
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: r => <RowActions items={[{ label: 'ویرایش', icon: Edit, onClick: () => setModal({ open: true, editing: r }) }]} />
    }
  ]

  return (
    <Fragment>
      <Breadcrumbs title='وضعیت‌های دوره' data={[{ title: 'اطلاعات پایه' }, { title: 'وضعیت‌های دوره' }]} />
      <DataTableCard
        columns={columns}
        data={data}
        loading={loading}
        searchKeys={['statusName', 'describe']}
        exportName='course-statuses'
        noDataComponent={error ? <ErrorState text={error} onRetry={reload} /> : <EmptyState icon={Flag} text='هنوز وضعیتی برای دوره‌ها ثبت نشده است' />}
        actions={
          <Button color='primary' onClick={() => setModal({ open: true, editing: null })}>
            <Plus size={14} className='me-50' />
            افزودن وضعیت
          </Button>
        }
      />
      <StatusFormModal open={modal.open} toggle={() => setModal(m => ({ ...m, open: false }))} editing={modal.editing} onSaved={reload} />
    </Fragment>
  )
}

export default CourseStatuses
