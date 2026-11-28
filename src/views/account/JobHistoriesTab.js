import { Fragment, useState } from 'react'
import { Button, Card, CardBody, CardHeader, CardText, CardTitle } from 'reactstrap'
import { Briefcase, Edit, Plus, Trash2 } from 'react-feather'

import { DataTableCard, ErrorState, RowActions, confirmDelete } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'

import JobHistoryFormModal from '@src/views/job-histories/JobHistoryFormModal'
import { HistoryCell, InWorkBadge, PeriodCell, UNAVAILABLE_TEXT, historyId, workPeriod } from '@src/views/job-histories/shared'
import { UnavailableState, allowMissing } from '@src/views/users/constants'

const JobHistoriesTab = () => {
  const { data, loading, error, reload } = useApi(() => allowMissing(api.get('/SharePanel/GetMyJobHistories')), [], {
    initialData: { list: [], unavailable: false },
    select: d => (d?.unavailable ? { list: [], unavailable: true } : { list: unwrapList(d), unavailable: false })
  })
  const [modal, setModal] = useState({ open: false, editing: null })
  const openCreate = () => setModal({ open: true, editing: null })

  const remove = async row => {
    if (!(await confirmDelete(`سابقه «${row.jobTitle || ''}»`))) return
    try {
      const res = ensureSuccess(await api.delete('/SharePanel/DeleteJobHistory', { params: { HistoryId: historyId(row) } }))
      notifySuccess(res, 'سابقه شغلی حذف شد')
      reload()
    } catch (e) {
      notifyError(e)
    }
  }

  const columns = [
    { name: 'سابقه شغلی', minWidth: '260px', sortable: true, selector: r => r.jobTitle || '', cell: r => <HistoryCell row={r} /> },
    {
      name: 'بازه زمانی',
      minWidth: '130px',
      maxWidth: '170px',
      sortable: true,
      selector: workPeriod,
      sortFunction: (a, b) => new Date(a.workStartDate || 0) - new Date(b.workStartDate || 0),
      cell: r => <PeriodCell row={r} />
    },
    {
      name: 'وضعیت',
      minWidth: '120px',
      maxWidth: '150px',
      selector: r => (r.inWork ? 'مشغول به کار' : 'پایان همکاری'),
      cell: r => <InWorkBadge row={r} />
    },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: r => (
        <RowActions
          items={[
            { label: 'ویرایش', icon: Edit, onClick: () => setModal({ open: true, editing: r }) },
            { label: 'حذف', icon: Trash2, color: 'danger', onClick: () => remove(r) }
          ]}
        />
      )
    }
  ]

  const addButton = (
    <Button color='primary' onClick={openCreate}>
      <Plus size={14} className='me-50' />
      افزودن سابقه
    </Button>
  )

  return (
    <Fragment>
      {data.unavailable || (error && !loading) ? (
        <Card>
          <CardHeader className='border-bottom'>
            <div>
              <CardTitle tag='h4'>سوابق شغلی من</CardTitle>
              <CardText className='font-small-3 text-muted mb-0 mt-25'>سوابق کاری شما در پروفایل عمومی نمایش داده می‌شود</CardText>
            </div>
          </CardHeader>
          <CardBody>
            {data.unavailable ? (
              <UnavailableState icon={Briefcase} title='سوابق شغلی به‌زودی' text={UNAVAILABLE_TEXT} />
            ) : (
              <ErrorState text={error} onRetry={reload} />
            )}
          </CardBody>
        </Card>
      ) : (
        <DataTableCard
          title='سوابق شغلی من'
          columns={columns}
          data={data.list}
          loading={loading}
          searchKeys={['jobTitle', 'companyName']}
          searchPlaceholder='جستجوی شغل یا شرکت...'
          exportName='my-job-histories'
          noDataText='هنوز سابقه شغلی ثبت نکرده‌اید'
          actions={addButton}
        />
      )}
      <JobHistoryFormModal open={modal.open} toggle={() => setModal(m => ({ ...m, open: !m.open }))} editing={modal.editing} onSaved={reload} />
    </Fragment>
  )
}

export default JobHistoriesTab
