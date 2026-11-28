import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, CardBody, CardHeader, CardTitle, Input } from 'reactstrap'
import { ChevronDown, ChevronUp, Edit, ExternalLink, Eye, Layers, MessageSquare, Plus, Share2, Trash2 } from 'react-feather'

import { DataTableCard, EmptyState, Loader, RowActions, StatusBadge, confirmDelete } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, toFormData, unwrapList, unwrapTotal } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { useDebounce } from '@hooks/useDebounce'
import { describeToHtml, formatDate, formatNumber } from '@src/utility/format'

import CourseGroupFormModal from '../common/CourseGroupFormModal'
import GroupDetailsModal from '../common/GroupDetailsModal'
import CommentModal from '../common/CommentModal'
import ReservesTable from '../common/ReservesTable'
import SocialGroupFormModal from '../common/SocialGroupFormModal'
import { PaymentsTable, WhoPaidView } from '../common/PaymentsParts'
import { CommentItem, CommentReplies, acceptComment } from '../common/commentParts'
import { fetchCourseGroups, normalizeComment, normalizeCourseUser, normalizeReserve, pick } from '../common/utils'
import { CardHead, ErrorCard, GroupLink, IconTitleCell, PersonCell, TruncText, isUrl } from '../common/parts'

export const DescriptionTab = ({ course }) => {
  const html = describeToHtml(course.describe)
  return (
    <Card>
      <CardHeader className='border-bottom'>
        <CardTitle tag='h4'>توضیحات دوره</CardTitle>
      </CardHeader>
      <CardBody className='pt-2'>
        {html ? <div className='rich-content' dangerouslySetInnerHTML={{ __html: html }} /> : <EmptyState text='توضیحاتی ثبت نشده است' />}
        {course.googleTitle ? (
          <div className='mt-2 pt-1 border-top'>
            <small className='text-muted d-block'>عنوان گوگل</small>
            <span>{course.googleTitle}</span>
          </div>
        ) : null}
      </CardBody>
    </Card>
  )
}

export const GroupsTab = ({ courseId, courseTitle, teacherId }) => {
  const { data, loading, error, reload } = useApi(() => fetchCourseGroups(courseId, teacherId).then(list => ({ data: list, status: 200 })), [courseId, teacherId], {
    initialData: []
  })
  const [modal, setModal] = useState({ open: false, editing: null })
  const [details, setDetails] = useState(null)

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

  const columns = [
    {
      name: 'نام گروه',
      sortable: true,
      minWidth: '220px',
      grow: 2,
maxWidth: '380px',
      selector: r => r._name,
      cell: r => <IconTitleCell icon={Layers} text={r._name} />
    },
    { name: 'ظرفیت', sortable: true, minWidth: '100px', maxWidth: '140px', selector: r => r._capacity, cell: r => <span className='text-nowrap'>{r._capacity !== undefined ? `${formatNumber(r._capacity)} نفر` : '—'}</span> },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: r => (
        <RowActions
          items={[
            { label: 'مشاهده جزئیات', icon: Eye, onClick: () => setDetails(r) },
            { label: 'ویرایش', icon: Edit, onClick: () => setModal({ open: true, editing: { ...r, _courseId: courseId, _courseName: courseTitle } }) },
            { label: 'حذف', icon: Trash2, color: 'danger', onClick: () => remove(r) }
          ]}
        />
      )
    }
  ]

  if (error) return <ErrorCard text={error} onRetry={reload} />

  return (
    <Fragment>
      <DataTableCard
        title='گروه‌های دوره'
        columns={columns}
        data={data}
        loading={loading}
        searchKeys={['_name']}
        exportName='course-groups'
        noDataText='گروهی برای این دوره ثبت نشده است'
        actions={
          <Button color='primary' onClick={() => setModal({ open: true, editing: null })}>
            <Plus size={14} className='me-50' />
            افزودن گروه
          </Button>
        }
      />
      <CourseGroupFormModal
        open={modal.open}
        toggle={() => setModal(m => ({ ...m, open: false }))}
        editing={modal.editing}
        fixedCourse={{ id: courseId, title: courseTitle }}
        onSaved={reload}
      />
      <GroupDetailsModal group={details} toggle={() => setDetails(null)} />
    </Fragment>
  )
}

export const ReservesTab = ({ courseId, teacherId }) => {
  const { data, loading, error, reload } = useApi(() => api.get(`/CourseReserve/${courseId}`), [courseId], {
    initialData: [],
    select: d => unwrapList(d).map(normalizeReserve)
  })
  if (error) return <ErrorCard text={error} onRetry={reload} />
  return (
    <ReservesTable
      title='رزروهای دوره'
      rows={data.map(r => ({ ...r, _courseId: r._courseId || courseId }))}
      loading={loading}
      reload={reload}
      showCourse={false}
      teacherId={teacherId}
    />
  )
}

