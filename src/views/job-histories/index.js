import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, CardBody, Col, Input, Label, Modal, ModalBody, ModalHeader, Row, Spinner } from 'reactstrap'
import { Briefcase, Eye, Home, Trash2, UserCheck } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import StatsHorizontal from '@components/widgets/stats/StatsHorizontal'
import { AvatarCell, DataTableCard, EntityAvatar, ErrorState, Loader, RowActions, StatusBadge, confirmDelete } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDate, formatNumber } from '@src/utility/format'

import { UnavailableState, allowMissing } from '@src/views/users/constants'
import { HistoryCell, InWorkBadge, PeriodCell, UNAVAILABLE_TEXT, externalUrl, historyId, historyUserName, isShownOnIndex, workPeriod } from './shared'

const DetailRow = ({ label, children }) => (
  <li className='d-flex align-items-start py-75 border-bottom'>
    <span className='fw-bolder text-nowrap me-1' style={{ minWidth: 120 }}>
      {label}
    </span>
    <span className='text-break' style={{ minWidth: 0 }}>
      {children === null || children === undefined || children === '' ? <span className='text-muted'>—</span> : children}
    </span>
  </li>
)

const ExternalLink = ({ href }) => {
  const url = externalUrl(href)
  return url ? (
    <a href={url} target='_blank' rel='noopener noreferrer' dir='ltr' className='d-inline-block text-break'>
      {href}
    </a>
  ) : null
}

const DetailModal = ({ open, row, toggle }) => {
  const id = historyId(row)
  const { data, loading } = useApi(() => (id ? allowMissing(api.get('/SharePanel/GetJobHistory', { params: { HistoryId: id } })) : Promise.resolve(null)), [id], {
    select: d => {
      if (!d || d.unavailable) return null
      if (Array.isArray(d)) return d[0] || null
      return typeof d === 'object' ? (d.data && !d.jobTitle ? d.data : d) : null
    }
  })
  const item = { ...(row || {}), ...(data || {}) }

  return (
    <Modal isOpen={open} toggle={toggle} className='modal-dialog-centered'>
      <ModalHeader className='bg-transparent' toggle={toggle}></ModalHeader>
      <ModalBody className='px-sm-4 mx-50 pb-4'>
        <div className='text-center mb-2'>
          <EntityAvatar icon={Briefcase} size='lg' color={item.inWork ? 'light-success' : 'light-secondary'} className='mb-1' />
          <h3 className='mb-50 text-break'>{item.jobTitle || 'سابقه شغلی'}</h3>
          <div className='d-flex align-items-center justify-content-center flex-wrap gap-50'>
            {item.companyName ? <span className='text-muted'>{item.companyName}</span> : null}
            <InWorkBadge row={item} />
          </div>
        </div>
        {loading && !data ? <Loader className='p-1' /> : null}
        <ul className='list-unstyled mb-0'>
          <DetailRow label='کاربر'>{item.userId ? <Link to={`/users/${item.userId}`}>{historyUserName(item)}</Link> : historyUserName(item)}</DetailRow>
          <DetailRow label='تاریخ شروع'>{item.workStartDate ? formatDate(item.workStartDate) : null}</DetailRow>
          <DetailRow label='تاریخ پایان'>{item.inWork ? 'اکنون' : item.workEndDate ? formatDate(item.workEndDate) : null}</DetailRow>
          <DetailRow label='وب‌سایت شرکت'>{item.companyWebSite ? <ExternalLink href={item.companyWebSite} /> : null}</DetailRow>
          <DetailRow label='لینکدین شرکت'>{item.companyLinkdin ? <ExternalLink href={item.companyLinkdin} /> : null}</DetailRow>
          <DetailRow label='نمایش در صفحه اصلی'>
            <StatusBadge active={isShownOnIndex(item)} trueText='بله' falseText='خیر' />
          </DetailRow>
        </ul>
        {item.aboutJob ? (
          <div className='mt-1'>
            <span className='fw-bolder d-block mb-50'>توضیحات</span>
            <p className='mb-0 text-break' style={{ whiteSpace: 'pre-line' }}>
              {item.aboutJob}
            </p>
          </div>
        ) : null}
        <div className='text-center mt-2'>
          <Button color='secondary' outline onClick={toggle}>
            بستن
          </Button>
        </div>
      </ModalBody>
    </Modal>
  )
}

