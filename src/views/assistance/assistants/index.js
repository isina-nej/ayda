import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Controller, useForm } from 'react-hook-form'
import { Badge, Button, Col, FormFeedback, Label, Modal, ModalBody, ModalHeader } from 'reactstrap'
import { BookOpen, Briefcase, Edit, Eye, Plus } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import Timeline from '@components/timeline'
import { AvatarCell, CourseSelect, DataTableCard, EmptyState, EntityAvatar, ErrorState, FormModal, Loader, RowActions, UserAvatar, UserSelect } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { describeToText, formatDate, formatDateTime, formatNumber } from '@src/utility/format'

import {
  Clamp,
  LtrLine,
  assistCourseId,
  assistCourseName,
  assistUserAvatar,
  assistUserContact,
  assistUserId,
  assistUserName,
  detailObject,
  idOf,
  insertDateOf,
  workDate,
  workDescribe,
  workTitle,
  worksOf
} from '../shared'

const AssistantFormModal = ({ open, toggle, editing, onSaved }) => {
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: { course: null, user: null } })

  useEffect(() => {
    if (!open) return
    if (editing) {
      reset({
        course: assistCourseId(editing) !== undefined ? { value: assistCourseId(editing), label: assistCourseName(editing) || 'دوره فعلی' } : null,
        user: assistUserId(editing) !== undefined ? { value: assistUserId(editing), label: assistUserName(editing) || 'کاربر فعلی' } : null
      })
    } else reset({ course: null, user: null })
  }, [open, editing])

  const onSubmit = async values => {
    setSaving(true)
    try {
      const body = { courseId: values.course.value, userId: values.user.value }
      const res = editing ? await api.put('/CourseAssistance', { ...body, id: idOf(editing) }) : await api.post('/CourseAssistance', body)
      ensureSuccess(res)
      notifySuccess(res, editing ? 'دستیار ویرایش شد' : 'دستیار افزوده شد')
      toggle()
      onSaved()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormModal isOpen={open} toggle={toggle} title={editing ? 'ویرایش دستیار دوره' : 'افزودن دستیار دوره'} onSubmit={handleSubmit(onSubmit)} loading={saving}>
      <Col xs={12}>
        <Label className='form-label'>دوره</Label>
        <Controller
          name='course'
          control={control}
          rules={{ required: 'انتخاب دوره الزامی است' }}
          render={({ field }) => <CourseSelect value={field.value} onChange={field.onChange} invalid={!!errors.course} />}
        />
        {errors.course && <FormFeedback className='d-block'>{errors.course.message}</FormFeedback>}
      </Col>
      <Col xs={12}>
        <Label className='form-label'>کاربر دستیار</Label>
        <Controller
          name='user'
          control={control}
          rules={{ required: 'انتخاب کاربر الزامی است' }}
          render={({ field }) => <UserSelect value={field.value} onChange={field.onChange} invalid={!!errors.user} />}
        />
        {errors.user && <FormFeedback className='d-block'>{errors.user.message}</FormFeedback>}
      </Col>
    </FormModal>
  )
}

const AssistantDetailModal = ({ row, toggle }) => {
  const id = idOf(row)
  const { data, loading, error, reload } = useApi(() => (id ? api.get(`/CourseAssistance/${id}`) : Promise.resolve({ data: null, status: 200 })), [id], {
    initialData: null
  })
  const info = { ...(row || {}), ...detailObject(data) }
  const works = worksOf(data)
  const contact = assistUserContact(info)

  return (
    <Modal isOpen={!!row} toggle={toggle} className='modal-dialog-centered' size='lg'>
      <ModalHeader className='bg-transparent' toggle={toggle}></ModalHeader>
      <ModalBody className='px-sm-5 mx-50 pb-4'>
        <div className='text-center mb-2'>
          <h1 className='mb-1'>جزئیات دستیار</h1>
          <p className='mb-0'>اطلاعات دستیار و کارهای ثبت‌شده برای او</p>
        </div>
        {loading ? (
          <Loader />
        ) : error ? (
          <ErrorState text={error} onRetry={reload} />
        ) : (
          <Fragment>
            <div className='d-flex flex-wrap align-items-center justify-content-between gap-1 border rounded p-1 mb-2'>
              <div className='d-flex align-items-center' style={{ minWidth: 0 }}>
                <UserAvatar src={assistUserAvatar(info)} name={assistUserName(info)} size='lg' className='me-1 flex-shrink-0' />
                <div style={{ minWidth: 0 }}>
                  <h5 className='mb-0 text-truncate'>{assistUserName(info) || '—'}</h5>
                  {contact ? <LtrLine text={contact} className='text-muted font-small-3' /> : <small className='text-muted'>دستیار دوره</small>}
                </div>
              </div>
              <div className='d-flex flex-column align-items-sm-end'>
                <Badge color='light-primary' pill className='text-wrap text-start mb-25'>
                  {assistCourseName(info) || 'دوره نامشخص'}
                </Badge>
                <small className='text-muted text-nowrap'>ثبت: {formatDate(insertDateOf(info))}</small>
              </div>
            </div>
            <div className='d-flex justify-content-between align-items-center mb-1'>
              <h5 className='mb-0'>
                کارهای ثبت‌شده <span className='text-muted font-small-3'>({formatNumber(works.length)})</span>
              </h5>
              <Button tag={Link} to='/assistance-works' size='sm' color='flat-primary'>
                مدیریت کارها
              </Button>
            </div>
            {!works.length ? (
              <EmptyState icon={Briefcase} text='هنوز کاری برای این دستیار ثبت نشده است' />
            ) : (
              <Timeline
                className='ms-50 mb-0'
                data={works.map(w => ({
                  title: workTitle(w),
                  meta: formatDateTime(workDate(w)),
                  metaClassName: 'text-nowrap',
                  content: describeToText(workDescribe(w)) || 'بدون شرح',
                  color: 'primary'
                }))}
              />
            )}
          </Fragment>
        )}
      </ModalBody>
    </Modal>
  )
}

