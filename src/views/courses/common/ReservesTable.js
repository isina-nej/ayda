import { Fragment, useState } from 'react'
import { CheckCircle, Eye, Trash2 } from 'react-feather'

import { DataTableCard, RowActions, StatusBadge, confirmDelete } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess } from '@src/services/api'
import { formatDateTime } from '@src/utility/format'
import AcceptReserveModal from './AcceptReserveModal'
import { CourseLink, PersonCell } from './parts'

const ReservesTable = ({ rows = [], loading, reload, showCourse = true, teacherId, title, filters, actions, noDataText = 'رزروی ثبت نشده است' }) => {
  const [accepting, setAccepting] = useState(null)

  const remove = async r => {
    if (!(await confirmDelete(`رزرو «${r._studentName}»`))) return
    try {
      const res = ensureSuccess(await api.delete('/CourseReserve', { data: { id: r._id } }))
      notifySuccess(res, 'رزرو حذف شد')
      reload()
    } catch (e) {
      notifyError(e)
    }
  }

  const columns = [
    {
      name: 'دانشجو',
      minWidth: '200px',
      grow: 2,
maxWidth: '380px',
      sortable: true,
      selector: r => r._studentName,
      cell: r => <PersonCell title={r._studentName} subtitle={r._studentId ? <span className='ltr-text'>#{r._studentId}</span> : null} />
    },
    showCourse && {
      name: 'دوره',
      minWidth: '200px',
      sortable: true,
      selector: r => r._courseName,
      grow: 2,
maxWidth: '380px',
      cell: r => <CourseLink id={r._courseId} title={r._courseName} />
    },
    { name: 'تاریخ رزرو', sortable: true, minWidth: '150px', maxWidth: '190px', selector: r => r._date || '', cell: r => <span className='text-nowrap'>{formatDateTime(r._date)}</span> },
    {
      name: 'وضعیت',
      sortable: true,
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
            { label: 'تایید رزرو', icon: CheckCircle, color: 'success', hidden: r._accept, onClick: () => setAccepting(r) },
            { label: 'مشاهده دوره', icon: Eye, to: `/courses/${r._courseId}`, hidden: !showCourse || !r._courseId },
            { label: 'حذف رزرو', icon: Trash2, color: 'danger', onClick: () => remove(r) }
          ]}
        />
      )
    }
  ].filter(Boolean)

  return (
    <Fragment>
      <DataTableCard
        title={title}
        columns={columns}
        data={rows}
        loading={loading}
        searchKeys={['_studentName', '_courseName']}
        exportName='course-reserves'
        noDataText={noDataText}
        filters={filters}
        actions={actions}
      />
      <AcceptReserveModal open={!!accepting} toggle={() => setAccepting(null)} reserve={accepting} teacherId={teacherId} onSaved={reload} />
    </Fragment>
  )
}

export default ReservesTable
