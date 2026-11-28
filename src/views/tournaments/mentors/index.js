import { Fragment, useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Button, Col, FormFeedback, Input, Label } from 'reactstrap'
import { Plus } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import { AvatarCell, DataTableCard, FormModal, StatusBadge } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList, unwrapTotal } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { useDebounce } from '@hooks/useDebounce'
import { formatDate, formatNumber } from '@src/utility/format'

import { ToolbarSelect, activeFilterOptions, createdAtOf, entityId, isActiveOf, nameOf } from '../shared'

const MentorFormModal = ({ open, toggle, onSaved }) => {
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: { name: '' } })

  useEffect(() => {
    if (open) reset({ name: '' })
  }, [open])

  const onSubmit = async values => {
    setSaving(true)
    try {
      const res = ensureSuccess(await api.post('/v2/tournament/admin/createMentor', { name: values.name.trim() }))
      notifySuccess(res, 'منتور افزوده شد')
      toggle()
      onSaved()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormModal isOpen={open} toggle={toggle} title='افزودن منتور' onSubmit={handleSubmit(onSubmit)} loading={saving}>
      <Col xs={12}>
        <Label className='form-label' for='mentorName'>
          نام و نام خانوادگی
        </Label>
        <Controller
          name='name'
          control={control}
          rules={{ required: 'نام منتور الزامی است', validate: v => !!v.trim() || 'نام منتور الزامی است' }}
          render={({ field }) => <Input id='mentorName' placeholder='مثلاً مهدی اصغری' invalid={!!errors.name} {...field} />}
        />
        {errors.name && <FormFeedback>{errors.name.message}</FormFeedback>}
      </Col>
    </FormModal>
  )
}

const Mentors = () => {
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [search, setSearch] = useState('')
  const [isActive, setIsActive] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const query = useDebounce(search)

  const { data, loading, reload } = useApi(
    () => api.get('/v2/tournament/admin/mentor', { params: { query: query || undefined, perPage, page, isActive: isActive || undefined } }),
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

  const teamCount = r => r.teamCount ?? r.teamsCount ?? (Array.isArray(r.teams) ? r.teams.length : null)
  const hasActive = r => r.isActive !== undefined || r.active !== undefined || r.status !== undefined

  const columns = [
    {
      name: 'نام منتور',
      minWidth: '260px',
      selector: r => nameOf(r),
      cell: r => (
        <AvatarCell
          src={r.image || r.avatar}
          title={nameOf(r) || 'بدون نام'}
          subtitle={entityId(r) !== undefined ? <span dir='ltr' title={String(entityId(r))}>#{String(entityId(r)).slice(-6)}</span> : null}
        />
      )
    },
    { name: 'تیم‌ها', width: '110px', selector: r => teamCount(r) ?? '', cell: r => (teamCount(r) === null ? '—' : `${formatNumber(teamCount(r))} تیم`) },
    { name: 'تاریخ ایجاد', width: '160px', selector: r => formatDate(createdAtOf(r)), cell: r => <span className='text-nowrap'>{formatDate(createdAtOf(r))}</span> },
    { name: 'وضعیت', width: '110px', selector: r => (isActiveOf(r) ? 'فعال' : 'غیرفعال'), cell: r => (hasActive(r) ? <StatusBadge active={isActiveOf(r)} /> : '—') }
  ]

  return (
    <Fragment>
      <Breadcrumbs title='منتورها' data={[{ title: 'تورنمنت' }, { title: 'منتورها' }]} />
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
        searchPlaceholder='جستجوی منتور...'
        exportName='mentors'
        noDataText={query || isActive ? 'منتوری با این مشخصات یافت نشد' : 'هنوز منتوری ثبت نشده است؛ با دکمه «افزودن منتور» اولین منتور را اضافه کنید.'}
        actions={
          <Fragment>
            <ToolbarSelect options={activeFilterOptions} value={isActive} onChange={v => setIsActive(v ?? '')} aria-label='فیلتر وضعیت' />
            <Button color='primary' className='text-nowrap' onClick={() => setCreateOpen(true)}>
              <Plus size={14} className='me-50' />
              افزودن منتور
            </Button>
          </Fragment>
        }
      />
      <MentorFormModal open={createOpen} toggle={() => setCreateOpen(o => !o)} onSaved={reload} />
    </Fragment>
  )
}

export default Mentors
