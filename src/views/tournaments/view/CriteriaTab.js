import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Badge, Button, Col, FormFeedback, Input, Label } from 'reactstrap'
import { Edit, Plus, Trash2 } from 'react-feather'

import { DataTableCard, FormModal, RowActions, confirmDelete } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDate, formatNumber } from '@src/utility/format'

import { createdAtOf, entityId, nameOf } from '../shared'

const emptyForm = { name: '', min: 0, max: 10 }

const CriterionModal = ({ open, toggle, editing, tournamentId, onSaved }) => {
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    getValues,
    formState: { errors }
  } = useForm({ defaultValues: emptyForm })

  useEffect(() => {
    if (open) reset(editing ? { name: nameOf(editing), min: editing.min ?? 0, max: editing.max ?? 10 } : emptyForm)
  }, [open, editing])

  const onSubmit = async values => {
    setSaving(true)
    try {
      const body = { name: values.name.trim(), tournamentId, min: Number(values.min), max: Number(values.max) }
      const res = editing ? await api.put('/v2/tournament/admin/scoreCriterion/update', { ...body, id: entityId(editing) }) : await api.post('/v2/tournament/admin/scoreCriterion/create', body)
      ensureSuccess(res)
      notifySuccess(res, editing ? 'معیار ویرایش شد' : 'معیار افزوده شد')
      toggle()
      onSaved()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormModal isOpen={open} toggle={toggle} title={editing ? 'ویرایش معیار امتیاز' : 'افزودن معیار امتیاز'} onSubmit={handleSubmit(onSubmit)} loading={saving}>
      <Col xs={12}>
        <Label className='form-label' for='critName'>
          عنوان معیار
        </Label>
        <Controller
          name='name'
          control={control}
          rules={{ required: 'عنوان معیار الزامی است', validate: v => !!String(v).trim() || 'عنوان معیار الزامی است' }}
          render={({ field }) => <Input id='critName' placeholder='مثلاً تمیزی کد' invalid={!!errors.name} {...field} />}
        />
        {errors.name && <FormFeedback>{errors.name.message}</FormFeedback>}
      </Col>
      <Col md={6} xs={12}>
        <Label className='form-label' for='critMin'>
          حداقل نمره
        </Label>
        <Controller
          name='min'
          control={control}
          rules={{ required: 'الزامی', validate: v => !isNaN(Number(v)) || 'عدد نامعتبر' }}
          render={({ field }) => <Input id='critMin' type='number' invalid={!!errors.min} {...field} />}
        />
        {errors.min && <FormFeedback>{errors.min.message}</FormFeedback>}
      </Col>
      <Col md={6} xs={12}>
        <Label className='form-label' for='critMax'>
          حداکثر نمره
        </Label>
        <Controller
          name='max'
          control={control}
          rules={{
            required: 'الزامی',
            validate: v => (isNaN(Number(v)) ? 'عدد نامعتبر' : Number(v) > Number(getValues('min')) || 'حداکثر باید از حداقل بیشتر باشد')
          }}
          render={({ field }) => <Input id='critMax' type='number' invalid={!!errors.max} {...field} />}
        />
        {errors.max && <FormFeedback>{errors.max.message}</FormFeedback>}
      </Col>
    </FormModal>
  )
}

const CriteriaTab = ({ tournamentId }) => {
  const { data, loading, reload } = useApi(() => api.get(`/v2/tournament/admin/scoreCriterion/all/${tournamentId}`), [tournamentId], {
    initialData: [],
    select: d => unwrapList(d)
  })
  const [modal, setModal] = useState({ open: false, editing: null })

  const remove = async row => {
    if (!(await confirmDelete(`معیار «${nameOf(row)}»`))) return
    try {
      const res = ensureSuccess(await api.delete(`/v2/tournament/admin/scoreCriterion/del/${entityId(row)}`))
      notifySuccess(res, 'معیار حذف شد')
      reload()
    } catch (e) {
      notifyError(e)
    }
  }

  const columns = [
    { name: 'عنوان معیار', minWidth: '240px', selector: r => nameOf(r), sortable: true, wrap: true, cell: r => <span className='fw-bolder py-50'>{nameOf(r) || '—'}</span> },
    {
      name: 'بازه نمره',
      width: '140px',
      selector: r => r.max,
      sortable: true,
      cell: r => (
        <Badge color='light-primary' pill className='text-nowrap'>
          {formatNumber(r.min, '—')} تا {formatNumber(r.max, '—')}
        </Badge>
      )
    },
    { name: 'تاریخ ایجاد', width: '150px', selector: r => formatDate(createdAtOf(r)), cell: r => <span className='text-nowrap'>{formatDate(createdAtOf(r))}</span> },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: r => (
        <RowActions
          items={[
            { label: 'ویرایش', icon: Edit, onClick: () => setModal({ open: true, editing: r }) },
            { label: 'حذف', icon: Trash2, color: 'danger', onClick: () => remove(r) }
          ]}
        />
      )
    }
  ]

  return (
    <>
      <DataTableCard
        title='معیارهای امتیازدهی'
        headerRight={<Badge color='light-primary' pill>{formatNumber(data.length)} معیار</Badge>}
        columns={columns}
        data={data}
        loading={loading}
        searchKeys={[r => nameOf(r)]}
        exportName='score-criteria'
        noDataText='هنوز معیاری تعریف نشده است؛ برای امتیازدهی داوران ابتدا معیارها را اضافه کنید.'
        actions={
          <Button color='primary' onClick={() => setModal({ open: true, editing: null })}>
            <Plus size={14} className='me-50' />
            افزودن معیار
          </Button>
        }
      />
      <CriterionModal
        open={modal.open}
        toggle={() => setModal(m => ({ ...m, open: !m.open }))}
        editing={modal.editing}
        tournamentId={tournamentId}
        onSaved={reload}
      />
    </>
  )
}

export default CriteriaTab
