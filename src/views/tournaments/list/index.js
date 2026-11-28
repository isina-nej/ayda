import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Controller, useForm } from 'react-hook-form'
import { Button, Col, FormFeedback, Input, Label } from 'reactstrap'
import { Award, Eye, Plus, Power } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import { CourseSelect, DataTableCard, EntityAvatar, FormModal, RowActions, SelectInput, confirmAction } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList, unwrapTotal } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { useDebounce } from '@hooks/useDebounce'
import { formatDate, formatNumber } from '@src/utility/format'

import { Clamp, ToolbarSelect, activeFilterOptions, courseNameOf, createdAtOf, entityId, firstArray, isActiveOf, nameOf, termNameOf } from '../shared'

const emptyForm = { name: '', termId: null, course: null }

const TournamentFormModal = ({ open, toggle, onSaved }) => {
  const [saving, setSaving] = useState(false)
  const { data: terms, loading: termsLoading } = useApi(() => api.get('/Term'), [], { initialData: [], select: d => unwrapList(d) })
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: emptyForm })

  useEffect(() => {
    if (open) reset(emptyForm)
  }, [open])

  const termOptions = terms.map(t => ({ value: t.id, label: `${t.termName || t.name || 'بدون نام'}${t.expire ? ' (منقضی)' : ''}` }))

  const onSubmit = async values => {
    setSaving(true)
    try {
      const res = ensureSuccess(await api.post('/v2/tournament/admin/createTournament', { name: values.name.trim(), termId: values.termId, courseId: values.course?.value }))
      notifySuccess(res, 'تورنمنت ایجاد شد')
      toggle()
      onSaved()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormModal isOpen={open} toggle={toggle} title='افزودن تورنمنت' onSubmit={handleSubmit(onSubmit)} loading={saving}>
      <Col xs={12}>
        <Label className='form-label' for='name'>
          نام تورنمنت
        </Label>
        <Controller
          name='name'
          control={control}
          rules={{ required: 'نام تورنمنت الزامی است', validate: v => !!v.trim() || 'نام تورنمنت الزامی است' }}
          render={({ field }) => <Input id='name' placeholder='مثلاً دفاع ری‌اکت تابستان' invalid={!!errors.name} {...field} />}
        />
        {errors.name && <FormFeedback>{errors.name.message}</FormFeedback>}
      </Col>
      <Col md={6} xs={12}>
        <Label className='form-label'>ترم</Label>
        <Controller
          name='termId'
          control={control}
          rules={{ required: 'انتخاب ترم الزامی است' }}
          render={({ field }) => (
            <SelectInput options={termOptions} value={field.value} onChange={v => field.onChange(v)} isLoading={termsLoading} invalid={!!errors.termId} />
          )}
        />
        {errors.termId && <FormFeedback className='d-block'>{errors.termId.message}</FormFeedback>}
      </Col>
      <Col md={6} xs={12}>
        <Label className='form-label'>دوره</Label>
        <Controller
          name='course'
          control={control}
          rules={{ required: 'انتخاب دوره الزامی است' }}
          render={({ field }) => <CourseSelect value={field.value} onChange={field.onChange} invalid={!!errors.course} />}
        />
        {errors.course && <FormFeedback className='d-block'>{errors.course.message}</FormFeedback>}
      </Col>
    </FormModal>
  )
}

