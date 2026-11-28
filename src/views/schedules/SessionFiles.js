import { useState } from 'react'
import { Button, Col, FormFeedback, Input, Label, ListGroup, ListGroupItem, Spinner } from 'reactstrap'
import { Download, FileText, Link2, Paperclip, Trash2, UploadCloud } from 'react-feather'

import { EmptyState, EntityAvatar, ErrorState, FormModal, Loader, confirmDelete } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, resolveImage, toFormData } from '@src/services/api'
import { formatDate } from '@src/utility/format'

const FILE_KEYS = ['sessionFiles', 'sessionFileDtos', 'sessionFile', 'files', 'fileDtos', 'attachments']

export const extractSessionFiles = detail => {
  if (!detail || typeof detail !== 'object') return []
  const root = detail.data && typeof detail.data === 'object' && !Array.isArray(detail.data) ? detail.data : detail
  for (const key of FILE_KEYS) if (Array.isArray(root[key])) return root[key]
  const fallback = Object.entries(root).find(([k, v]) => /file/i.test(k) && Array.isArray(v))
  return fallback ? fallback[1] : []
}

const rawAddress = f => f.fileAddress || f.address || f.fileUrl || f.url || f.filePath || f.path || ''
const fileUrl = f => resolveImage(rawAddress(f))
const fileName = f => f.fileName || f.name || f.title || (rawAddress(f) ? rawAddress(f).split('/').pop() : 'فایل')
const fileId = f => f.sessionFileId ?? f.id ?? f.fileId
const fileDate = f => f.insertDate || f.inserDate || f.createdAt

const isValidUrl = v => {
  try {
    const u = new URL(v)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch (e) {
    return false
  }
}

const SessionFiles = ({ sessionId, files, loading, error, reload }) => {
  const [uploading, setUploading] = useState(false)
  const [urlOpen, setUrlOpen] = useState(false)
  const [url, setUrl] = useState('')
  const [urlError, setUrlError] = useState('')
  const [savingUrl, setSavingUrl] = useState(false)
  const [deleting, setDeleting] = useState(null)

  const upload = async e => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    try {
      const res = ensureSuccess(await api.post('/Session/AddSessionFile', toFormData({ SessionId: sessionId, File: file })))
      notifySuccess(res, 'فایل جلسه بارگذاری شد')
      reload()
    } catch (err) {
      notifyError(err, 'بارگذاری فایل ناموفق بود')
    } finally {
      setUploading(false)
    }
  }

  const openUrl = () => {
    setUrl('')
    setUrlError('')
    setUrlOpen(true)
  }

  const submitUrl = async e => {
    e?.preventDefault?.()
    const value = url.trim()
    if (!isValidUrl(value)) {
      setUrlError('یک آدرس معتبر با http یا https وارد کنید')
      return
    }
    setSavingUrl(true)
    try {
      const res = ensureSuccess(await api.post('/Session/AddSessionFileWithUrl', null, { params: { SessionId: sessionId, Url: value } }))
      notifySuccess(res, 'لینک فایل به جلسه افزوده شد')
      setUrlOpen(false)
      reload()
    } catch (err) {
      notifyError(err, 'افزودن لینک ناموفق بود')
    } finally {
      setSavingUrl(false)
    }
  }

  const remove = async f => {
    const id = fileId(f)
    if (id === undefined || id === null) return
    if (!(await confirmDelete(`فایل «${fileName(f)}»`))) return
    setDeleting(id)
    try {
      const res = ensureSuccess(await api.delete('/Session/DeleteSessionFile', { data: { sessionFileId: id } }))
      notifySuccess(res, 'فایل جلسه حذف شد')
      reload()
    } catch (err) {
      notifyError(err, 'حذف فایل ناموفق بود')
    } finally {
      setDeleting(null)
    }
  }

  if (sessionId === undefined) {
    return <EmptyState text='شناسه جلسه در دسترس نیست؛ امکان مدیریت فایل‌ها وجود ندارد.' />
  }

  const list = files || []

  return (
    <div>
      <div className='d-flex justify-content-between align-items-center flex-wrap gap-50 mb-1'>
        <h6 className='fw-bolder mb-0'>فایل‌های جلسه</h6>
        <div className='d-flex gap-50'>
          <Button size='sm' color='outline-primary' onClick={openUrl}>
            <Link2 size={14} className='me-25' />
            افزودن با لینک
          </Button>
          <Button tag={Label} size='sm' color='primary' className='mb-0' disabled={uploading}>
            {uploading ? <Spinner size='sm' className='me-25' /> : <UploadCloud size={14} className='me-25' />}
            بارگذاری فایل
            <Input type='file' hidden onChange={upload} disabled={uploading} />
          </Button>
        </div>
      </div>

      {loading ? (
        <Loader className='py-3' />
      ) : error ? (
        <ErrorState text={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <EmptyState text='فایلی برای این جلسه ثبت نشده است.' icon={Paperclip} />
      ) : (
        <ListGroup flush>
          {list.map((f, i) => {
            const href = fileUrl(f)
            const id = fileId(f)
            return (
              <ListGroupItem key={id ?? i} className='d-flex align-items-center px-0 gap-50'>
                <EntityAvatar icon={FileText} color='light-info' className='me-50 flex-shrink-0' />
                <div className='flex-grow-1' style={{ minWidth: 0 }}>
                  <div className='text-truncate fw-bolder' title={fileName(f)}>
                    <span dir='ltr'>{fileName(f)}</span>
                  </div>
                  <small className='text-muted'>{fileDate(f) ? formatDate(fileDate(f)) : '—'}</small>
                </div>
                <div className='d-flex flex-shrink-0'>
                  {href ? (
                    <Button tag='a' href={href} target='_blank' rel='noreferrer' size='sm' color='flat-secondary' className='btn-icon' title='دانلود'>
                      <Download size={14} />
                    </Button>
                  ) : null}
                  <Button
                    size='sm'
                    color='flat-danger'
                    className='btn-icon'
                    title={id === undefined || id === null ? 'شناسه فایل موجود نیست' : 'حذف'}
                    disabled={id === undefined || id === null || deleting === id}
                    onClick={() => remove(f)}
                  >
                    {deleting === id ? <Spinner size='sm' /> : <Trash2 size={14} />}
                  </Button>
                </div>
              </ListGroupItem>
            )
          })}
        </ListGroup>
      )}

      <FormModal
        isOpen={urlOpen}
        toggle={() => setUrlOpen(false)}
        title='افزودن فایل با لینک'
        subtitle='آدرس مستقیم فایل را وارد کنید'
        onSubmit={submitUrl}
        loading={savingUrl}
        submitText='افزودن'
      >
        <Col xs={12}>
          <Label className='form-label' for='sessionFileUrl'>
            آدرس فایل <span className='text-danger'>*</span>
          </Label>
          <Input
            id='sessionFileUrl'
            dir='ltr'
            placeholder='https://example.com/file.pdf'
            value={url}
            invalid={!!urlError}
            onChange={e => {
              setUrl(e.target.value)
              if (urlError) setUrlError('')
            }}
          />
          {urlError ? <FormFeedback>{urlError}</FormFeedback> : null}
        </Col>
      </FormModal>
    </div>
  )
}

export default SessionFiles
