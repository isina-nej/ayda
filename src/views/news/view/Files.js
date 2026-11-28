import { useState } from 'react'
import { Button, Card, CardBody, CardHeader, CardTitle, Input, Label, ListGroup, ListGroupItem, Spinner } from 'reactstrap'
import { Download, FileText, Paperclip, Trash2, UploadCloud } from 'react-feather'

import { EmptyState, EntityAvatar, ErrorState, Loader, confirmDelete } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, resolveImage, toFormData, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDate } from '@src/utility/format'

const fileUrl = f => resolveImage(f.fileAddress || f.address || f.fileUrl || f.url || f.filePath || f.path)
const fileName = f => {
  const name = f.fileName || f.name || f.title
  if (name) return name
  const url = f.fileAddress || f.address || f.fileUrl || f.url || f.filePath || ''
  return url ? url.split('/').pop() : 'فایل'
}
const fileId = f => f.id ?? f.fileId ?? f.newsFileId

const NewsFiles = ({ newsId }) => {
  const [uploading, setUploading] = useState(false)
  const { data, loading, error, reload } = useApi(
    () => api.get('/News/GetNewsFileList', { params: { NewsId: newsId } }).catch(e => (e?.response?.status === 404 ? { data: [], status: 404 } : Promise.reject(e))),
    [newsId],
    { initialData: [], select: d => unwrapList(d) }
  )

  const upload = async e => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    try {
      const res = ensureSuccess(await api.post('/News/CreateNewsFile', toFormData({ File: file, NewsId: newsId })))
      notifySuccess(res, 'فایل بارگذاری شد')
      reload()
    } catch (err) {
      notifyError(err)
    } finally {
      setUploading(false)
    }
  }

  const remove = async f => {
    if (!(await confirmDelete(`فایل «${fileName(f)}»`))) return
    try {
      const res = ensureSuccess(await api.delete('/News/DeleteNewsFile', { params: { fileId: fileId(f) } }))
      notifySuccess(res, 'فایل حذف شد')
      reload()
    } catch (err) {
      notifyError(err)
    }
  }

  return (
    <Card>
      <CardHeader className='border-bottom'>
        <CardTitle tag='h4'>فایل‌های پیوست</CardTitle>
        <Button tag={Label} size='sm' color='primary' className='mb-0' disabled={uploading}>
          {uploading ? <Spinner size='sm' className='me-50' /> : <UploadCloud size={14} className='me-50' />}
          بارگذاری
          <Input type='file' hidden onChange={upload} disabled={uploading} />
        </Button>
      </CardHeader>
      <CardBody className='pt-1'>
        {loading ? (
          <Loader className='p-2' />
        ) : error ? (
          <ErrorState text={error} onRetry={reload} />
        ) : data?.length ? (
          <ListGroup flush>
            {data.map((f, i) => {
              const url = fileUrl(f)
              return (
                <ListGroupItem key={fileId(f) ?? i} className='d-flex align-items-center px-0 gap-50'>
                  <EntityAvatar icon={FileText} color='light-info' className='me-50 flex-shrink-0' />
                  <div className='flex-grow-1' style={{ minWidth: 0 }}>
                    <div className='text-truncate fw-bolder' title={fileName(f)}>
                      <span dir='ltr'>{fileName(f)}</span>
                    </div>
                    <small className='text-muted'>{f.insertDate ? formatDate(f.insertDate) : '—'}</small>
                  </div>
                  <div className='d-flex flex-shrink-0'>
                    {url ? (
                      <Button tag='a' href={url} target='_blank' rel='noreferrer' size='sm' color='flat-secondary' className='btn-icon' title='دانلود'>
                        <Download size={14} />
                      </Button>
                    ) : null}
                    <Button size='sm' color='flat-danger' className='btn-icon' title='حذف' onClick={() => remove(f)}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </ListGroupItem>
              )
            })}
          </ListGroup>
        ) : (
          <EmptyState text='هنوز فایلی به این خبر پیوست نشده است' icon={Paperclip} />
        )}
      </CardBody>
    </Card>
  )
}

export default NewsFiles
