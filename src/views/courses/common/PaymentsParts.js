import { Fragment, useState } from 'react'
import { Badge, Col, Modal, ModalBody, ModalHeader, Nav, NavItem, NavLink, Row } from 'reactstrap'
import { Eye } from 'react-feather'

import { DataTableCard, DetailItem, EmptyState, ErrorState, Loader, RowActions, StatusBadge } from '@src/components'
import api, { resolveImage, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDate, formatDateTime, formatNumber, formatPrice } from '@src/utility/format'
import { normalizeCourseUser, normalizePayment, pick, useStudentNames } from './utils'
import { ErrorCard, PersonCell, TruncText } from './parts'

const unwrapDetail = data => {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  const inner = [data.data, data.payment, data.coursePayment].find(x => x && typeof x === 'object' && !Array.isArray(x))
  return inner || data
}

export const PaymentDetailModal = ({ paymentId, toggle }) => {
  const { data, loading, error, reload } = useApi(() => (paymentId ? api.get(`/CoursePayment/${paymentId}`) : Promise.resolve({ data: null, status: 200 })), [paymentId])
  const raw = unwrapDetail(data)
  const p = raw && Object.keys(raw).length ? normalizePayment(raw) : null
  const image = p ? resolveImage(p._image) : null
  const note = p ? pick(p, 'describe', 'description', 'title') : null

  return (
    <Modal isOpen={!!paymentId} toggle={toggle} className='modal-dialog-centered' size={image ? 'lg' : undefined}>
      <ModalHeader className='bg-transparent' toggle={toggle}></ModalHeader>
      <ModalBody className='px-sm-5 mx-50 pb-5'>
        <div className='text-center mb-2'>
          <h1 className='mb-1'>جزئیات پرداخت</h1>
          {p && p._studentName ? <p className='mb-0'>{p._studentName}</p> : null}
        </div>
        {loading ? (
          <Loader />
        ) : error ? (
          <ErrorState text={error} onRetry={reload} />
        ) : !p ? (
          <EmptyState text='اطلاعات این پرداخت در دسترس نیست' />
        ) : (
          <Row className='gy-2'>
            <Col md={image ? 6 : 12}>
              <div className='d-flex align-items-center justify-content-between border rounded p-1 mb-1'>
                <div>
                  <small className='text-muted d-block'>مبلغ پرداختی</small>
                  <h4 className='fw-bolder mb-0 text-nowrap'>{p._paid !== undefined ? formatPrice(p._paid) : '—'}</h4>
                </div>
                <StatusBadge active={p._accept} trueText='تایید شده' falseText='در انتظار تایید' falseColor='light-warning' />
              </div>
              <ul className='list-unstyled mb-0'>
                <DetailItem label='دانشجو'>{p._studentName || (p._studentId !== undefined ? `کاربر ${p._studentId}` : '—')}</DetailItem>
                {p._courseName ? <DetailItem label='دوره'>{p._courseName}</DetailItem> : null}
                {p._groupName ? <DetailItem label='گروه'>{p._groupName}</DetailItem> : null}
                <DetailItem label='تاریخ پرداخت'>{formatDateTime(p._date)}</DetailItem>
                <DetailItem label='شماره پیگیری'>{p._invoice ? <span className='ltr-text'>{p._invoice}</span> : '—'}</DetailItem>
                {note ? <DetailItem label='توضیحات'>{note}</DetailItem> : null}
              </ul>
            </Col>
            {image ? (
              <Col md={6}>
                <small className='text-muted d-block mb-50'>تصویر رسید</small>
                <a href={image} target='_blank' rel='noreferrer'>
                  <img src={image} alt='رسید پرداخت' className='img-fluid rounded border' />
                </a>
              </Col>
            ) : null}
          </Row>
        )}
      </ModalBody>
    </Modal>
  )
}

