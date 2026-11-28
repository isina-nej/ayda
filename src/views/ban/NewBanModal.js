import { useEffect, useState } from 'react'
import { Alert, Badge, Button, Col, Form, FormFeedback, Input, Label, Modal, ModalBody, ModalHeader, Row, Spinner } from 'reactstrap'
import { AlertTriangle, ChevronLeft, Eye, Slash } from 'react-feather'

import { DateInput, SelectInput } from '@src/components'
import api, { ensureSuccess, getErrorMessage, notifySuccess } from '@src/services/api'
import { formatNumber } from '@src/utility/format'

import { BAN_TYPES, NodeList, normalizeCluster } from './utils'

const IP_RE = /^(\d{1,3}(\.\d{1,3}){3}|[0-9a-fA-F:]+:[0-9a-fA-F:.]*)$/

export const validateBanValue = (type, value) => {
  const v = String(value || '').trim()
  if (!type) return 'نوع را انتخاب کنید'
  if (!v) return 'مقدار الزامی است'
  if (type === 'ip' && !IP_RE.test(v)) return 'آدرس IP معتبر نیست'
  return null
}

const empty = { type: 'ip', value: '', message: '', reason: '', expiresAt: '', force: false }

const NewBanModal = ({ open, toggle, initial, onCreated }) => {
  const [form, setForm] = useState(empty)
  const [touched, setTouched] = useState(false)
  const [preview, setPreview] = useState(null)
  const [previewing, setPreviewing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [conflict, setConflict] = useState(false)

  useEffect(() => {
    if (open) {
      setForm({ ...empty, ...(initial || {}) })
      setTouched(false)
      setPreview(null)
      setError(null)
      setConflict(false)
    }
  }, [open])

  const set = (key, value) => setForm(f => ({ ...f, [key]: value }))
  const valueError = validateBanValue(form.type, form.value)
  const previewValid = preview && preview.type === form.type && preview.value === form.value.trim()

  const runPreview = async () => {
    setTouched(true)
    if (valueError) return
    setPreviewing(true)
    setError(null)
    setConflict(false)
    try {
      const res = ensureSuccess(await api.post('/Ban/Preview', { type: form.type, value: form.value.trim() }))
      const cluster = normalizeCluster(res.data)
      setPreview({ type: form.type, value: form.value.trim(), cluster })
      if (cluster.capped) set('force', false)
    } catch (e) {
      setPreview(null)
      setError(getErrorMessage(e))
    } finally {
      setPreviewing(false)
    }
  }

  const submit = async e => {
    e.preventDefault()
    setTouched(true)
    if (valueError || !previewValid) return
    if (form.expiresAt && new Date(form.expiresAt) <= new Date()) {
      setError('تاریخ انقضا باید در آینده باشد')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const body = {
        type: form.type,
        value: form.value.trim(),
        message: form.message.trim() || undefined,
        reason: form.reason.trim() || undefined,
        expiresAt: form.expiresAt || undefined,
        force: !!form.force
      }
      const res = ensureSuccess(await api.post('/Ban/Create', body))
      notifySuccess(res, 'مسدودسازی انجام شد')
      toggle()
      onCreated?.()
    } catch (err) {
      if (err?.response?.status === 409) setConflict(true)
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const cluster = previewValid ? preview.cluster : null

  return (
    <Modal isOpen={open} toggle={toggle} className='modal-dialog-centered' size='lg'>
      <ModalHeader className='bg-transparent' toggle={toggle}></ModalHeader>
      <ModalBody className='px-sm-5 mx-50 pb-5'>
        <div className='text-center mb-2'>
          <h1 className='mb-1'>مسدودسازی جدید</h1>
          <p className='mb-0'>ابتدا خوشه هویت‌های مرتبط را پیش‌نمایش کنید، سپس مسدودسازی را تأیید کنید.</p>
        </div>
        <div className='d-flex justify-content-center align-items-center flex-wrap gap-1 mb-2'>
          {[
            { n: 1, label: 'پیش‌نمایش خوشه', done: !!cluster },
            { n: 2, label: 'تأیید مسدودسازی', done: false }
          ].map((step, i) => (
            <div key={step.n} className='d-flex align-items-center'>
              {i ? <ChevronLeft size={16} className='text-muted me-1' /> : null}
              <Badge color={step.done ? 'success' : (i === 0 && !cluster) || (i === 1 && cluster) ? 'primary' : 'light-secondary'} pill className='me-50'>
                {formatNumber(step.n)}
              </Badge>
              <span className={step.done || (i === 0 && !cluster) || (i === 1 && cluster) ? 'fw-bolder' : 'text-muted'}>{step.label}</span>
            </div>
          ))}
        </div>
        <Form onSubmit={submit}>
          <Row className='gy-1'>
            <Col md={4} xs={12}>
              <Label className='form-label'>نوع</Label>
              <SelectInput options={BAN_TYPES} value={form.type} onChange={v => set('type', v)} isSearchable={false} />
            </Col>
            <Col md={8} xs={12}>
              <Label className='form-label' for='banValue'>
                {form.type === 'ip' ? 'آدرس IP' : 'شناسه کاربر'}
              </Label>
              <div className='d-flex gap-1'>
                <div className='flex-grow-1'>
                  <Input
                    id='banValue'
                    dir='ltr'
                    value={form.value}
                    placeholder={form.type === 'ip' ? '203.0.113.9' : '123'}
                    invalid={touched && !!valueError}
                    onChange={e => set('value', e.target.value)}
                  />
                  {touched && valueError ? <FormFeedback>{valueError}</FormFeedback> : null}
                </div>
                <div>
                  <Button type='button' color='primary' outline className='text-nowrap' onClick={runPreview} disabled={previewing}>
                    {previewing ? <Spinner size='sm' /> : <Eye size={14} />}
                    <span className='ms-50'>پیش‌نمایش</span>
                  </Button>
                </div>
              </div>
            </Col>

            {cluster ? (
              <Col xs={12}>
                <div className='border rounded p-1'>
                  <div className='d-flex flex-wrap align-items-center gap-50 mb-1'>
                    <h6 className='mb-0 fw-bolder me-50'>هویت‌هایی که مسدود می‌شوند</h6>
                    <Badge color='light-primary' pill>
                      {formatNumber(cluster.userCount)} کاربر
                    </Badge>
                    <Badge color='light-info' pill>
                      {formatNumber(cluster.ipCount)} IP
                    </Badge>
                    <Badge color='light-secondary' pill>
                      مجموع {formatNumber(cluster.total)}
                    </Badge>
                  </div>
                  {cluster.capped ? (
                    <Alert color='warning' className='mb-1'>
                      <div className='alert-body d-flex align-items-center'>
                        <AlertTriangle size={15} className='me-50' />
                        <span>
                          اندازه خوشه از سقف ایمنی{cluster.cap ? ` (${formatNumber(cluster.cap)})` : ''} بیشتر است و فهرست کامل نیست. برای ثبت باید «اجبار» را فعال کنید.
                        </span>
                      </div>
                    </Alert>
                  ) : null}
                  <div style={{ maxHeight: 180, overflowY: 'auto' }}>
                    <NodeList nodes={cluster.nodes} />
                  </div>
                </div>
              </Col>
            ) : preview ? (
              <Col xs={12}>
                <Alert color='secondary' className='mb-0'>
                  <div className='alert-body'>نوع یا مقدار تغییر کرده است؛ دوباره پیش‌نمایش بگیرید.</div>
                </Alert>
              </Col>
            ) : null}

            <Col md={6} xs={12}>
              <Label className='form-label' for='banReason'>
                دلیل <small className='text-muted'>(فقط برای مدیران)</small>
              </Label>
              <Input id='banReason' value={form.reason} onChange={e => set('reason', e.target.value)} placeholder='مثلاً اسپم با چند حساب' />
            </Col>
            <Col md={6} xs={12}>
              <Label className='form-label'>
                تاریخ انقضا <small className='text-muted'>(خالی یعنی دائمی)</small>
              </Label>
              <DateInput value={form.expiresAt} onChange={v => set('expiresAt', v)} enableTime placeholder='دائمی' options={{ minDate: 'today' }} />
            </Col>
            <Col xs={12}>
              <Label className='form-label' for='banMessage'>
                پیام به کاربر <small className='text-muted'>(اختیاری)</small>
              </Label>
              <Input id='banMessage' type='textarea' rows={2} value={form.message} onChange={e => set('message', e.target.value)} placeholder='در صورت خالی بودن، پیام پیش‌فرض نمایش داده می‌شود' />
            </Col>
            {cluster?.capped || conflict || form.force ? (
              <Col xs={12}>
                <div className='form-switch form-check-danger form-check'>
                  <Input type='switch' id='banForce' checked={form.force} onChange={e => set('force', e.target.checked)} />
                  <Label className='form-check-label' for='banForce'>
                    اجبار: ثبت حتی اگر خوشه از سقف ایمنی بزرگ‌تر باشد
                  </Label>
                </div>
              </Col>
            ) : null}

            {error ? (
              <Col xs={12}>
                <Alert color='danger' className='mb-0'>
                  <div className='alert-body'>
                    {error}
                    {conflict ? <div className='mt-25'>خوشه بزرگ‌تر از سقف مجاز است؛ برای ادامه گزینه «اجبار» را فعال کنید.</div> : null}
                  </div>
                </Alert>
              </Col>
            ) : null}
          </Row>
          {!previewValid ? <p className='text-center text-muted font-small-3 mt-2 mb-0'>برای فعال شدن دکمه تأیید، ابتدا پیش‌نمایش بگیرید.</p> : null}
          <div className='text-center mt-2 pt-50'>
            <Button type='submit' color='danger' className='me-1' disabled={saving || !previewValid || (cluster?.capped && !form.force)}>
              {saving ? <Spinner size='sm' className='me-50' /> : <Slash size={14} className='me-50' />}
              تأیید و مسدودسازی
            </Button>
            <Button type='button' color='secondary' outline onClick={toggle} disabled={saving}>
              انصراف
            </Button>
          </div>
        </Form>
      </ModalBody>
    </Modal>
  )
}

export default NewBanModal
