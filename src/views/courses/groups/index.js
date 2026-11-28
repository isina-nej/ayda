import { Fragment, useEffect, useState } from 'react'
import { Button } from 'reactstrap'
import { BookOpen, Edit, Eye, Layers, Plus, Trash2 } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import { DataTableCard, RowActions, confirmDelete } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, toFormData, unwrapList, unwrapTotal } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { useDebounce } from '@hooks/useDebounce'
import { formatNumber } from '@src/utility/format'

import CourseGroupFormModal from '../common/CourseGroupFormModal'
import GroupDetailsModal from '../common/GroupDetailsModal'
import { normalizeGroup } from '../common/utils'
import { CourseLink, IconTitleCell, TruncText } from '../common/parts'

const SORT_KEYS = { groupName: 'GroupName', groupCapacity: 'GroupCapacity' }

const CourseGroups = () => {
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState({ col: undefined, type: undefined })
  const query = useDebounce(search)
  const [modal, setModal] = useState({ open: false, editing: null })
  const [details, setDetails] = useState(null)

  useEffect(() => setPage(1), [query])

  const { data, loading, reload } = useApi(
    () => api.get('/CourseGroup', { params: { PageNumber: page, RowsOfPage: perPage, Query: query || undefined, SortingCol: sort.col, SortType: sort.type } }),
    [page, perPage, query, sort.col, sort.type],
    {
      initialData: { rows: [], total: 0 },
      select: d => {
        const rows = unwrapList(d, 'courseGroupDtos').map(normalizeGroup)
        return { rows, total: unwrapTotal(d, rows) }
      }
    }
  )

  const remove = async g => {
    if (!(await confirmDelete(`گروه «${g._name}»`))) return
    try {
      const res = ensureSuccess(await api.delete('/CourseGroup', { data: toFormData({ Id: g._id }) }))
      notifySuccess(res, 'گروه حذف شد')
      reload()
    } catch (e) {
      notifyError(e)
    }
  }

  const handleSort = (column, direction) => {
    const col = SORT_KEYS[column.sortField]
    setSort({ col, type: col ? direction.toUpperCase() : undefined })
    setPage(1)
  }

  const columns = [
    {
      name: 'نام گروه',
      sortable: true,
      sortField: 'groupName',
      minWidth: '220px',
      grow: 2,
maxWidth: '380px',
      selector: r => r._name,
      cell: r => <IconTitleCell icon={Layers} text={r._name} />
    },
    { name: 'دوره', minWidth: '200px', grow: 2, maxWidth: '380px', selector: r => r._courseName || '', cell: r => <CourseLink id={r._courseId} title={r._courseName} /> },
    { name: 'مدرس', minWidth: '140px', selector: r => r._teacherName || '', cell: r => <TruncText text={r._teacherName} /> },
    {
      name: 'ظرفیت',
      sortable: true,
      sortField: 'groupCapacity',
      minWidth: '100px',
      maxWidth: '130px',
      selector: r => r._capacity,
      cell: r => <span className='text-nowrap'>{r._capacity !== undefined ? `${formatNumber(r._capacity)} نفر` : '—'}</span>
    },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: r => (
        <RowActions
          items={[
            { label: 'مشاهده جزئیات', icon: Eye, onClick: () => setDetails(r) },
            { label: 'ویرایش', icon: Edit, onClick: () => setModal({ open: true, editing: r }) },
            { label: 'مشاهده دوره', icon: BookOpen, to: `/courses/${r._courseId}`, hidden: !r._courseId },
            { divider: true },
            { label: 'حذف', icon: Trash2, color: 'danger', onClick: () => remove(r) }
          ]}
        />
      )
    }
  ]

  return (
    <Fragment>
      <Breadcrumbs title='گروه‌های دوره' data={[{ title: 'مدیریت دوره‌ها' }, { title: 'گروه‌های دوره' }]} />
      <DataTableCard
        columns={columns}
        data={data?.rows || []}
        loading={loading}
        serverSide
        total={data?.total || 0}
        page={page}
        perPage={perPage}
        onPageChange={setPage}
        onPerPageChange={setPerPage}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder='جستجوی گروه...'
        sortServer
        onSort={handleSort}
        exportName='course-groups'
        noDataText='گروهی یافت نشد؛ برای شروع یک گروه به دوره اضافه کنید'
        actions={
          <Button color='primary' onClick={() => setModal({ open: true, editing: null })}>
            <Plus size={14} className='me-50' />
            افزودن گروه
          </Button>
        }
      />
      <CourseGroupFormModal open={modal.open} toggle={() => setModal(m => ({ ...m, open: false }))} editing={modal.editing} onSaved={reload} />
      <GroupDetailsModal group={details} toggle={() => setDetails(null)} />
    </Fragment>
  )
}

export default CourseGroups
