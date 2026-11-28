import { Fragment, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge, Button, Col, Row } from 'reactstrap'
import { BookOpen, Clock, Edit, Eye, Plus, Power, RefreshCw, Trash2, UserCheck, Users } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import StatsHorizontal from '@components/widgets/stats/StatsHorizontal'
import { DataTableCard, RowActions, StatusBadge } from '@src/components'
import api, { unwrapList, unwrapTotal } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { useDebounce } from '@hooks/useDebounce'
import { formatNumber, formatPrice, formatShortDate } from '@src/utility/format'

import ChangeStatusModal from '../common/ChangeStatusModal'
import { deleteCourse, toggleCourseActive, toggleCourseExpire } from '../common/courseActions'
import { courseIdOf, courseImageOf, teacherNameOf, useStatuses } from '../common/utils'
import { CourseCell, CourseStatusBadge, TruncText } from '../common/parts'

const SORT_KEYS = { title: 'Title', cost: 'Cost', startTime: 'StartTime', endTime: 'EndTime', lastUpdate: 'LastUpdate' }

const CoursesList = () => {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState({ col: undefined, type: undefined })
  const query = useDebounce(search)
  const [statusModal, setStatusModal] = useState({ open: false, course: null })

  const { options: statusOptions, nameOf: statusName } = useStatuses()

  useEffect(() => setPage(1), [query])

  const { data, loading, reload } = useApi(
    () => api.get('/Course/CourseList', {
        params: { PageNumber: page, RowsOfPage: perPage, Query: query || undefined, SortingCol: sort.col, SortType: sort.type }
      }),
    [page, perPage, query, sort.col, sort.type],
    { initialData: { rows: [], total: 0 },
select: d => {
        const rows = unwrapList(d, 'courseDtos')
        return { rows, total: unwrapTotal(d, rows) }
      } }
  )

  const { data: stats } = useApi(() => api.get('/Home/LandingReport'), [], { initialData: null })

  const rows = data?.rows || []
  const statText = v => (v === undefined || v === null ? '—' : formatNumber(v))

  const handleSort = (column, direction) => {
    const col = SORT_KEYS[column.sortField]
    setSort({ col, type: col ? direction.toUpperCase() : undefined })
    setPage(1)
  }

  const after = ok => ok && reload()

  const columns = [
    {
      name: 'دوره',
      sortable: true,
      sortField: 'title',
      minWidth: '220px',
      grow: 2,
maxWidth: '380px',
      selector: r => r.title,
      cell: r => <CourseCell id={courseIdOf(r)} title={r.title} subtitle={r.miniDescribe} image={courseImageOf(r)} />
    },
    { name: 'مدرس', minWidth: '120px', maxWidth: '160px', hide: 1400, selector: r => teacherNameOf(r), cell: r => <TruncText text={teacherNameOf(r)} /> },
    {
      name: 'قیمت',
      sortable: true,
      sortField: 'cost',
      minWidth: '110px',
      maxWidth: '140px',
      selector: r => r.cost,
      cell: r => <span className='text-nowrap'>{Number(r.cost) ? formatPrice(r.cost) : <Badge color='light-success' pill>رایگان</Badge>}</span>
    },
    {
      name: 'برگزاری',
      sortable: true,
      sortField: 'startTime',
      minWidth: '100px',
      maxWidth: '120px',
      selector: r => r.startTime,
      cell: r => (
        <div className='d-flex flex-column text-nowrap'>
          <span>{formatShortDate(r.startTime)}</span>
          <small className='text-muted'>تا {formatShortDate(r.endTime)}</small>
        </div>
      )
    },
    {
      name: 'وضعیت دوره',
      minWidth: '110px',
      maxWidth: '140px',
      selector: r => statusName(r.statusId) || r.statusName || '',
      cell: r => <CourseStatusBadge name={statusName(r.statusId) || r.statusName} />
    },
    {
      name: 'فعال‌سازی',
      minWidth: '90px',
      maxWidth: '110px',
      selector: r => `${(r.isActive ?? r.active) ? 'فعال' : 'غیرفعال'}${r.isExpire ? ' - منقضی' : ''}`,
      cell: r => (
        <div className='d-flex flex-column align-items-start gap-25'>
          <StatusBadge active={r.isActive ?? r.active} />
          {r.isExpire ? (
            <Badge color='light-danger' pill>
              منقضی
            </Badge>
          ) : null}
        </div>
      )
    },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: r => {
        const id = courseIdOf(r)
        const isActive = r.isActive ?? r.active
        return (
          <RowActions
            items={[
              { label: 'مشاهده جزئیات', icon: Eye, to: `/courses/${id}` },
              { label: 'ویرایش', icon: Edit, to: `/courses/${id}/edit` },
              { label: 'تغییر وضعیت دوره', icon: RefreshCw, onClick: () => setStatusModal({ open: true, course: { id, title: r.title, statusId: r.statusId } }) },
              { label: isActive ? 'غیرفعال‌سازی' : 'فعال‌سازی', icon: Power, color: isActive ? 'warning' : 'success', onClick: async () => after(await toggleCourseActive(id, r.title, isActive)) },
              { label: r.isExpire ? 'خروج از حالت منقضی' : 'منقضی کردن', icon: Clock, onClick: async () => after(await toggleCourseExpire(id, r.title, r.isExpire)) },
              { divider: true },
              { label: 'حذف', icon: Trash2, color: 'danger', onClick: async () => after(await deleteCourse(id, r.title)) }
            ]}
          />
        )
      }
    }
  ]

  return (
    <Fragment>
      <Breadcrumbs title='دوره‌ها' data={[{ title: 'مدیریت دوره‌ها' }, { title: 'لیست دوره‌ها' }]} />
      <Row className='match-height'>
        <Col lg={4} sm={6} xs={12}>
          <StatsHorizontal color='primary' statTitle='کل دوره‌ها' icon={<BookOpen size={20} />} renderStats={<h3 className='fw-bolder mb-75'>{statText(data?.total || stats?.courseCount)}</h3>} />
        </Col>
        <Col lg={4} sm={6} xs={12}>
          <StatsHorizontal color='info' statTitle='مدرسان' icon={<UserCheck size={20} />} renderStats={<h3 className='fw-bolder mb-75'>{statText(stats?.teacherCount)}</h3>} />
        </Col>
        <Col lg={4} sm={12} xs={12}>
          <StatsHorizontal color='success' statTitle='دانشجویان' icon={<Users size={20} />} renderStats={<h3 className='fw-bolder mb-75'>{statText(stats?.studentCount)}</h3>} />
        </Col>
      </Row>
      <DataTableCard
        columns={columns}
        data={rows}
        loading={loading}
        serverSide
        total={data?.total || 0}
        page={page}
        perPage={perPage}
        onPageChange={setPage}
        onPerPageChange={setPerPage}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder='جستجوی عنوان دوره...'
        sortServer
        onSort={handleSort}
        exportName='courses'
        noDataText='دوره‌ای یافت نشد'
        actions={
          <Button color='primary' onClick={() => navigate('/courses/new')}>
            <Plus size={14} className='me-50' />
            افزودن دوره
          </Button>
        }
      />
      <ChangeStatusModal
        open={statusModal.open}
        toggle={() => setStatusModal(m => ({ ...m, open: false }))}
        course={statusModal.course}
        statusOptions={statusOptions}
        onSaved={reload}
      />
    </Fragment>
  )
}

export default CoursesList
