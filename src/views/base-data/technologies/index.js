import { Fragment, useEffect, useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Button, Col, FormFeedback, FormText, Input, Label } from 'reactstrap'
import { Cpu, Edit, Plus } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import { DataTableCard, EmptyState, EntityAvatar, ErrorState, FormModal, RowActions, SelectInput } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, resolveImage, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'

const emptyForm = { techName: '', parentId: '', describe: '', iconAddress: '' }

const TechnologyFormModal = ({ open, toggle, editing, onSaved, technologies }) => {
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
        editing
          ? {
              techName: editing.techName || '',
              parentId: editing.parentId ?? '',
              describe: editing.describe || '',
              iconAddress: resolveImage(editing.iconAddress) ? editing.iconAddress : ''
            }
          : emptyForm
      )
    }
  }, [open, editing])

  const parentOptions = useMemo(
    () => [{ value: '', label: 'بدون والد' }, ...technologies.filter(t => !editing || t.id !== editing.id).map(t => ({ value: t.id, label: t.techName }))],
    [technologies, editing]
  )

  const onSubmit = async values => {
    setSaving(true)
    try {
      const body = {
        techName: values.techName.trim(),
        parentId: values.parentId === '' ? null : values.parentId,
        describe: values.describe.trim(),
        iconAddress: values.iconAddress.trim()
      }
      const res = editing ? await api.put('/Technology', { ...body, id: editing.id }) : await api.post('/Technology', body)
      ensureSuccess(res)
      notifySuccess(res, editing ? 'تکنولوژی ویرایش شد' : 'تکنولوژی افزوده شد')
      toggle()
      onSaved()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  const iconValue = watch('iconAddress')
  const iconPreview = resolveImage(iconValue)

  return (
    <FormModal isOpen={open} toggle={toggle} title={editing ? 'ویرایش تکنولوژی' : 'افزودن تکنولوژی'} onSubmit={handleSubmit(onSubmit)} loading={saving}>
      <Col md={6} xs={12}>
        <Label className='form-label' for='techName'>
          نام تکنولوژی <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='techName'
          control={control}
          rules={{ required: 'نام تکنولوژی الزامی است' }}
          render={({ field }) => <Input id='techName' dir='auto' placeholder='React' invalid={!!errors.techName} {...field} />}
        />
        {errors.techName && <FormFeedback>{errors.techName.message}</FormFeedback>}
      </Col>
      <Col md={6} xs={12}>
        <Label className='form-label'>تکنولوژی والد</Label>
        <Controller
          name='parentId'
          control={control}
          render={({ field }) => <SelectInput options={parentOptions} value={field.value} onChange={v => field.onChange(v ?? '')} />}
        />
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
      <Col xs={12}>
        <Label className='form-label' for='iconAddress'>
          آدرس آیکون
        </Label>
        <div className='d-flex align-items-center gap-1'>
          <div className='border rounded d-flex align-items-center justify-content-center flex-shrink-0' style={{ width: 42, height: 42 }}>
            {iconPreview ? <img src={iconPreview} alt='' width={36} height={36} className='object-fit-cover rounded' /> : <Cpu size={18} className='text-muted' />}
          </div>
          <Controller
            name='iconAddress'
            control={control}
            render={({ field }) => <Input id='iconAddress' dir='ltr' placeholder='https://.../react.svg' {...field} />}
          />
        </div>
        <FormText>آدرس کامل تصویر یا مسیر فایل روی سرور</FormText>
      </Col>
    </FormModal>
  )
}

const Technologies = () => {
  const { data, loading, error, reload } = useApi(() => api.get('/Technology'), [], { initialData: [], select: d => unwrapList(d) })
  const [modal, setModal] = useState({ open: false, editing: null })

  const nameById = useMemo(() => Object.fromEntries((data || []).map(t => [String(t.id), t.techName])), [data])
  const parentName = r => (r.parentId !== undefined && r.parentId !== null && r.parentId !== '' ? nameById[String(r.parentId)] || '' : '')

  const columns = [
    {
      name: 'تکنولوژی',
      selector: r => r.techName,
      sortable: true,
      minWidth: '240px',
      maxWidth: '320px',
      cell: r => (
        <div className='d-flex align-items-center' style={{ minWidth: 0 }}>
          <EntityAvatar src={r.iconAddress} icon={Cpu} color='light-info' />
          <div className='d-flex flex-column' style={{ minWidth: 0 }}>
            <span className='fw-bolder py-50' dir='ltr' title={r.techName}>
              {r.techName || '—'}
            </span>
            {parentName(r) ? <small className='text-muted'>زیرمجموعه {parentName(r)}</small> : null}
          </div>
        </div>
      )
    },
    {
      name: 'توضیحات',
      selector: r => r.describe || '',
      minWidth: '320px',
      grow: 3,
      wrap: true,
      cell: r => <span className='text-muted py-50'>{r.describe || '—'}</span>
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
      <Breadcrumbs title='تکنولوژی‌ها' data={[{ title: 'اطلاعات پایه' }, { title: 'تکنولوژی‌ها' }]} />
      <DataTableCard
        columns={columns}
        data={data}
        loading={loading}
        searchKeys={['techName', 'describe']}
        exportName='technologies'
        noDataComponent={error ? <ErrorState text={error} onRetry={reload} /> : <EmptyState icon={Cpu} text='هنوز تکنولوژی‌ای ثبت نشده است' />}
        actions={
          <Button color='primary' onClick={() => setModal({ open: true, editing: null })}>
            <Plus size={14} className='me-50' />
            افزودن تکنولوژی
          </Button>
        }
      />
      <TechnologyFormModal
        open={modal.open}
        toggle={() => setModal(m => ({ ...m, open: false }))}
        editing={modal.editing}
        onSaved={reload}
        technologies={data || []}
      />
    </Fragment>
  )
}

export default Technologies
