import { Fragment, useEffect, useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Button, Col, FormFeedback, Input, Label, Modal, ModalBody, ModalHeader } from 'reactstrap'
import { Briefcase, Edit, Eye, Plus } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import { AvatarCell, DataTableCard, DateInput, EntityAvatar, ErrorState, FormModal, Loader, RowActions, SelectInput } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { describeToText, formatDate, formatDateTime } from '@src/utility/format'

import {
  Clamp,
  ToolbarSelect,
  assistCourseName,
  assistUserAvatar,
  assistUserName,
  assistanceLabel,
  detailObject,
  idOf,
  insertDateOf,
  workAssistanceId,
  workDate,
  workDescribe,
  workTitle
} from '../shared'

const emptyForm = { worktitle: '', workDescribe: '', assistanceId: null, workDate: '' }

const WorkFormModal = ({ open, toggle, editing, assistanceOptions, assistanceLoading, onSaved }) => {
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: emptyForm })

  useEffect(() => {
    if (!open) return
    reset(
      editing ? {
            worktitle: workTitle(editing) === 'بدون عنوان' ? '' : workTitle(editing),
            workDescribe: describeToText(workDescribe(editing)),
            assistanceId: workAssistanceId(editing) ?? null,
            workDate: workDate(editing) || ''
          } : { ...emptyForm, workDate: new Date().toISOString() }
    )
  }, [open, editing])

  const onSubmit = async values => {
    setSaving(true)
    try {
      const body = { worktitle: values.worktitle.trim(), workDescribe: values.workDescribe.trim(), assistanceId: values.assistanceId, workDate: values.workDate }
      const res = editing ? await api.put('/AssistanceWork', { ...body, id: idOf(editing) }) : await api.post('/AssistanceWork', body)
      ensureSuccess(res)
      notifySuccess(res, editing ? 'کار ویرایش شد' : 'کار ثبت شد')
      toggle()
      onSaved()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormModal isOpen={open} toggle={toggle} title={editing ? 'ویرایش کار دستیار' : 'افزودن کار دستیار'} onSubmit={handleSubmit(onSubmit)} loading={saving}>
      <Col xs={12}>
        <Label className='form-label' for='worktitle'>
          عنوان کار
        </Label>
        <Controller
          name='worktitle'
          control={control}
          rules={{ required: 'عنوان کار الزامی است', validate: v => !!String(v).trim() || 'عنوان کار الزامی است' }}
          render={({ field }) => <Input id='worktitle' placeholder='مثلاً رفع اشکال تمرین‌های هفته سوم' invalid={!!errors.worktitle} {...field} />}
        />
        {errors.worktitle && <FormFeedback>{errors.worktitle.message}</FormFeedback>}
      </Col>
      <Col md={6} xs={12}>
        <Label className='form-label'>دستیار و دوره</Label>
        <Controller
          name='assistanceId'
          control={control}
          rules={{ required: 'انتخاب دستیار الزامی است' }}
          render={({ field }) => (
            <SelectInput options={assistanceOptions} value={field.value} onChange={v => field.onChange(v)} isLoading={assistanceLoading} invalid={!!errors.assistanceId} />
          )}
        />
        {errors.assistanceId && <FormFeedback className='d-block'>{errors.assistanceId.message}</FormFeedback>}
      </Col>
      <Col md={6} xs={12}>
        <Label className='form-label'>تاریخ انجام</Label>
        <Controller
          name='workDate'
          control={control}
          rules={{ required: 'تاریخ الزامی است' }}
          render={({ field }) => <DateInput value={field.value} onChange={field.onChange} enableTime invalid={!!errors.workDate} />}
        />
        {errors.workDate && <FormFeedback className='d-block'>{errors.workDate.message}</FormFeedback>}
      </Col>
      <Col xs={12}>
        <Label className='form-label' for='workDescribe'>
          شرح کار
        </Label>
        <Controller
          name='workDescribe'
          control={control}
          rules={{ required: 'شرح کار الزامی است', validate: v => !!String(v).trim() || 'شرح کار الزامی است' }}
          render={({ field }) => <Input id='workDescribe' type='textarea' rows={4} placeholder='کاری که انجام شده را توضیح دهید...' invalid={!!errors.workDescribe} {...field} />}
        />
        {errors.workDescribe && <FormFeedback>{errors.workDescribe.message}</FormFeedback>}
      </Col>
    </FormModal>
  )
}

const WorkDetailModal = ({ row, toggle, assistanceName }) => {
  const id = idOf(row)
  const { data, loading, error, reload } = useApi(() => (id ? api.get(`/AssistanceWork/${id}`) : Promise.resolve({ data: null, status: 200 })), [id], {
    initialData: null
  })
  const info = { ...(row || {}), ...detailObject(data) }
  const rows = [
    { label: 'دستیار و دوره', value: assistanceName(info) },
    { label: 'تاریخ انجام', value: <span className='text-nowrap'>{formatDateTime(workDate(info))}</span> },
    { label: 'تاریخ ثبت', value: <span className='text-nowrap'>{formatDateTime(insertDateOf(info))}</span> }
  ]

  return (
    <Modal isOpen={!!row} toggle={toggle} className='modal-dialog-centered'>
      <ModalHeader className='bg-transparent' toggle={toggle}></ModalHeader>
      <ModalBody className='px-sm-4 mx-50 pb-4'>
        <div className='text-center mb-2'>
          <h1 className='mb-1'>جزئیات کار</h1>
          <p className='mb-0 text-break'>{workTitle(info)}</p>
        </div>
        {loading ? (
          <Loader />
        ) : error ? (
          <ErrorState text={error} onRetry={reload} />
        ) : (
          <Fragment>
            <ul className='list-unstyled mb-2'>
              {rows.map(r => (
                <li key={r.label} className='d-flex justify-content-between align-items-start gap-1 mb-75'>
                  <span className='text-muted text-nowrap'>{r.label}</span>
                  <span className='fw-bolder text-end'>{r.value}</span>
                </li>
              ))}
            </ul>
            <h6 className='fw-bolder'>شرح کار</h6>
            <p className='mb-0 text-break' style={{ whiteSpace: 'pre-wrap' }}>
              {describeToText(workDescribe(info)) || 'شرحی ثبت نشده است.'}
            </p>
          </Fragment>
        )}
      </ModalBody>
    </Modal>
  )
}