export const StudentsTab = ({ courseId }) => {
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [search, setSearch] = useState('')
  const query = useDebounce(search)
  useEffect(() => setPage(1), [query])

  const { data, loading, error, reload } = useApi(
    () => api.get('/CourseUser/GetCourseUserList', { params: { CourseId: courseId, PageNumber: page, RowsOfPage: perPage, Query: query || undefined } }),
    [courseId, page, perPage, query],
    {
      initialData: { rows: [], total: 0 },
      select: d => {
        const rows = unwrapList(d).map(normalizeCourseUser)
        return { rows, total: unwrapTotal(d, rows) }
      }
    }
  )

  const columns = [
    {
      name: 'دانشجو',
      minWidth: '200px',
      grow: 2,
maxWidth: '380px',
      selector: r => r._name,
      cell: r => <PersonCell title={r._name} subtitle={r._studentId ? <span className='ltr-text'>#{r._studentId}</span> : null} to={r._studentId ? `/users/${r._studentId}` : undefined} />
    },
    { name: 'گروه', minWidth: '130px', selector: r => r._group || '', cell: r => <TruncText text={r._group} /> },
    { name: 'تاریخ ثبت‌نام', minWidth: '120px', maxWidth: '150px', selector: r => r._date || '', cell: r => <span className='text-nowrap'>{formatDate(r._date)}</span> },
    {
      name: 'پرداخت',
      minWidth: '120px',
      maxWidth: '140px',
      selector: r => (r._paid ? 'پرداخت شده' : 'پرداخت نشده'),
      cell: r => <StatusBadge active={r._paid} trueText='پرداخت شده' falseText='پرداخت نشده' falseColor='light-danger' />
    }
  ]

  if (error) return <ErrorCard text={error} onRetry={reload} />

  return (
    <DataTableCard
      title='دانشجویان دوره'
      columns={columns}
      data={data.rows}
      loading={loading}
      serverSide
      total={data.total}
      page={page}
      perPage={perPage}
      onPageChange={setPage}
      onPerPageChange={setPerPage}
      searchValue={search}
      onSearchChange={setSearch}
      exportName='course-students'
      noDataText='دانشجویی در این دوره ثبت‌نام نکرده است'
    />
  )
}

export const PaymentsTab = ({ courseId }) => {
  const { data, loading, error, reload } = useApi(() => api.get('/CoursePayment', { params: { CourseId: courseId } }), [courseId], {
    initialData: [],
    select: d => unwrapList(d)
  })
  return (
    <Fragment>
      {error ? (
        <ErrorCard text={error} onRetry={reload} />
      ) : (
        <PaymentsTable title='پرداخت‌های دوره' rows={data} loading={loading} />
      )}
      <WhoPaidView courseId={courseId} />
    </Fragment>
  )
}

const COMMENTS_PAGE = 8

const CommentEntry = ({ comment, courseId, refreshKey, onAccept, onReply, onEdit }) => {
  const [open, setOpen] = useState(false)
  const replies = comment._replies
  return (
    <div className='border-bottom pb-1 mb-1'>
      <CommentItem
        comment={comment}
        onAccept={onAccept}
        onReply={onReply}
        onEdit={onEdit}
        extra={
          <Button size='sm' color='flat-secondary' onClick={() => setOpen(o => !o)}>
            {open ? <ChevronUp size={14} className='me-50' /> : <ChevronDown size={14} className='me-50' />}
            {open ? 'بستن پاسخ‌ها' : replies ? `پاسخ‌ها (${formatNumber(replies)})` : 'پاسخ‌ها'}
          </Button>
        }
      />
      {open ? (
        <div className='ms-3 mt-1'>
          <CommentReplies courseId={courseId} commentId={comment._id} refreshKey={refreshKey} onAccept={acceptComment} onEdit={onEdit} />
        </div>
      ) : null}
    </div>
  )
}

export const CommentsTab = ({ courseId }) => {
  const { data, loading, error, reload } = useApi(() => api.get(`/Course/GetCourseCommnets/${courseId}`), [courseId], {
    initialData: [],
    select: d => unwrapList(d)
        .map(normalizeComment)
        .map(c => ({ ...c, _courseId: c._courseId || courseId }))
        .filter(c => !c._parentId)
  })
  const [modal, setModal] = useState({ open: false, mode: 'reply', comment: null })
  const [refreshKey, setRefreshKey] = useState(0)
  const [search, setSearch] = useState('')
  const [limit, setLimit] = useState(COMMENTS_PAGE)

  const onAccept = async c => {
    const ok = await acceptComment(c)
    if (ok) reload()
    return ok
  }
  const onSaved = () => {
    reload()
    setRefreshKey(k => k + 1)
  }

  if (error) return <ErrorCard text={error} onRetry={reload} />

  const q = search.trim().toLowerCase()
  const filtered = q ? data.filter(c => [c._title, c._describe, c._userName].some(v => String(v || '').toLowerCase().includes(q))) : data
  const pending = data.filter(c => !c._accept).length

  return (
    <Fragment>
      <Card>
        <CardHead
          title='نظرات دوره'
          subtitle={loading || !data.length ? null : `${formatNumber(data.length)} نظر ثبت شده${pending ? `؛ ${formatNumber(pending)} مورد در انتظار تایید` : ''}`}
        >
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder='جستجو در نظرات...' className='w-auto' />
        </CardHead>
        <CardBody className='pt-2'>
          {loading ? (
            <Loader />
          ) : !filtered.length ? (
            <EmptyState icon={MessageSquare} text={q ? 'نظری با این عبارت پیدا نشد' : 'هنوز نظری برای این دوره ثبت نشده است'} />
          ) : (
            <Fragment>
              {filtered.slice(0, limit).map(c => (
                <CommentEntry
                  key={c._id}
                  comment={c}
                  courseId={courseId}
                  refreshKey={refreshKey}
                  onAccept={onAccept}
                  onReply={x => setModal({ open: true, mode: 'reply', comment: x })}
                  onEdit={x => setModal({ open: true, mode: 'edit', comment: x })}
                />
              ))}
              {filtered.length > limit ? (
                <div className='text-center'>
                  <Button color='primary' outline size='sm' onClick={() => setLimit(l => l + COMMENTS_PAGE)}>
                    نمایش نظرات بیشتر
                  </Button>
                </div>
              ) : null}
            </Fragment>
          )}
        </CardBody>
      </Card>
      <CommentModal open={modal.open} toggle={() => setModal(m => ({ ...m, open: false }))} mode={modal.mode} comment={modal.comment} onSaved={onSaved} />
    </Fragment>
  )
}

export const SocialGroupsTab = ({ courseId, courseTitle }) => {
  const { data, loading, error, reload } = useApi(() => api.get('/CourseSocialGroup'), [courseId], {
    initialData: [],
    select: d => unwrapList(d).filter(g => String(g.courseId) === String(courseId))
  })
  const [modal, setModal] = useState({ open: false, editing: null })

  const columns = [
    {
      name: 'نام گروه',
      minWidth: '200px',
      sortable: true,
      selector: r => r.groupName,
      cell: r => <IconTitleCell icon={Share2} text={r.groupName} />
    },
    { name: 'لینک', minWidth: '200px', selector: r => r.groupLink, cell: r => <GroupLink href={r.groupLink} /> },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: r => (
        <RowActions
          items={[
            { label: 'باز کردن لینک', icon: ExternalLink, onClick: () => window.open(r.groupLink, '_blank', 'noopener'), hidden: !isUrl(r.groupLink) },
            { label: 'ویرایش', icon: Edit, onClick: () => setModal({ open: true, editing: r }) }
          ]}
        />
      )
    }
  ]

  if (error) return <ErrorCard text={error} onRetry={reload} />

  return (
    <Fragment>
      <DataTableCard
        title='گروه‌های اجتماعی'
        columns={columns}
        data={data}
        loading={loading}
        searchKeys={['groupName', 'groupLink']}
        exportName='course-social-groups'
        noDataText='هنوز گروه اجتماعی (تلگرام، واتساپ و …) برای این دوره ثبت نشده است'
        actions={
          <Button color='primary' onClick={() => setModal({ open: true, editing: null })}>
            <Plus size={14} className='me-50' />
            افزودن گروه
          </Button>
        }
      />
      <SocialGroupFormModal
        open={modal.open}
        toggle={() => setModal(m => ({ ...m, open: false }))}
        editing={modal.editing}
        fixedCourse={{ id: courseId, title: courseTitle }}
        onSaved={reload}
      />
    </Fragment>
  )
}