const JobHistories = () => {
  const { data, setData, loading, error, reload } = useApi(() => allowMissing(api.get('/SharePanel/GetJobHistoriesAdmin')), [], {
    initialData: { list: [], unavailable: false },
    select: d => (d?.unavailable ? { list: [], unavailable: true } : { list: unwrapList(d), unavailable: false })
  })
  const list = data.list
  const [detail, setDetail] = useState({ open: false, row: null })
  const [busy, setBusy] = useState(null)

  const toggleShow = async row => {
    const id = historyId(row)
    const show = !isShownOnIndex(row)
    setBusy(id)
    try {
      const res = ensureSuccess(await api.post('/SharePanel/HistoryToIndex', null, { params: { JobId: id, show } }))
      notifySuccess(res, show ? 'سابقه در صفحه اصلی نمایش داده می‌شود' : 'سابقه از صفحه اصلی حذف شد')
      setData(d => ({ ...d, list: d.list.map(r => (historyId(r) === id ? { ...r, showInFirstPage: show, inIndex: show, isShow: show, show } : r)) }))
    } catch (e) {
      notifyError(e)
    } finally {
      setBusy(null)
    }
  }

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
    {
      name: 'کاربر',
      minWidth: '190px',
      maxWidth: '240px',
      sortable: true,
      selector: historyUserName,
      cell: r => <AvatarCell src={r.userPicture || r.pictureAddress} title={historyUserName(r)} to={r.userId ? `/users/${r.userId}` : undefined} />
    },
    { name: 'سابقه شغلی', minWidth: '250px', sortable: true, selector: r => r.jobTitle || '', cell: r => <HistoryCell row={r} /> },
    {
      name: 'بازه زمانی',
      minWidth: '130px',
      maxWidth: '160px',
      sortable: true,
      selector: workPeriod,
      sortFunction: (a, b) => new Date(a.workStartDate || 0) - new Date(b.workStartDate || 0),
      cell: r => <PeriodCell row={r} />
    },
    {
      name: 'وضعیت',
      minWidth: '120px',
      maxWidth: '140px',
      sortable: true,
      selector: r => (r.inWork ? 'مشغول به کار' : 'پایان همکاری'),
      cell: r => <InWorkBadge row={r} />
    },
    {
      name: 'صفحه اصلی',
      width: '110px',
      center: true,
      selector: r => (isShownOnIndex(r) ? 'بله' : 'خیر'),
      cell: r => {
        const id = historyId(r)
        return (
          <div className='d-flex align-items-center'>
            <div className='form-switch form-check-success'>
              <Input type='switch' id={`show-${id}`} checked={isShownOnIndex(r)} disabled={busy !== null} onChange={() => toggleShow(r)} aria-label='نمایش در صفحه اصلی' />
              <Label className='form-check-label' for={`show-${id}`} />
            </div>
            {busy === id ? <Spinner size='sm' className='ms-50' /> : null}
          </div>
        )
      }
    },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: r => (
        <RowActions
          items={[
            { label: 'مشاهده جزئیات', icon: Eye, onClick: () => setDetail({ open: true, row: r }) },
            { label: 'حذف', icon: Trash2, color: 'danger', onClick: () => remove(r) }
          ]}
        />
      )
    }
  ]

  const counts = {
    total: list.length,
    inWork: list.filter(r => r.inWork).length,
    shown: list.filter(isShownOnIndex).length
  }
  const statValue = v => <h3 className='fw-bolder mb-75 text-nowrap'>{loading ? '…' : formatNumber(v)}</h3>

  return (
    <Fragment>
      <Breadcrumbs title='سوابق شغلی' data={[{ title: 'مدیریت کاربران' }, { title: 'سوابق شغلی' }]} />
      {data.unavailable && !loading ? (
        <Card>
          <CardBody>
            <UnavailableState icon={Briefcase} title='سوابق شغلی به‌زودی' text={UNAVAILABLE_TEXT} />
          </CardBody>
        </Card>
      ) : error && !loading ? (
        <Card>
          <ErrorState text={error} onRetry={reload} />
        </Card>
      ) : (
        <Fragment>
          <Row className='match-height'>
            <Col md='4' sm='6'>
              <StatsHorizontal color='primary' statTitle='کل سوابق' icon={<Briefcase size={20} />} renderStats={statValue(counts.total)} />
            </Col>
            <Col md='4' sm='6'>
              <StatsHorizontal color='success' statTitle='مشغول به کار' icon={<UserCheck size={20} />} renderStats={statValue(counts.inWork)} />
            </Col>
            <Col md='4' sm='12'>
              <StatsHorizontal color='info' statTitle='نمایش در صفحه اصلی' icon={<Home size={20} />} renderStats={statValue(counts.shown)} />
            </Col>
          </Row>
          <DataTableCard
            columns={columns}
            data={list}
            loading={loading}
            searchKeys={[historyUserName, 'jobTitle', 'companyName']}
            searchPlaceholder='جستجوی کاربر، شغل، شرکت...'
            exportName='job-histories'
            noDataText='هنوز سابقه شغلی ثبت نشده است'
          />
        </Fragment>
      )}
      <DetailModal open={detail.open} row={detail.row} toggle={() => setDetail(d => ({ ...d, open: false }))} />
    </Fragment>
  )
}

export default JobHistories