const Tournaments = () => {
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [search, setSearch] = useState('')
  const [isActive, setIsActive] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const query = useDebounce(search)

  const { data, loading, reload } = useApi(
    () => api.get('/v2/tournament/admin/Tournament', { params: { query: query || undefined, perPage, page, isActive: isActive || undefined } }),
    [page, perPage, query, isActive],
    {
      initialData: { list: [], total: 0 },
      select: d => {
        const list = unwrapList(d)
        return { list, total: unwrapTotal(d, list) }
      }
    }
  )

  useEffect(() => setPage(1), [query, isActive])

  const toggleStatus = async row => {
    const active = isActiveOf(row)
    const ok = await confirmAction({ title: active ? 'غیرفعال‌سازی تورنمنت' : 'فعال‌سازی تورنمنت', text: nameOf(row), danger: active })
    if (!ok) return
    try {
      const res = ensureSuccess(await api.patch('/v2/tournament/admin/statusTournament', { id: entityId(row), status: !active }))
      notifySuccess(res, 'وضعیت تورنمنت تغییر کرد')
      reload()
    } catch (e) {
      notifyError(e)
    }
  }

  const teamCount = r => r.teamCount ?? r.teamsCount ?? r._count?.teams ?? (Array.isArray(r.teams) ? r.teams.length : firstArray(r, ['team']).length || null)

  const columns = [
    {
      name: 'نام تورنمنت',
      minWidth: '280px',
      selector: r => nameOf(r),
      cell: r => (
        <div className='d-flex align-items-center py-50' style={{ minWidth: 0 }}>
          <EntityAvatar icon={Award} color={isActiveOf(r) ? 'light-primary' : 'light-secondary'} className='me-1 flex-shrink-0' />
          <div className='d-flex flex-column' style={{ minWidth: 0 }}>
            <Clamp tag={Link} to={`/tournaments/${entityId(r)}`} className='fw-bolder text-body' title={nameOf(r)}>
              {nameOf(r) || 'بدون نام'}
            </Clamp>
            <Clamp tag='small' className='text-muted' title={courseNameOf(r) || undefined}>
              {courseNameOf(r) ? `دوره: ${courseNameOf(r)}` : 'دوره مشخص نشده'}
            </Clamp>
          </div>
        </div>
      )
    },
    { name: 'ترم', minWidth: '130px', maxWidth: '180px', selector: r => termNameOf(r), cell: r => <span className='text-nowrap'>{termNameOf(r) || '—'}</span> },
    { name: 'تیم‌ها', width: '90px', selector: r => teamCount(r) ?? '', cell: r => (teamCount(r) === null ? '—' : formatNumber(teamCount(r))) },
    { name: 'تاریخ ایجاد', width: '140px', selector: r => formatDate(createdAtOf(r)), cell: r => <span className='text-nowrap'>{formatDate(createdAtOf(r))}</span> },
    {
      name: 'وضعیت',
      width: '100px',
      selector: r => (isActiveOf(r) ? 'فعال' : 'غیرفعال'),
      cell: r => (
        <div className='form-switch form-check-success'>
          <Input type='switch' checked={isActiveOf(r)} onChange={() => toggleStatus(r)} aria-label={isActiveOf(r) ? 'غیرفعال‌سازی' : 'فعال‌سازی'} title={isActiveOf(r) ? 'فعال' : 'غیرفعال'} />
        </div>
      )
    },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: r => (
        <RowActions
          items={[
            { label: 'مشاهده جزئیات', icon: Eye, to: `/tournaments/${entityId(r)}` },
            { label: isActiveOf(r) ? 'غیرفعال‌سازی' : 'فعال‌سازی', icon: Power, color: isActiveOf(r) ? 'danger' : 'success', onClick: () => toggleStatus(r) }
          ]}
        />
      )
    }
  ]

  return (
    <Fragment>
      <Breadcrumbs title='تورنمنت‌ها' data={[{ title: 'تورنمنت' }, { title: 'تورنمنت‌ها' }]} />
      <DataTableCard
        columns={columns}
        data={data.list}
        loading={loading}
        serverSide
        total={data.total}
        page={page}
        perPage={perPage}
        onPageChange={setPage}
        onPerPageChange={setPerPage}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder='جستجوی تورنمنت...'
        exportName='tournaments'
        noDataText={query || isActive ? 'تورنمنتی با این مشخصات یافت نشد' : 'هنوز تورنمنتی ایجاد نشده است؛ با دکمه «افزودن تورنمنت» شروع کنید.'}
        actions={
          <Fragment>
            <ToolbarSelect options={activeFilterOptions} value={isActive} onChange={v => setIsActive(v ?? '')} aria-label='فیلتر وضعیت' />
            <Button color='primary' className='text-nowrap' onClick={() => setCreateOpen(true)}>
              <Plus size={14} className='me-50' />
              افزودن تورنمنت
            </Button>
          </Fragment>
        }
      />
      <TournamentFormModal open={createOpen} toggle={() => setCreateOpen(o => !o)} onSaved={reload} />
    </Fragment>
  )
}

export default Tournaments
