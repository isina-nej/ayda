import { Fragment, useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Button, Col, FormFeedback, Input, Label } from 'reactstrap'
import { Edit, Home, Plus, Power } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import { DataTableCard, EmptyState, ErrorState, FormModal, RowActions, StatusBadge, confirmAction } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatNumber } from '@src/utility/format'

const emptyForm = { buildingName: '', floor: 1, latitude: '', longitude: '' }

const round = v => {
  const n = Number(v)
  return isNaN(n) ? v : Number(n.toFixed(5))
}
const coords = r => (r.latitude && r.longitude ? `${round(r.latitude)}, ${round(r.longitude)}` : '')

const BuildingFormModal = ({ open, toggle, editing, onSaved }) => {
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: emptyForm })

  useEffect(() => {
    if (open) reset(editing ? { ...emptyForm, ...editing } : emptyForm)
  }, [open, editing])

  const onSubmit = async values => {
    setSaving(true)
    try {
      const body = { ...values, floor: Number(values.floor) }
      const res = editing ? await api.put('/Building', { ...body, id: editing.id, active: editing.active }) : await api.post('/Building', body)
      ensureSuccess(res)
      notifySuccess(res, editing ? 'ساختمان ویرایش شد' : 'ساختمان افزوده شد')
      toggle()
      onSaved()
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
      title={editing ? 'ویرایش ساختمان' : 'افزودن ساختمان'}
      onSubmit={handleSubmit(onSubmit)}
      loading={saving}
    >
      <Col md={8} xs={12}>
        <Label className='form-label' for='buildingName'>
          نام ساختمان <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='buildingName'
          control={control}
          rules={{ required: 'نام ساختمان الزامی است' }}
          render={({ field }) => <Input id='buildingName' invalid={!!errors.buildingName} {...field} />}
        />
        {errors.buildingName && <FormFeedback>{errors.buildingName.message}</FormFeedback>}
      </Col>
      <Col md={4} xs={12}>
        <Label className='form-label' for='floor'>
          تعداد طبقات <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='floor'
          control={control}
          rules={{ required: 'تعداد طبقات الزامی است', min: { value: 0, message: 'عدد نامعتبر است' } }}
          render={({ field }) => <Input id='floor' type='number' invalid={!!errors.floor} {...field} />}
        />
        {errors.floor && <FormFeedback>{errors.floor.message}</FormFeedback>}
      </Col>
      <Col md={6} xs={12}>
        <Label className='form-label' for='latitude'>
          عرض جغرافیایی
        </Label>
        <Controller name='latitude' control={control} render={({ field }) => <Input id='latitude' dir='ltr' placeholder='36.5659' {...field} />} />
      </Col>
      <Col md={6} xs={12}>
        <Label className='form-label' for='longitude'>
          طول جغرافیایی
        </Label>
        <Controller name='longitude' control={control} render={({ field }) => <Input id='longitude' dir='ltr' placeholder='53.0586' {...field} />} />
      </Col>
    </FormModal>
  )
}

const Buildings = () => {
  const { data, loading, error, reload } = useApi(() => api.get('/Building'), [], { initialData: [], select: d => unwrapList(d) })
  const [modal, setModal] = useState({ open: false, editing: null })

  const openCreate = () => setModal({ open: true, editing: null })
  const openEdit = row => setModal({ open: true, editing: row })
  const closeModal = () => setModal(m => ({ ...m, open: false }))

  const toggleActive = async row => {
    const ok = await confirmAction({ title: row.active ? 'غیرفعال‌سازی ساختمان' : 'فعال‌سازی ساختمان', text: row.buildingName })
    if (!ok) return
    try {
      const res = ensureSuccess(await api.put('/Building/Active', { id: row.id, active: !row.active }))
      notifySuccess(res, 'وضعیت ساختمان تغییر کرد')
      reload()
    } catch (e) {
      notifyError(e)
    }
  }

  const columns = [
    {
      name: 'نام ساختمان',
      selector: r => r.buildingName,
      sortable: true,
      minWidth: '220px',
      grow: 2,
      cell: r => (
        <span className='fw-bolder py-50' title={r.buildingName}>
          {r.buildingName || '—'}
        </span>
      )
    },
    { name: 'تعداد طبقات', selector: r => r.floor, sortable: true, minWidth: '120px', cell: r => <span className='text-nowrap'>{formatNumber(r.floor)} طبقه</span> },
    { name: 'موقعیت', selector: r => coords(r), minWidth: '180px', cell: r => <span className='ltr-text text-nowrap'>{coords(r) || '—'}</span> },
    { name: 'وضعیت', selector: r => (r.active ? 'فعال' : 'غیرفعال'), sortable: true, minWidth: '100px', cell: r => <StatusBadge active={r.active} /> },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: r => (
        <RowActions
          items={[
            { label: 'ویرایش', icon: Edit, onClick: () => openEdit(r) },
            { label: r.active ? 'غیرفعال‌سازی' : 'فعال‌سازی', icon: Power, color: r.active ? 'danger' : 'success', onClick: () => toggleActive(r) }
          ]}
        />
      )
    }
  ]

  return (
    <Fragment>
      <Breadcrumbs title='ساختمان‌ها' data={[{ title: 'زیرساخت آموزشی' }, { title: 'ساختمان‌ها' }]} />
      <DataTableCard
        columns={columns}
        data={data}
        loading={loading}
        searchKeys={['buildingName']}
        exportName='buildings'
        noDataComponent={error ? <ErrorState text={error} onRetry={reload} /> : <EmptyState icon={Home} text='هنوز ساختمانی ثبت نشده است' />}
        actions={
          <Button color='primary' onClick={openCreate}>
            <Plus size={14} className='me-50' />
            افزودن ساختمان
          </Button>
        }
      />
      <BuildingFormModal open={modal.open} toggle={closeModal} editing={modal.editing} onSaved={reload} />
    </Fragment>
  )
}

export default Buildings