export const PaymentsTable = ({ rows = [], loading, title, showCourse = false, exportName = 'course-payments' }) => {
  const [detailId, setDetailId] = useState(null)
  const data = useStudentNames(rows.map(normalizePayment))

  const columns = [
    { name: 'دانشجو', minWidth: '170px', grow: 2, maxWidth: '380px', sortable: true, selector: r => r._studentName, cell: r => <PersonCell title={r._studentName} subtitle={r._groupName} /> },
    showCourse && { name: 'دوره', minWidth: '160px', selector: r => r._courseName || '', cell: r => <TruncText text={r._courseName} /> },
    { name: 'مبلغ', sortable: true, minWidth: '110px', maxWidth: '160px', selector: r => r._paid, cell: r => <span className='text-nowrap fw-bolder'>{r._paid !== undefined ? formatPrice(r._paid) : '—'}</span> },
    {
      name: 'تاریخ',
      sortable: true,
      minWidth: '130px',
      maxWidth: '170px',
      selector: r => r._date || '',
      cell: r => (
        <div className='d-flex flex-column text-nowrap' style={{ minWidth: 0 }}>
          <span>{formatDate(r._date)}</span>
          {r._invoice ? (
            <small className='text-muted ltr-text text-truncate' title={r._invoice} style={{ maxWidth: '100%' }}>
              {r._invoice}
            </small>
          ) : (
            <small className='text-muted'>بدون کد پیگیری</small>
          )}
        </div>
      )
    },
    {
      name: 'وضعیت',
      minWidth: '100px',
      maxWidth: '130px',
      selector: r => (r._accept ? 'تایید شده' : 'در انتظار'),
      cell: r => <StatusBadge active={r._accept} trueText='تایید شده' falseText='در انتظار' falseColor='light-warning' />
    },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: r => <RowActions items={[{ label: 'مشاهده جزئیات', icon: Eye, onClick: () => setDetailId(r._id), hidden: !r._id }]} />
    }
  ].filter(Boolean)

  return (
    <Fragment>
      <DataTableCard
        title={title}
        columns={columns}
        data={data}
        loading={loading}
        searchKeys={['_studentName', '_invoice', '_groupName']}
        exportName={exportName}
        noDataText='هنوز پرداختی برای این دوره ثبت نشده است'
      />
      <PaymentDetailModal paymentId={detailId} toggle={() => setDetailId(null)} />
    </Fragment>
  )
}

const listLabel = key => (/not|un/i.test(key) ? 'پرداخت نکرده‌ها' : /done|pay|paid/i.test(key) ? 'پرداخت کرده‌ها' : 'سایر')
const paidDefaultOf = key => (/not|un/i.test(key) ? false : /done|pay|paid/i.test(key) ? true : undefined)

const toPayer = paidDefault => r => {
  const u = normalizeCourseUser(r)
  const p = normalizePayment(r)
  const explicitPaid = pick(r, 'peymentDone', 'paymentDone', 'isPaid', 'isPay')
  return { ...u, _amount: p._paid, _paidFlag: explicitPaid !== undefined ? !!explicitPaid : paidDefault }
}

const payerColumns = [
  { name: 'دانشجو', minWidth: '200px', grow: 2, maxWidth: '380px', sortable: true, selector: r => r._name, cell: r => <PersonCell title={r._name} subtitle={r._group} /> },
  { name: 'مبلغ', minWidth: '130px', maxWidth: '170px', selector: r => r._amount ?? '', cell: r => <span className='text-nowrap'>{r._amount !== undefined ? formatPrice(r._amount) : '—'}</span> },
  {
    name: 'پرداخت',
    minWidth: '120px',
    maxWidth: '140px',
    selector: r => (r._paidFlag ? 'پرداخت شده' : 'پرداخت نشده'),
    cell: r => (r._paidFlag === undefined ? '—' : <StatusBadge active={r._paidFlag} trueText='پرداخت شده' falseText='پرداخت نشده' falseColor='light-danger' />)
  }
]

const extractLists = data => {
  if (Array.isArray(data)) return [{ key: 'all', label: 'همه', rows: data }]
  const groups = data && typeof data === 'object' ? Object.entries(data).filter(([, v]) => Array.isArray(v)) : []
  if (groups.length) return groups.map(([key, rows]) => ({ key, label: listLabel(key), rows, paidDefault: paidDefaultOf(key) }))
  const list = unwrapList(data)
  return list.length ? [{ key: 'all', label: 'همه', rows: list }] : []
}

export const WhoPaidView = ({ courseId }) => {
  const { data, loading, error, reload } = useApi(() => api.get('/CoursePayment/ListOfWhoIsPay', { params: { CourseId: courseId } }), [courseId])
  const [selected, setSelected] = useState(0)

  if (error) return <ErrorCard text={error} onRetry={reload} />

  const lists = loading ? [] : extractLists(data)
  const current = lists[Math.min(selected, lists.length - 1)]
  const rows = current ? current.rows.map(toPayer(current.paidDefault)) : []

  return (
    <DataTableCard
      title='وضعیت پرداخت دانشجویان'
      headerRight={
        lists.length > 1 ? (
          <Nav pills className='mb-0'>
            {lists.map((l, i) => (
              <NavItem key={l.key}>
                <NavLink active={l === current} onClick={() => setSelected(i)} className='text-nowrap py-50'>
                  {l.label}
                  <Badge color={l === current ? 'light' : 'light-primary'} pill className={`ms-50 ${l === current ? 'text-primary' : ''}`}>
                    {formatNumber(l.rows.length)}
                  </Badge>
                </NavLink>
              </NavItem>
            ))}
          </Nav>
        ) : null
      }
      columns={payerColumns}
      data={rows}
      loading={loading}
      searchKeys={['_name', '_group']}
      exportName='who-paid'
      noDataText='اطلاعات پرداختی برای این دوره ثبت نشده است'
    />
  )
}