const CourseAssistants = () => {
  const { data, loading, reload } = useApi(() => api.get('/CourseAssistance'), [], { initialData: [], select: d => unwrapList(d) })
  const [modal, setModal] = useState({ open: false, editing: null })
  const [detail, setDetail] = useState(null)

  const columns = [
    {
      name: 'دستیار',
      minWidth: '220px',
      maxWidth: '300px',
      sortable: true,
      selector: r => assistUserName(r),
      cell: r => (
        <AvatarCell
          src={assistUserAvatar(r)}
          title={assistUserName(r) || '—'}
          subtitle={<LtrLine text={assistUserContact(r)} />}
          to={assistUserId(r) !== undefined ? `/users/${assistUserId(r)}` : undefined}
        />
      )
    },
    {
      name: 'دوره',
      minWidth: '240px',
      sortable: true,
      selector: r => assistCourseName(r),
      cell: r => (
        <div className='d-flex align-items-center py-50' style={{ minWidth: 0 }}>
          <EntityAvatar icon={BookOpen} color='light-info' className='me-1 flex-shrink-0' />
          {assistCourseId(r) !== undefined ? (
            <Clamp tag={Link} lines={2} to={`/courses/${assistCourseId(r)}`} className='text-body fw-bolder' title={assistCourseName(r)}>
              {assistCourseName(r) || '—'}
            </Clamp>
          ) : (
            <Clamp lines={2} className='fw-bolder' title={assistCourseName(r)}>
              {assistCourseName(r) || '—'}
            </Clamp>
          )}
        </div>
      )
    },
    {
      name: 'کارها',
      width: '100px',
      selector: r => worksOf(r).length,
      cell: r => (worksOf(r).length ? (
          <Badge color='light-primary' pill>
            {formatNumber(worksOf(r).length)} کار
          </Badge>
        ) : (
          <span className='text-muted'>—</span>
        ))
    },
    { name: 'تاریخ ثبت', width: '150px', sortable: true, selector: r => insertDateOf(r) || '', cell: r => <span className='text-nowrap'>{formatDate(insertDateOf(r))}</span> },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: r => (
        <RowActions
          items={[
            { label: 'مشاهده جزئیات', icon: Eye, onClick: () => setDetail(r) },
            { label: 'ویرایش', icon: Edit, onClick: () => setModal({ open: true, editing: r }) }
          ]}
        />
      )
    }
  ]

  return (
    <Fragment>
      <Breadcrumbs title='دستیاران دوره' data={[{ title: 'دستیاران آموزشی' }, { title: 'دستیاران دوره' }]} />
      <DataTableCard
        columns={columns}
        data={data}
        loading={loading}
        searchKeys={[r => assistUserName(r), r => assistCourseName(r), r => assistUserContact(r)]}
        searchPlaceholder='جستجوی دستیار یا دوره...'
        exportName='course-assistants'
        noDataText='هنوز دستیاری برای دوره‌ها ثبت نشده است؛ با «افزودن دستیار» شروع کنید.'
        actions={
          <Button color='primary' onClick={() => setModal({ open: true, editing: null })}>
            <Plus size={14} className='me-50' />
            افزودن دستیار
          </Button>
        }
      />
      <AssistantFormModal open={modal.open} toggle={() => setModal(m => ({ ...m, open: !m.open }))} editing={modal.editing} onSaved={reload} />
      <AssistantDetailModal row={detail} toggle={() => setDetail(null)} />
    </Fragment>
  )
}

export default CourseAssistants