const AssistanceWorks = () => {
  const works = useApi(() => api.get('/AssistanceWork'), [], { initialData: [], select: d => unwrapList(d) })
  const assistances = useApi(() => api.get('/CourseAssistance'), [], { initialData: [], select: d => unwrapList(d) })
  const [modal, setModal] = useState({ open: false, editing: null })
  const [detail, setDetail] = useState(null)
  const [assistanceFilter, setAssistanceFilter] = useState(null)

  const assistanceOptions = useMemo(() => assistances.data.map(a => ({ value: idOf(a), label: assistanceLabel(a) })).filter(o => o.value !== undefined), [assistances.data])

  const assistanceById = useMemo(() => new Map(assistances.data.map(a => [String(idOf(a)), a])), [assistances.data])

  const assistanceOf = w => {
    const nested = w?.assistance || w?.courseAssistance
    if (nested && typeof nested === 'object') return nested
    return assistanceById.get(String(workAssistanceId(w))) || null
  }

  const assistanceName = w => {
    if (w?.assistanceName) return w.assistanceName
    const nested = w?.assistance || w?.courseAssistance
    if (nested && typeof nested === 'object') return assistanceLabel(nested)
    const opt = assistanceOptions.find(o => String(o.value) === String(workAssistanceId(w)))
    return opt?.label || (w?.courseName ? w.courseName : '—')
  }

  const rows = useMemo(
    () => (assistanceFilter ? works.data.filter(w => String(workAssistanceId(w)) === String(assistanceFilter)) : works.data),
    [works.data, assistanceFilter]
  )

  const columns = [
    {
      name: 'عنوان کار',
      minWidth: '280px',
      sortable: true,
      selector: w => workTitle(w),
      cell: w => (
        <div className='d-flex align-items-center py-50' style={{ minWidth: 0 }}>
          <EntityAvatar icon={Briefcase} className='me-1 flex-shrink-0' />
          <div className='d-flex flex-column' style={{ minWidth: 0 }}>
            <Clamp className='fw-bolder' title={workTitle(w)}>
              {workTitle(w)}
            </Clamp>
            {workDescribe(w) ? (
              <Clamp tag='small' className='text-muted' title={describeToText(workDescribe(w))}>
                {describeToText(workDescribe(w))}
              </Clamp>
            ) : (
              <small className='text-muted'>بدون شرح</small>
            )}
          </div>
        </div>
      )
    },
    {
      name: 'دستیار',
      minWidth: '220px',
      maxWidth: '320px',
      sortable: true,
      selector: w => assistanceName(w),
      cell: w => {
        const a = assistanceOf(w)
        if (!a) return <span className='text-muted'>{assistanceName(w)}</span>
        return <AvatarCell src={assistUserAvatar(a)} title={assistUserName(a) || 'دستیار'} subtitle={assistCourseName(a) || null} />
      }
    },
    { name: 'تاریخ انجام', width: '150px', sortable: true, selector: w => workDate(w) || '', cell: w => <span className='text-nowrap'>{formatDate(workDate(w))}</span> },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: w => (
        <RowActions
          items={[
            { label: 'مشاهده جزئیات', icon: Eye, onClick: () => setDetail(w) },
            { label: 'ویرایش', icon: Edit, onClick: () => setModal({ open: true, editing: w }) }
          ]}
        />
      )
    }
  ]

  return (
    <Fragment>
      <Breadcrumbs title='کارهای دستیاران' data={[{ title: 'دستیاران آموزشی' }, { title: 'کارهای دستیاران' }]} />
      <DataTableCard
        columns={columns}
        data={rows}
        loading={works.loading}
        searchKeys={[w => workTitle(w), w => describeToText(workDescribe(w)), w => assistanceName(w)]}
        searchPlaceholder='جستجوی کار...'
        exportName='assistance-works'
        noDataText={assistanceFilter ? 'برای این دستیار کاری ثبت نشده است' : 'هنوز کاری ثبت نشده است؛ با «افزودن کار» اولین مورد را ثبت کنید.'}
        actions={
          <Fragment>
            <ToolbarSelect
              options={assistanceOptions}
              value={assistanceFilter}
              onChange={v => setAssistanceFilter(v)}
              isClearable
              isLoading={assistances.loading}
              placeholder='همه دستیاران'
              aria-label='فیلتر دستیار'
            />
            <Button color='primary' className='text-nowrap' onClick={() => setModal({ open: true, editing: null })}>
              <Plus size={14} className='me-50' />
              افزودن کار
            </Button>
          </Fragment>
        }
      />
      <WorkFormModal
        open={modal.open}
        toggle={() => setModal(m => ({ ...m, open: !m.open }))}
        editing={modal.editing}
        assistanceOptions={assistanceOptions}
        assistanceLoading={assistances.loading}
        onSaved={works.reload}
      />
      <WorkDetailModal row={detail} toggle={() => setDetail(null)} assistanceName={assistanceName} />
    </Fragment>
  )
}

export default AssistanceWorks
