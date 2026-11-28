import { Badge, Button, Spinner } from 'reactstrap'
import { Check, CornerDownLeft, Edit } from 'react-feather'

import { UserAvatar, confirmAction } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDateTime } from '@src/utility/format'
import { normalizeComment } from './utils'

export const acceptComment = async comment => {
  const ok = await confirmAction({ title: 'تایید نظر', text: comment._title || comment._describe, confirmText: 'بله، تایید شود' })
  if (!ok) return false
  try {
    const res = ensureSuccess(await api.post('/Course/AcceptCourseComment', null, { params: { CommentCourseId: comment._id } }))
    notifySuccess(res, 'نظر تایید شد')
    return true
  } catch (e) {
    notifyError(e)
    return false
  }
}

export const CommentItem = ({ comment, onAccept, onReply, onEdit, compact, extra }) => (
  <div className='d-flex align-items-start mb-1'>
    <UserAvatar src={comment._userPicture} name={comment._userName} />
    <div className='flex-grow-1' style={{ minWidth: 0 }}>
      <div className='d-flex align-items-center flex-wrap gap-50'>
        <h6 className='fw-bolder mb-0 text-truncate'>{comment._userName}</h6>
        <small className='text-muted text-nowrap'>{formatDateTime(comment._date)}</small>
        <Badge color={comment._accept ? 'light-success' : 'light-warning'} pill>
          {comment._accept ? 'تایید شده' : 'در انتظار'}
        </Badge>
      </div>
      {comment._title ? <p className='fw-bold mb-25 mt-25'>{comment._title}</p> : null}
      <p className='mb-50 text-break'>{comment._describe}</p>
      {!compact && (
        <div className='d-flex gap-50 flex-wrap'>
          {!comment._accept && onAccept ? (
            <Button size='sm' color='success' outline onClick={() => onAccept(comment)}>
              <Check size={14} className='me-50' />
              تایید
            </Button>
          ) : null}
          {onReply ? (
            <Button size='sm' color='primary' outline onClick={() => onReply(comment)}>
              <CornerDownLeft size={14} className='me-50' />
              پاسخ
            </Button>
          ) : null}
          {onEdit ? (
            <Button size='sm' color='secondary' outline onClick={() => onEdit(comment)}>
              <Edit size={14} className='me-50' />
              ویرایش
            </Button>
          ) : null}
          {extra}
        </div>
      )}
    </div>
  </div>
)

export const CommentReplies = ({ courseId, commentId, onAccept, onEdit, refreshKey = 0 }) => {
  const { data, loading, error, reload } = useApi(() => api.get(`/Course/GetCourseReplyCommnets/${courseId}/${commentId}`), [courseId, commentId, refreshKey], {
    initialData: [],
    select: d => unwrapList(d).map(normalizeComment)
  })

  if (loading) {
    return (
      <div className='py-50 text-muted font-small-3'>
        <Spinner size='sm' color='primary' className='me-50' />
        در حال دریافت پاسخ‌ها...
      </div>
    )
  }
  if (error) {
    return (
      <div className='d-flex align-items-center gap-1 py-50'>
        <span className='text-danger font-small-3'>{error}</span>
        <Button size='sm' color='primary' outline onClick={reload}>
          تلاش مجدد
        </Button>
      </div>
    )
  }
  if (!data.length) return <p className='text-muted font-small-3 mb-0'>هنوز پاسخی برای این نظر ثبت نشده است.</p>
  return (
    <div className='ps-1 border-start border-2'>
      {data.map(r => (
        <CommentItem
          key={r._id}
          comment={{ ...r, _courseId: r._courseId || courseId }}
          onAccept={onAccept ? async c => (await onAccept(c)) && reload() : null}
          onEdit={onEdit}
        />
      ))}
    </div>
  )
}