export const AssistantsTab = ({ courseId }) => {
  const { data, loading, error, reload } = useApi(() => api.get('/CourseAssistance'), [courseId], {
    initialData: [],
    select: d => unwrapList(d).filter(a => String(a.courseId ?? a.course?.courseId ?? a.course?.id) === String(courseId))
  })

  const nameOf = a => pick(a, 'assistanceName', 'userFullName', 'fullName', 'userName') || (a.user ? `${a.user.fName || ''} ${a.user.lName || ''}`.trim() : '') || `کاربر ${a.userId ?? ''}`

  const columns = [
    { name: 'دستیار', minWidth: '220px', grow: 2, maxWidth: '380px', selector: r => nameOf(r), cell: r => <PersonCell title={nameOf(r)} subtitle={r.userId ? <span className='ltr-text'>#{r.userId}</span> : null} /> },
    { name: 'تاریخ ثبت', minWidth: '130px', maxWidth: '170px', selector: r => pick(r, 'inserDate', 'insertDate') || '', cell: r => <span className='text-nowrap'>{formatDate(pick(r, 'inserDate', 'insertDate'))}</span> }
  ]

  if (error) return <ErrorCard text={error} onRetry={reload} />

  return (
    <DataTableCard
      title='دستیاران دوره'
      columns={columns}
      data={data}
      loading={loading}
      searchKeys={[nameOf]}
      exportName='course-assistants'
      noDataText='دستیاری برای این دوره ثبت نشده است'
      actions={
        <Button color='primary' outline tag={Link} to='/course-assistants'>
          <ExternalLink size={14} className='me-50' />
          مدیریت دستیاران
        </Button>
      }
    />
  )
}
