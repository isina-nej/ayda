import { Fragment, useEffect, useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Button, Col, FormFeedback, Input, Label } from 'reactstrap'
import { Edit, Grid, Plus } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import { DataTableCard, EmptyState, ErrorState, FormModal, RowActions, SelectInput } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatNumber } from '@src/utility/format'

const emptyForm = { classRoomName: '', capacity: 20, buildingId: '' }

const buildingNameOf = r => r.building?.buildingName || r.buildingName || '—'

const ClassRoomFormModal = ({ open, toggle, editing, onSaved, buildingOptions, buildingsLoading }) => {
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: emptyForm })

  useEffect(() => {
    if (open) {
      reset(
        editing ? { classRoomName: editing.classRoomName || '', capacity: editing.capacity ?? 0, buildingId: editing.buildingId || editing.building?.id || '' } : emptyForm
      )
    }
  }, [open, editing])

  const onSubmit = async values => {
    setSaving(true)
    try {
      const body = { classRoomName: values.classRoomName.trim(), capacity: Number(values.capacity), buildingId: values.buildingId }
      const res = editing ? await api.put('/ClassRoom', { ...body, id: editing.id }) : await api.post('/ClassRoom', body)
      ensureSuccess(res)
      notifySuccess(res, editing ? 'کلاس ویرایش شد' : 'کلاس افزوده شد')
      toggle()
      onSaved()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormModal isOpen={open} toggle={toggle} title={editing ? 'ویرایش کلاس' : 'افزودن کلاس'} onSubmit={handleSubmit(onSubmit)} loading={saving}>
      <Col md={8} xs={12}>
        <Label className='form-label' for='classRoomName'>
          نام کلاس <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='classRoomName'
          control={control}
          rules={{ required: 'نام کلاس الزامی است' }}
          render={({ field }) => <Input id='classRoomName' invalid={!!errors.classRoomName} {...field} />}
        />
        {errors.classRoomName && <FormFeedback>{errors.classRoomName.message}</FormFeedback>}
      </Col>
      <Col md={4} xs={12}>
        <Label className='form-label' for='capacity'>
          ظرفیت <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='capacity'
          control={control}
          rules={{ required: 'ظرفیت الزامی است', min: { value: 1, message: 'ظرفیت باید حداقل ۱ باشد' } }}
          render={({ field }) => <Input id='capacity' type='number' min={1} invalid={!!errors.capacity} {...field} />}
        />
        {errors.capacity && <FormFeedback>{errors.capacity.message}</FormFeedback>}
      </Col>
      <Col xs={12}>
        <Label className='form-label'>
          ساختمان <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='buildingId'
          control={control}
          rules={{ required: 'ساختمان را انتخاب کنید' }}
          render={({ field }) => (
            <SelectInput options={buildingOptions} value={field.value} onChange={v => field.onChange(v || '')} isLoading={buildingsLoading} invalid={!!errors.buildingId} />
          )}
        />
        {errors.buildingId && <div className='invalid-feedback d-block'>{errors.buildingId.message}</div>}
      </Col>
    </FormModal>
  )
}

const ClassRooms = () => {
  const { data, loading, error, reload } = useApi(() => api.get('/ClassRoom'), [], { initialData: [], select: d => unwrapList(d) })
  const buildings = useApi(() => api.get('/Building'), [], { initialData: [], select: d => unwrapList(d) })
  const [modal, setModal] = useState({ open: false, editing: null })

  const buildingOptions = useMemo(
    () => (buildings.data || []).map(b => ({ value: b.id, label: `${b.buildingName}${b.active === false ? ' (غیرفعال)' : ''}` })),
    [buildings.data]
  )

  const columns = [
    {
      name: 'نام کلاس',
      selector: r => r.classRoomName,
      sortable: true,
      minWidth: '220px',
      grow: 2,
      cell: r => (
        <span className='fw-bolder py-50' title={r.classRoomName}>
          {r.classRoomName || '—'}
        </span>
      )
    },
    { name: 'ظرفیت', selector: r => r.capacity ?? 0, sortable: true, minWidth: '110px', cell: r => <span className='text-nowrap'>{formatNumber(r.capacity)} نفر</span> },
    {
      name: 'ساختمان',
      selector: buildingNameOf,
      sortable: true,
      minWidth: '180px',
      cell: r => (
        <span className='py-50' title={buildingNameOf(r)}>
          {buildingNameOf(r)}
        </span>
      )
    },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: r => <RowActions items={[{ label: 'ویرایش', icon: Edit, onClick: () => setModal({ open: true, editing: r }) }]} />
    }
  ]

  return (
    <Fragment>
      <Breadcrumbs title='کلاس‌ها' data={[{ title: 'زیرساخت آموزشی' }, { title: 'کلاس‌ها' }]} />
      <DataTableCard
        columns={columns}
        data={data}
        loading={loading}
        searchKeys={['classRoomName', buildingNameOf]}
        exportName='classrooms'
        noDataComponent={error ? <ErrorState text={error} onRetry={reload} /> : <EmptyState icon={Grid} text='هنوز کلاسی ثبت نشده است' />}
        actions={
          <Button color='primary' onClick={() => setModal({ open: true, editing: null })}>
            <Plus size={14} className='me-50' />
            افزودن کلاس
          </Button>
        }
      />
      <ClassRoomFormModal
        open={modal.open}
        toggle={() => setModal(m => ({ ...m, open: false }))}
        editing={modal.editing}
        onSaved={reload}
        buildingOptions={buildingOptions}
        buildingsLoading={buildings.loading}
      />
    </Fragment>
  )
}

export default ClassRooms
