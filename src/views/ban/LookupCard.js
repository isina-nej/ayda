import { forwardRef, useEffect, useImperativeHandle, useState } from 'react'
import { Alert, Badge, Button, Card, CardBody, CardHeader, CardTitle, Col, Form, FormFeedback, Input, Label, Row, Spinner } from 'reactstrap'
import { CheckCircle, Search, Slash, XOctagon } from 'react-feather'

import { EmptyState, ErrorState, SelectInput } from '@src/components'
import api, { getErrorMessage } from '@src/services/api'
import { formatNumber } from '@src/utility/format'

import { validateBanValue } from './NewBanModal'
import { BAN_TYPES, NodeList, normalizeCluster } from './utils'

const LookupCard = forwardRef(({ onBan }, ref) => {
  const [type, setType] = useState('ip')
  const [value, setValue] = useState('')
  const [touched, setTouched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [pending, setPending] = useState(null)

  const run = async (t = type, v = value) => {
    setTouched(true)
    if (validateBanValue(t, v)) return
    setLoading(true)
    setError(null)
    try {
      const res = await api.get('/Ban/Lookup', { params: { type: t, value: String(v).trim() } })
      setResult({ type: t, value: String(v).trim(), cluster: normalizeCluster(res.data), raw: res.data })
    } catch (e) {
      setResult(null)
      setError(getErrorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  useImperativeHandle(ref, () => ({
    lookup: (t, v) => {
      setType(t)
      setValue(String(v ?? ''))
      setPending({ t, v })
    }
  }))

  useEffect(() => {
    if (pending) {
      run(pending.t, pending.v)
      setPending(null)
    }
  }, [pending])

  const err = touched ? validateBanValue(type, value) : null
  const cluster = result?.cluster
  const seedBanned = cluster?.nodes.find(n => String(n.value) === String(result?.value) && n.type === result?.type)?.banned
  const banned = seedBanned ?? cluster?.banned

  return (
    <Card>
      <CardHeader className='border-bottom'>
        <div>
          <CardTitle tag='h4'>جستجوی هویت</CardTitle>
          <p className='font-small-3 text-muted mb-0 mt-25'>وضعیت مسدودی یک IP یا کاربر و خوشه هویت‌های مرتبط با آن</p>
        </div>
      </CardHeader>
      <CardBody className='pt-2'>
        <Form
          onSubmit={e => {
            e.preventDefault()
            run()
          }}
        >
          <Row className='gy-1 align-items-end'>
            <Col md={3} xs={12}>
              <Label className='form-label'>نوع</Label>
              <SelectInput options={BAN_TYPES} value={type} onChange={v => setType(v)} isSearchable={false} />
            </Col>
            <Col md={6} xs={12}>
              <Label className='form-label' for='lookupValue'>
                {type === 'ip' ? 'آدرس IP' : 'شناسه کاربر'}
              </Label>
              <Input id='lookupValue' dir='ltr' value={value} invalid={!!err} onChange={e => setValue(e.target.value)} placeholder={type === 'ip' ? '203.0.113.9' : '123'} />
              {err ? <FormFeedback>{err}</FormFeedback> : null}
            </Col>
            <Col md={3} xs={12} className={err ? 'align-self-center' : ''}>
              <Button type='submit' color='primary' block disabled={loading} className='text-nowrap'>
                {loading ? <Spinner size='sm' className='me-50' /> : <Search size={14} className='me-50' />}
                جستجو
              </Button>
            </Col>
          </Row>
        </Form>

        {error ? <ErrorState text={error} onRetry={() => run()} /> : null}

        {!cluster && !error && !loading ? (
          <EmptyState icon={Search} text='یک آدرس IP یا شناسه کاربر وارد کنید تا وضعیت و هویت‌های مرتبط آن نمایش داده شود.' />
        ) : null}

        {cluster ? (
          <div className='mt-2'>
            <Alert color={banned ? 'danger' : 'success'}>
              <div className='alert-body d-flex align-items-center justify-content-between flex-wrap gap-1'>
                <span className='d-flex align-items-center flex-wrap gap-25'>
                  {banned ? <XOctagon size={16} className='me-25' /> : <CheckCircle size={16} className='me-25' />}
                  <span>{result.type === 'ip' ? 'آدرس' : 'کاربر'}</span>
                  <span dir='ltr' className='fw-bolder'>
                    {result.value}
                  </span>
                  <span>{banned ? 'در حال حاضر مسدود است.' : 'مسدود نیست.'}</span>
                </span>
                {!banned && onBan ? (
                  <Button size='sm' color='danger' onClick={() => onBan({ type: result.type, value: result.value })}>
                    <Slash size={14} className='me-50' />
                    مسدودسازی
                  </Button>
                ) : null}
              </div>
            </Alert>
            <div className='d-flex flex-wrap align-items-center gap-50 mb-1'>
              <h6 className='mb-0 fw-bolder me-50'>خوشه مرتبط</h6>
              <Badge color='light-primary' pill>
                {formatNumber(cluster.userCount)} کاربر
              </Badge>
              <Badge color='light-info' pill>
                {formatNumber(cluster.ipCount)} IP
              </Badge>
              <Badge color='light-danger' pill>
                {formatNumber(cluster.bannedCount)} مسدود
              </Badge>
              {cluster.capped ? (
                <Badge color='light-warning' pill>
                  فهرست ناقص (سقف ایمنی)
                </Badge>
              ) : null}
            </div>
            <div style={{ maxHeight: 260, overflowY: 'auto' }}>
              <NodeList nodes={cluster.nodes} showBanned />
            </div>
          </div>
        ) : null}
      </CardBody>
    </Card>
  )
})

export default LookupCard
