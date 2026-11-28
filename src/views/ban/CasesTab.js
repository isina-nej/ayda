import { useState } from 'react'
import { Col, Row } from 'reactstrap'
import { Search, Unlock } from 'react-feather'

import { DataTableCard, RowActions, StatusBadge, confirmAction } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList, unwrapTotal } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDateTime, formatNumber } from '@src/utility/format'

import { Clamp, CreatedCell, ExpiryCell, IdentityCell, NodeList, ToolbarSelect, TypeBadge, byWhom, caseIdOf, caseInput, createdOf, isActiveBan, normalizeCluster } from './utils'

const activeOptions = [
  { value: '', label: 'همه پرونده‌ها' },
  { value: 'true', label: 'فعال' },
  { value: 'false', label: 'رفع‌شده / منقضی' }
]

const num = v => (v === null || v === undefined || v === '' || typeof v === 'object' || isNaN(Number(v)) ? null : Number(v))

const affected = c => {
  const counts = c?.counts && typeof c.counts === 'object' ? c.counts : c?.affected && typeof c.affected === 'object' && !Array.isArray(c.affected) ? c.affected : {}
  const users = num(counts.users ?? c?.affectedUsers ?? c?.userCount ?? c?.usersCount)
  const ips = num(counts.ips ?? c?.affectedIps ?? c?.ipCount ?? c?.ipsCount)
  const total = num(counts.total ?? c?.affectedCount ?? c?.total ?? (typeof c?.affected === 'number' ? c.affected : null)) ?? (users !== null || ips !== null ? (users || 0) + (ips || 0) : null)
  return { users, ips, total }
}

const ExpandedCase = ({ data: c }) => {
  const cluster = normalizeCluster(c)
  const input = caseInput(c)
  return (
    <div className='px-2 py-1 border-bottom bg-light-secondary'>
      <Row className='gy-1'>
        <Col lg={5} xs={12}>
          <ul className='list-unstyled mb-0'>
            <li className='mb-50'>
              <span className='fw-bolder me-25'>شناسه پرونده:</span>
              <span className='ltr-text'>{caseIdOf(c) ?? '—'}</span>
            </li>
            <li className='mb-50'>
              <span className='fw-bolder me-25'>ورودی:</span>
              <TypeBadge type={input.type} /> <span className='ltr-text ms-25'>{input.value ?? '—'}</span>
            </li>
            <li className='mb-50'>
              <span className='fw-bolder me-25'>دلیل:</span>
              {c.reason || '—'}
            </li>
            <li className='mb-50'>
              <span className='fw-bolder me-25'>ثبت:</span>
              {formatDateTime(createdOf(c))}
              {byWhom(c) ? ` توسط ${byWhom(c)}` : ''}
            </li>
            <li className='mb-50'>
              <span className='fw-bolder me-25'>پیام به کاربر:</span>
              {c.message || 'پیام پیش‌فرض سیستم'}
            </li>
            <li className='mb-50'>
              <span className='fw-bolder me-25'>انقضا:</span>
              {c.expiresAt ? formatDateTime(c.expiresAt) : 'دائمی'}
            </li>
            {c.liftedAt ? (
              <li className='mb-50'>
                <span className='fw-bolder me-25'>رفع مسدودیت:</span>
                {formatDateTime(c.liftedAt)}
              </li>
            ) : null}
          </ul>
        </Col>
        <Col lg={7} xs={12}>
          <h6 className='fw-bolder mb-75'>هویت‌های مرتبط</h6>
          <NodeList nodes={cluster.nodes} emptyText='جزئیات هویت‌ها در این پاسخ ارسال نشده است؛ برای مشاهده از ابزار جستجو استفاده کنید.' />
        </Col>
      </Row>
    </div>
  )
}

const CasesTab = ({ onChanged, onLookup, refreshKey }) => {
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [active, setActive] = useState('true')

  const { data, loading, reload } = useApi(
    () => api.get('/Ban/Cases', { params: { page, pageSize: perPage, active: active || undefined } }),
    [page, perPage, active, refreshKey],
    {
      initialData: { list: [], total: 0 },
      select: d => {
        const list = unwrapList(d, 'cases')
        return { list, total: unwrapTotal(d, list) }
      }
    }
  )

  const lift = async c => {
    const ok = await confirmAction({
      title: 'رفع مسدودیت پرونده',
      text: 'مسدودیت تمام هویت‌های این پرونده برداشته می‌شود. ادامه می‌دهید؟',
      confirmText: 'بله، رفع شود',
      danger: true
    })
    if (!ok) return
    try {
      const res = ensureSuccess(await api.post('/Ban/Lift', { caseId: caseIdOf(c) }))
      notifySuccess(res, 'مسدودیت پرونده برداشته شد')
      if (onChanged) onChanged()
      else reload()
    } catch (e) {
      notifyError(e)
    }
  }

  const columns = [
    {
      name: 'ورودی',
      minWidth: '150px',
      maxWidth: '240px',
      selector: c => `${caseInput(c).type}:${caseInput(c).value}`,
      cell: c => <IdentityCell type={caseInput(c).type} value={caseInput(c).value} />
    },
    {
      name: 'دلیل',
      minWidth: '150px',
      selector: c => c.reason || '',
      cell: c => (c.reason ? (
          <Clamp title={c.reason}>{c.reason}</Clamp>
        ) : (
          <span className='text-muted'>بدون توضیح</span>
        ))
    },
    {
      name: 'هویت‌ها',
      width: '100px',
      selector: c => affected(c).total ?? '',
      cell: c => {
        const a = affected(c)
        return (
          <div className='d-flex flex-column'>
            <span className='fw-bolder'>{formatNumber(a.total, '—')}</span>
            {a.users !== null || a.ips !== null ? (
              <small className='text-muted text-nowrap'>
                {formatNumber(a.users ?? 0)} کاربر · {formatNumber(a.ips ?? 0)} IP
              </small>
            ) : null}
          </div>
        )
      }
    },
    { name: 'ثبت', width: '150px', selector: c => formatDateTime(createdOf(c)), cell: c => <CreatedCell row={c} /> },
    { name: 'انقضا', width: '130px', selector: c => (c.expiresAt ? formatDateTime(c.expiresAt) : 'دائمی'), cell: c => <ExpiryCell value={c.expiresAt} /> },
    { name: 'وضعیت', width: '90px', selector: c => (isActiveBan(c) ? 'فعال' : 'رفع‌شده'), cell: c => <StatusBadge active={isActiveBan(c)} trueText='فعال' falseText='رفع‌شده' trueColor='light-danger' /> },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: c => (
        <RowActions
          items={[
            { label: 'بررسی خوشه', icon: Search, onClick: () => onLookup?.(caseInput(c)), hidden: !caseInput(c).type || caseInput(c).value === undefined },
            { label: 'رفع مسدودیت پرونده', icon: Unlock, color: 'danger', onClick: () => lift(c), hidden: !isActiveBan(c) }
          ]}
        />
      )
    }
  ]

  return (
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
      perPageOptions={[10, 20, 50, 100]}
      hideSearch
      exportName='ban-cases'
      noDataText={active === 'true' ? 'در حال حاضر پرونده مسدودسازی فعالی وجود ندارد' : 'پرونده‌ای یافت نشد'}
      expandableRows
      expandOnRowClicked
      expandableRowsComponent={ExpandedCase}
      actions={
        <ToolbarSelect
          options={activeOptions}
          value={active}
          onChange={v => {
            setActive(v ?? '')
            setPage(1)
          }}
          aria-label='فیلتر وضعیت'
        />
      }
    />
  )
}

export default CasesTab
