import { Fragment, useEffect, useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Button, Col, FormFeedback, Input, Label } from 'reactstrap'
import { Briefcase, Edit, Plus } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import { DataTableCard, EmptyState, ErrorState, FormModal, RowActions, SelectInput } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'

const emptyForm = { depName: '', buildingId: '' }

export const depNameOf = r => r.depName || r.name || '—'
const buildingNameOf = r => r.buildingName || r.building?.buildingName || '—'

const DepartmentFormModal = ({ open, toggle, editing, onSaved, buildingOptions, buildingsLoading }) => {
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: emptyForm })

  useEffect(() => {
    if (open) reset(editing ? { depName: editing.depName || editing.name || '', buildingId: editing.buildingId || editing.building?.id || '' } : emptyForm)
  }, [open, editing])

  const onSubmit = async values => {
    setSaving(true)
    try {
      const body = { depName: values.depName.trim(), buildingId: values.buildingId }
      const res = editing ? await api.put('/Department', { ...body, id: editing.id }) : await api.post('/Department', body)
      ensureSuccess(res)
      notifySuccess(res, editing ? 'دپارتمان ویرایش شد' : 'دپارتمان افزوده شد')
      toggle()
      onSaved()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormModal isOpen={open} toggle={toggle} title={editing ? 'ویرایش دپارتمان' : 'افزودن دپارتمان'} onSubmit={handleSubmit(onSubmit)} loading={saving}>
      <Col xs={12}>
        <Label className='form-label' for='depName'>
          نام دپارتمان <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='depName'
          control={control}
          rules={{ required: 'نام دپارتمان الزامی است' }}
          render={({ field }) => <Input id='depName' invalid={!!errors.depName} {...field} />}
        />
        {errors.depName && <FormFeedback>{errors.depName.message}</FormFeedback>}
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

const Departments = () => {
  const { data, loading, error, reload } = useApi(() => api.get('/Department'), [], { initialData: [], select: d => unwrapList(d) })
  const buildings = useApi(() => api.get('/Building'), [], { initialData: [], select: d => unwrapList(d) })
  const [modal, setModal] = useState({ open: false, editing: null })

  const buildingOptions = useMemo(
    () => (buildings.data || []).map(b => ({ value: b.id, label: `${b.buildingName}${b.active === false ? ' (غیرفعال)' : ''}` })),
    [buildings.data]
  )

  const columns = [
    {
      name: 'نام دپارتمان',
      selector: depNameOf,
      sortable: true,
      minWidth: '240px',
      grow: 2,
      cell: r => (
        <span className='fw-bolder py-50' title={depNameOf(r)}>
          {depNameOf(r)}
        </span>
      )
    },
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
      <Breadcrumbs title='دپارتمان‌ها' data={[{ title: 'زیرساخت آموزشی' }, { title: 'دپارتمان‌ها' }]} />
      <DataTableCard
        columns={columns}
        data={data}
        loading={loading}
        searchKeys={[depNameOf, buildingNameOf]}
        exportName='departments'
        noDataComponent={error ? <ErrorState text={error} onRetry={reload} /> : <EmptyState icon={Briefcase} text='هنوز دپارتمانی ثبت نشده است' />}
        actions={
          <Button color='primary' onClick={() => setModal({ open: true, editing: null })}>
            <Plus size={14} className='me-50' />
            افزودن دپارتمان
          </Button>
        }
      />
      <DepartmentFormModal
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

export default Departments
