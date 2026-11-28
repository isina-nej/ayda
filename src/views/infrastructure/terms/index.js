import { Fragment, useEffect, useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Button, Col, FormFeedback, FormText, Input, Label } from 'reactstrap'
import { Calendar, Edit, Layers, Plus } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import { DataTableCard, DateInput, EmptyState, ErrorState, FormModal, RowActions, SelectInput, StatusBadge } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDate, formatNumber, toInputDate } from '@src/utility/format'

import CloseDatesModal from './CloseDatesModal'

const dateOnlyISO = value => {
  const day = toInputDate(value)
  return day ? `${day}T00:00:00.000Z` : undefined
}

const emptyForm = { termName: '', departmentId: '', startDate: '', endDate: '', expire: false }

const termDays = r => {
  const s = new Date(r.startDate)
  const e = new Date(r.endDate)
  if (isNaN(s) || isNaN(e)) return null
  return Math.max(0, Math.round((e - s) / 86400000))
}

const TermFormModal = ({ open, toggle, editing, onSaved, departmentOptions, departmentsLoading }) => {
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors }
  } = useForm({ defaultValues: emptyForm })

  useEffect(() => {
    if (open) {
      reset(
        editing ? {
              termName: editing.termName || '',
              departmentId: editing.departmentId ?? editing.department?.id ?? '',
              startDate: editing.startDate || '',
              endDate: editing.endDate || '',
              expire: !!editing.expire
            } : emptyForm
      )
    }
  }, [open, editing])

  const onSubmit = async values => {
    setSaving(true)
    try {
      const body = { termName: values.termName.trim(), departmentId: values.departmentId, startDate: dateOnlyISO(values.startDate), endDate: dateOnlyISO(values.endDate) }
      const res = editing ? await api.put('/Term', { ...body, id: editing.id, expire: !!values.expire }) : await api.post('/Term', body)
      ensureSuccess(res)
      notifySuccess(res, editing ? 'ترم ویرایش شد' : 'ترم افزوده شد')
      toggle()
      onSaved()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  const startValue = watch('startDate')
  const missingDepartment = editing && (editing.departmentId === undefined || editing.departmentId === null)

  return (
    <FormModal isOpen={open} toggle={toggle} title={editing ? 'ویرایش ترم' : 'افزودن ترم'} onSubmit={handleSubmit(onSubmit)} loading={saving}>
      <Col xs={12}>
        <Label className='form-label' for='termName'>
          نام ترم <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='termName'
          control={control}
          rules={{ required: 'نام ترم الزامی است' }}
          render={({ field }) => <Input id='termName' placeholder='مثلا: ترم پاییز ۱۴۰۵' invalid={!!errors.termName} {...field} />}
        />
        {errors.termName && <FormFeedback>{errors.termName.message}</FormFeedback>}
      </Col>
      <Col xs={12}>
        <Label className='form-label'>
          دپارتمان <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='departmentId'
          control={control}
          rules={{ validate: v => (v !== '' && v !== null && v !== undefined) || 'دپارتمان را انتخاب کنید' }}
          render={({ field }) => (
            <SelectInput
              options={departmentOptions}
              value={field.value}
              onChange={v => field.onChange(v ?? '')}
              isLoading={departmentsLoading}
              invalid={!!errors.departmentId}
            />
          )}
        />
        {errors.departmentId && <div className='invalid-feedback d-block'>{errors.departmentId.message}</div>}
        {missingDepartment ? <FormText>دپارتمان ترم در فهرست ترم‌ها برگردانده نمی‌شود؛ لطفا دوباره انتخاب کنید.</FormText> : null}
      </Col>
      <Col md={6} xs={12}>
        <Label className='form-label'>
          تاریخ شروع <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='startDate'
          control={control}
          rules={{ required: 'تاریخ شروع الزامی است' }}
          render={({ field }) => <DateInput value={field.value} onChange={field.onChange} invalid={!!errors.startDate} />}
        />
        {errors.startDate && <div className='invalid-feedback d-block'>{errors.startDate.message}</div>}
      </Col>
      <Col md={6} xs={12}>
        <Label className='form-label'>
          تاریخ پایان <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='endDate'
          control={control}
          rules={{
            required: 'تاریخ پایان الزامی است',
            validate: v => !startValue || !v || new Date(v) > new Date(startValue) || 'تاریخ پایان باید بعد از تاریخ شروع باشد'
          }}
          render={({ field }) => (
            <DateInput value={field.value} onChange={field.onChange} invalid={!!errors.endDate} options={startValue ? { minDate: startValue } : {}} />
          )}
        />
        {errors.endDate && <div className='invalid-feedback d-block'>{errors.endDate.message}</div>}
      </Col>
      {editing ? (
        <Col xs={12}>
          <div className='form-switch form-check-danger'>
            <Controller
              name='expire'
              control={control}
              render={({ field }) => <Input type='switch' id='expire' checked={!!field.value} onChange={e => field.onChange(e.target.checked)} />}
            />
            <Label className='form-check-label ms-50' for='expire'>
              ترم منقضی شده است
            </Label>
          </div>
        </Col>
      ) : null}
    </FormModal>
  )
}

const Terms = () => {
  const { data, loading, error, reload } = useApi(() => api.get('/Term'), [], { initialData: [], select: d => unwrapList(d) })
  const departments = useApi(() => api.get('/Department'), [], { initialData: [], select: d => unwrapList(d) })
  const [modal, setModal] = useState({ open: false, editing: null })
  const [closeModal, setCloseModal] = useState({ open: false, term: null })

  const departmentOptions = useMemo(
    () => (departments.data || []).map(d => ({ value: d.id, label: d.depName || d.name || `دپارتمان ${d.id}` })),
    [departments.data]
  )

  const columns = [
    {
      name: 'نام ترم',
      selector: r => r.termName,
      sortable: true,
      minWidth: '220px',
      grow: 2,
      cell: r => (
        <span className='fw-bolder py-50' title={r.termName}>
          {r.termName || '—'}
        </span>
      )
    },
    { name: 'تاریخ شروع', selector: r => r.startDate, sortable: true, minWidth: '130px', cell: r => <span className='text-nowrap'>{formatDate(r.startDate)}</span> },
    { name: 'تاریخ پایان', selector: r => r.endDate, sortable: true, minWidth: '130px', cell: r => <span className='text-nowrap'>{formatDate(r.endDate)}</span> },
    {
      name: 'مدت',
      selector: r => termDays(r) ?? '',
      sortable: true,
      minWidth: '100px',
      cell: r => <span className='text-nowrap'>{termDays(r) === null ? '—' : `${formatNumber(termDays(r))} روز`}</span>
    },
    {
      name: 'وضعیت',
      selector: r => (r.expire ? 'منقضی' : 'جاری'),
      sortable: true,
      minWidth: '100px',
      cell: r => <StatusBadge active={!r.expire} trueText='جاری' falseText='منقضی' falseColor='light-secondary' />
    },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: r => (
        <RowActions
          items={[
            { label: 'ویرایش', icon: Edit, onClick: () => setModal({ open: true, editing: r }) },
            { label: 'روزهای تعطیل', icon: Calendar, onClick: () => setCloseModal({ open: true, term: r }) }
          ]}
        />
      )
    }
  ]

  return (
    <Fragment>
      <Breadcrumbs title='ترم‌ها' data={[{ title: 'زیرساخت آموزشی' }, { title: 'ترم‌ها' }]} />
      <DataTableCard
        columns={columns}
        data={data}
        loading={loading}
        searchKeys={['termName']}
        exportName='terms'
        noDataComponent={error ? <ErrorState text={error} onRetry={reload} /> : <EmptyState icon={Layers} text='هنوز ترمی ثبت نشده است' />}
        actions={
          <Button color='primary' onClick={() => setModal({ open: true, editing: null })}>
            <Plus size={14} className='me-50' />
            افزودن ترم
          </Button>
        }
      />
      <TermFormModal
        open={modal.open}
        toggle={() => setModal(m => ({ ...m, open: false }))}
        editing={modal.editing}
        onSaved={reload}
        departmentOptions={departmentOptions}
        departmentsLoading={departments.loading}
      />
      <CloseDatesModal open={closeModal.open} toggle={() => setCloseModal(m => ({ ...m, open: false }))} term={closeModal.term} />
    </Fragment>
  )
}

export default Terms
