import { useEffect, useState } from 'react'
import { Alert, Badge, Input, Label, Modal, ModalBody, ModalHeader, Nav, NavItem, NavLink, Spinner, TabContent, TabPane } from 'reactstrap'
import { BookOpen, Clock, Info, Paperclip } from 'react-feather'

import { DetailItem, confirmAction } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDate, formatNumber } from '@src/utility/format'

import SessionHomework from './SessionHomework'
import SessionFiles, { extractSessionFiles } from './SessionFiles'
import { faDigits, lockValue, sessionId, sessionTitle, timeLabel } from './utils'

const SessionDetailModal = ({ open, toggle, session, onChanged }) => {
  const [locked, setLocked] = useState(false)
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState('details')
  const id = session ? sessionId(session) : undefined

  const {
    data: detail,
    loading: detailLoading,
    error: detailError,
    reload: reloadDetail
  } = useApi(() => {
    if (!open || id === undefined) return Promise.resolve({ data: null, status: 200 })
    return api.get('/Session/SessionDetail', { params: { SessionId: id } }).catch(e => (e?.response?.status === 404 ? { data: null, status: 404 } : Promise.reject(e)))
  }, [open, id])
  const info = detail && typeof detail === 'object' ? (detail.data && typeof detail.data === 'object' && !Array.isArray(detail.data) ? detail.data : detail) : {}
  const detailTitle = info.sessionTitle || info.title
  const detailDescribe = info.sessionDescribe || info.describe || info.description

  useEffect(() => {
    if (session) setLocked(lockValue(session))
  }, [session])

  useEffect(() => {
    if (open) setTab('details')
  }, [open])

  if (!session) return null

  const toggleLock = async () => {
    const next = !locked
    const ok = await confirmAction({
      title: next ? 'قفل حضور و غیاب' : 'باز کردن حضور و غیاب',
      text: next ? 'با فعال شدن این گزینه، دانشجویان غایب نمی‌توانند در حضور و غیاب این جلسه شرکت کنند.' : 'دانشجویان غایب می‌توانند در حضور و غیاب این جلسه شرکت کنند.'
    })
    if (!ok) return
    setSaving(true)
    try {
      const res = ensureSuccess(await api.put('/Schedual/LockToRiase', { active: next, id }))
      notifySuccess(res, 'وضعیت جلسه به‌روزرسانی شد')
      setLocked(next)
      onChanged({ ...session, lockToRaise: next })
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal isOpen={open} toggle={toggle} className='modal-dialog-centered' size={tab === 'details' ? undefined : 'lg'}>
      <ModalHeader className='bg-transparent' toggle={toggle}></ModalHeader>
      <ModalBody className='px-sm-5 mx-50 pb-4'>
        <div className='text-center mb-2'>
          <h3 className='mb-1 text-break'>{sessionTitle(session)}</h3>
          <Badge color={session.forming ? 'light-success' : 'light-warning'} pill>
            {session.forming ? 'تشکیل‌شده' : 'تشکیل‌نشده'}
          </Badge>
        </div>
        <Nav pills className='justify-content-center mb-2'>
          <NavItem>
            <NavLink active={tab === 'details'} onClick={() => setTab('details')}>
              <Info size={15} className='me-25' />
              جزئیات
            </NavLink>
          </NavItem>
          <NavItem>
            <NavLink active={tab === 'homework'} onClick={() => setTab('homework')}>
              <BookOpen size={15} className='me-25' />
              تکالیف
            </NavLink>
          </NavItem>
          <NavItem>
            <NavLink active={tab === 'files'} onClick={() => setTab('files')}>
              <Paperclip size={15} className='me-25' />
              فایل‌ها
            </NavLink>
          </NavItem>
        </Nav>
        <TabContent activeTab={tab}>
          <TabPane tabId='homework'>
            <SessionHomework sessionId={id} />
          </TabPane>
          <TabPane tabId='files'>
            <SessionFiles sessionId={id} files={extractSessionFiles(detail)} loading={detailLoading} error={detailError} reload={reloadDetail} />
          </TabPane>
          <TabPane tabId='details'>
        {detailLoading ? (
          <div className='text-center mb-1'>
            <Spinner size='sm' color='primary' />
          </div>
        ) : null}
        <ul className='list-unstyled mb-2'>
          {detailTitle ? <DetailItem label='عنوان جلسه'>{detailTitle}</DetailItem> : null}
          <DetailItem label='تاریخ'>{formatDate(session.startDate || session.date)}</DetailItem>
          <DetailItem label='ساعت'>
            <Clock size={13} className='me-25' />
            {timeLabel(session.startTime)} تا {timeLabel(session.endTime)}
          </DetailItem>
          {session.courseGroupId !== undefined ? (
            <DetailItem label='گروه دوره'>{session.courseGroupName || session.groupName || faDigits(session.courseGroupId)}</DetailItem>
          ) : null}
          {session.weekNumber !== undefined ? <DetailItem label='شماره هفته'>{formatNumber(session.weekNumber)}</DetailItem> : null}
          {session.rowEffect !== undefined ? <DetailItem label='ردیف اثر'>{formatNumber(session.rowEffect)}</DetailItem> : null}
          {detailDescribe ? (
            <li className='mb-75'>
              <span className='fw-bolder d-block mb-25'>توضیحات جلسه:</span>
              <span style={{ whiteSpace: 'pre-wrap' }}>{detailDescribe}</span>
            </li>
          ) : null}
          <DetailItem label='شناسه'>
            <small className='ltr-text'>{id ?? '—'}</small>
          </DetailItem>
        </ul>
        <div className='border rounded p-1'>
          <div className='d-flex align-items-center justify-content-between'>
            <div className='form-switch form-check-primary'>
              <Input type='switch' id='lockToRaise' checked={locked} onChange={toggleLock} disabled={saving || id === undefined} />
              <Label className='form-check-label ms-50 fw-bolder' for='lockToRaise'>
                قفل حضور و غیاب
              </Label>
            </div>
            {saving ? <Spinner size='sm' color='primary' /> : null}
          </div>
          <small className='text-muted d-block mt-50'>
            در حالت فعال، دانشجویان غایب نمی‌توانند در حضور و غیاب شرکت کنند؛ در حالت غیرفعال می‌توانند.
          </small>
        </div>
        {id === undefined ? (
          <Alert color='warning' className='mt-1 mb-0'>
            <div className='alert-body'>شناسه جلسه در پاسخ API موجود نیست؛ تغییر وضعیت ممکن نیست.</div>
          </Alert>
        ) : null}
          </TabPane>
        </TabContent>
      </ModalBody>
    </Modal>
  )
}

export default SessionDetailModal
