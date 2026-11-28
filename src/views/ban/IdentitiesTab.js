import { useState } from 'react'
import { Col, Label, Row } from 'reactstrap'
import { Search, Unlock } from 'react-feather'

import { DataTableCard, RowActions, SelectInput, StatusBadge, confirmAction } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList, unwrapTotal } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDateTime } from '@src/utility/format'

import { Clamp, CreatedCell, ExpiryCell, IdentityCell, SourceBadge, createdOf, identityKey, isActiveBan } from './utils'

const activeOptions = [
  { value: '', label: 'همه وضعیت‌ها' },
  { value: 'true', label: 'فعال' },
  { value: 'false', label: 'رفع‌شده / منقضی' }
]
const typeOptions = [
  { value: '', label: 'همه انواع' },
  { value: 'ip', label: 'IP' },
  { value: 'user', label: 'کاربر' }
]
const sourceOptions = [
  { value: '', label: 'همه منابع' },
  { value: 'manual', label: 'دستی' },
  { value: 'rate_limit', label: 'محدودیت نرخ' }
]

const valueOf = i => i?.value ?? i?.ip ?? i?.userId ?? String(identityKey(i)).replace(/^(ip|user)_/, '')
const typeOf = i => i?.type ?? i?.kind ?? (String(identityKey(i)).startsWith('ip_') ? 'ip' : String(identityKey(i)).startsWith('user_') ? 'user' : undefined)

const IdentitiesTab = ({ onChanged, onLookup, refreshKey }) => {
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)
  const [filters, setFilters] = useState({ active: 'true', type: '', source: '' })

  const { data, loading, reload } = useApi(
    () => api.get('/Ban/Identities', {
        params: { page, pageSize: perPage, active: filters.active || undefined, type: filters.type || undefined, source: filters.source || undefined }
      }),
    [page, perPage, filters, refreshKey],
    {
      initialData: { list: [], total: 0 },
      select: d => {
        const list = unwrapList(d, 'identities')
        return { list, total: unwrapTotal(d, list) }
      }
    }
  )

  const setFilter = (key, value) => {
    setFilters(f => ({ ...f, [key]: value ?? '' }))
    setPage(1)
  }

  const lift = async i => {
    const key = identityKey(i)
    const ok = await confirmAction({ title: 'رفع مسدودیت', text: `مسدودیت «${key}» برداشته شود؟ (سایر هویت‌های پرونده مسدود می‌مانند)`, confirmText: 'بله، رفع شود', danger: true })
    if (!ok) return
    try {
      const res = ensureSuccess(await api.post('/Ban/Lift', { key }))
      notifySuccess(res, 'مسدودیت برداشته شد')
      if (onChanged) onChanged()
      else reload()
    } catch (e) {
      notifyError(e)
    }
  }

  const columns = [
    {
      name: 'هویت',
      minWidth: '160px',
      maxWidth: '260px',
      selector: i => identityKey(i),
      cell: i => <IdentityCell type={typeOf(i)} value={valueOf(i)} />
    },
    {
      name: 'دلیل و پیام',
      minWidth: '180px',
      selector: i => i.reason || '',
      cell: i => (
        <div className='d-flex flex-column py-50' style={{ minWidth: 0 }}>
          {i.reason ? <Clamp title={i.reason}>{i.reason}</Clamp> : <span className='text-muted'>بدون توضیح</span>}
          <Clamp tag='small' className='text-muted' title={i.message || undefined}>
            {i.message ? `پیام: ${i.message}` : 'پیام پیش‌فرض سیستم'}
          </Clamp>
        </div>
      )
    },
    { name: 'منبع', width: '110px', selector: i => i.source || '', cell: i => <SourceBadge source={i.source} /> },
    { name: 'ثبت', width: '160px', selector: i => formatDateTime(createdOf(i)), cell: i => <CreatedCell row={i} /> },
    { name: 'انقضا', width: '130px', selector: i => (i.expiresAt ? formatDateTime(i.expiresAt) : 'دائمی'), cell: i => <ExpiryCell value={i.expiresAt} /> },
    { name: 'وضعیت', width: '90px', selector: i => (isActiveBan(i) ? 'مسدود' : 'رفع‌شده'), cell: i => <StatusBadge active={isActiveBan(i)} trueText='مسدود' falseText='رفع‌شده' trueColor='light-danger' /> },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: i => (
        <RowActions
          items={[
            { label: 'بررسی خوشه', icon: Search, onClick: () => onLookup?.({ type: typeOf(i), value: valueOf(i) }), hidden: !typeOf(i) },
            { label: 'رفع مسدودیت', icon: Unlock, color: 'danger', onClick: () => lift(i), hidden: !isActiveBan(i) }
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
      perPageOptions={[20, 50, 100, 200]}
      hideSearch
      exportName='banned-identities'
      noDataText='هویت مسدودی با این فیلترها یافت نشد'
      filters={
        <Row className='gy-1'>
          <Col md={4} xs={12}>
            <Label className='form-label'>وضعیت</Label>
            <SelectInput options={activeOptions} value={filters.active} onChange={v => setFilter('active', v)} isSearchable={false} />
          </Col>
          <Col md={4} xs={12}>
            <Label className='form-label'>نوع</Label>
            <SelectInput options={typeOptions} value={filters.type} onChange={v => setFilter('type', v)} isSearchable={false} />
          </Col>
          <Col md={4} xs={12}>
            <Label className='form-label'>منبع</Label>
            <SelectInput options={sourceOptions} value={filters.source} onChange={v => setFilter('source', v)} isSearchable={false} />
          </Col>
        </Row>
      }
    />
  )
}

export default IdentitiesTab
