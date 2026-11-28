import { Fragment, useEffect, useState } from 'react'
import { Badge, Col, Label, Row } from 'reactstrap'
import { BookOpen, Check, CornerDownLeft, Edit } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import { DataTableCard, RowActions, SelectInput, StatusBadge, UserSelect } from '@src/components'
import api, { unwrapList, unwrapTotal } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { useDebounce } from '@hooks/useDebounce'
import { formatDate, formatNumber, formatTime } from '@src/utility/format'

import CommentModal from '../common/CommentModal'
import { CommentReplies, acceptComment } from '../common/commentParts'
import { normalizeComment } from '../common/utils'
import { CourseLink, PersonCell } from '../common/parts'

const ACCEPT_OPTIONS = [
  { value: 'all', label: 'همه' },
  { value: 'false', label: 'در انتظار تایید' },
  { value: 'true', label: 'تایید شده' }
]

const SORT_KEYS = { date: 'InsertDate', title: 'Title' }

const ExpandedComment = ({ data, refreshKey, onEdit }) => (
  <div className='px-2 py-1 border-bottom'>
    <h6 className='fw-bolder mb-25'>{data._title || 'بدون عنوان'}</h6>
    <p className='mb-1 text-break'>{data._describe || '—'}</p>
    {data._courseId ? (
      <Fragment>
        <small className='text-muted fw-bold d-block mb-50'>پاسخ‌ها</small>
        <CommentReplies courseId={data._courseId} commentId={data._id} refreshKey={refreshKey} onAccept={acceptComment} onEdit={onEdit} />
      </Fragment>
    ) : null}
  </div>
)

const CourseComments = () => {
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [search, setSearch] = useState('')
  const [accept, setAccept] = useState('all')
  const [teacherId, setTeacherId] = useState(null)
  const [user, setUser] = useState(null)
  const [sort, setSort] = useState({ col: undefined, type: undefined })
  const [modal, setModal] = useState({ open: false, mode: 'reply', comment: null })
  const [refreshKey, setRefreshKey] = useState(0)
  const query = useDebounce(search)

  useEffect(() => setPage(1), [query, accept, teacherId, user])

  const { data: meta } = useApi(() => api.get('/Course/GetCreate'), [], { initialData: null })
  const teacherOptions = (meta?.teachers || []).map(t => ({ value: t.teacherId, label: t.fullName }))

  const { data, loading, reload } = useApi(
    () => api.get('/Course/CommentManagment', {
        params: {
          PageNumber: page,
          RowsOfPage: perPage,
          Query: query || undefined,
          SortingCol: sort.col,
          SortType: sort.type,
          Accept: accept === 'all' ? undefined : accept,
          TeacherId: teacherId || undefined,
          userId: user?.value || undefined
        }
      }),
    [page, perPage, query, sort.col, sort.type, accept, teacherId, user?.value],
    {
      initialData: { rows: [], total: 0 },
      select: d => {
        const rows = unwrapList(d, 'comments').map(normalizeComment)
        return { rows, total: unwrapTotal(d, rows) }
      }
    }
  )

  const refresh = () => {
    reload()
    setRefreshKey(k => k + 1)
  }

  const onAccept = async c => (await acceptComment(c)) && refresh()
  const openEdit = c => setModal({ open: true, mode: 'edit', comment: c })

  const handleSort = (column, direction) => {
    const col = SORT_KEYS[column.sortField]
    setSort({ col, type: col ? direction.toUpperCase() : undefined })
    setPage(1)
  }

  const columns = [
    {
      name: 'کاربر',
      minWidth: '180px',
      maxWidth: '240px',
      selector: r => r._userName,
      cell: r => <PersonCell src={r._userPicture} title={r._userName} subtitle={r._userId ? <span className='ltr-text'>#{r._userId}</span> : null} />
    },
    {
      name: 'نظر',
      minWidth: '240px',
      grow: 3,
maxWidth: '480px',
      sortable: true,
      sortField: 'title',
      selector: r => `${r._title} - ${r._describe}`,
      cell: r => (
        <div className='d-flex flex-column py-50 w-100' style={{ contain: 'inline-size', minWidth: 0 }}>
          <div className='d-flex align-items-center gap-50' style={{ minWidth: 0 }}>
            <span className='fw-bolder text-truncate' title={r._title}>
              {r._title || 'بدون عنوان'}
            </span>
            {r._replies ? (
              <Badge color='light-primary' pill className='flex-shrink-0'>
                {formatNumber(r._replies)} پاسخ
              </Badge>
            ) : null}
          </div>
          <small className='text-muted text-truncate' title={r._describe}>
            {r._describe || '—'}
          </small>
        </div>
      )
    },
    { name: 'دوره', minWidth: '150px', maxWidth: '220px', selector: r => r._courseTitle, cell: r => <CourseLink id={r._courseId} title={r._courseTitle} /> },
    {
      name: 'تاریخ',
      sortable: true,
      sortField: 'date',
      minWidth: '110px',
      maxWidth: '140px',
      selector: r => r._date || '',
      cell: r => (
        <div className='d-flex flex-column text-nowrap'>
          <span>{formatDate(r._date)}</span>
          <small className='text-muted'>{formatTime(r._date)}</small>
        </div>
      )
    },
    {
      name: 'وضعیت',
      minWidth: '110px',
      maxWidth: '130px',
      selector: r => (r._accept ? 'تایید شده' : 'در انتظار'),
      cell: r => <StatusBadge active={r._accept} trueText='تایید شده' falseText='در انتظار' falseColor='light-warning' />
    },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: r => (
        <RowActions
          items={[
            { label: 'تایید نظر', icon: Check, color: 'success', hidden: r._accept, onClick: () => onAccept(r) },
            { label: 'پاسخ', icon: CornerDownLeft, onClick: () => setModal({ open: true, mode: 'reply', comment: r }) },
            { label: 'ویرایش', icon: Edit, onClick: () => openEdit(r) },
            { label: 'مشاهده دوره', icon: BookOpen, to: `/courses/${r._courseId}`, hidden: !r._courseId }
          ]}
        />
      )
    }
  ]

  return (
    <Fragment>
      <Breadcrumbs title='نظرات دوره‌ها' data={[{ title: 'مدیریت دوره‌ها' }, { title: 'نظرات' }]} />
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
        searchPlaceholder='جستجو در نظرات...'
        sortServer
        onSort={handleSort}
        exportName='course-comments'
        noDataText='نظری یافت نشد'
        expandableRows
        expandableRowsComponent={ExpandedComment}
        expandableRowsComponentProps={{ refreshKey, onEdit: openEdit }}
        filters={
          <Row className='gy-1'>
            <Col md={4} xs={12}>
              <Label className='form-label'>وضعیت تایید</Label>
              <SelectInput options={ACCEPT_OPTIONS} value={accept} onChange={v => setAccept(v || 'all')} />
            </Col>
            <Col md={4} xs={12}>
              <Label className='form-label'>مدرس</Label>
              <SelectInput options={teacherOptions} value={teacherId} onChange={setTeacherId} isClearable placeholder='همه مدرسان' />
            </Col>
            <Col md={4} xs={12}>
              <Label className='form-label'>کاربر</Label>
              <UserSelect value={user} onChange={setUser} placeholder='همه کاربران' />
            </Col>
          </Row>
        }
      />
      <CommentModal open={modal.open} toggle={() => setModal(m => ({ ...m, open: false }))} mode={modal.mode} comment={modal.comment} onSaved={refresh} />
    </Fragment>
  )
}

export default CourseComments
