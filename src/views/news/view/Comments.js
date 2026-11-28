import { Fragment, useEffect, useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Badge, Button, Card, CardBody, CardHeader, CardText, CardTitle, Col, FormFeedback, Input, Label, Spinner } from 'reactstrap'
import { Check, ChevronDown, ChevronUp, CornerDownLeft, Edit2, MessageSquare, RefreshCw, User, X } from 'react-feather'

import Avatar from '@components/avatar'
import { EmptyState, ErrorState, FormModal, Loader, UserAvatar, confirmAction } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDateTime, formatNumber } from '@src/utility/format'

const commentAuthor = c => c.userFullName || c.author || (c.userId ? `کاربر ${formatNumber(c.userId)}` : 'کاربر ناشناس')
const PAGE = 5
const commentDate = c => c.inserDate || c.insertDate || c.date

const acceptBadge = c => {
  if (c.accept === undefined || c.accept === null) return null
  return (
    <Badge color={c.accept ? 'light-success' : 'light-warning'} pill>
      {c.accept ? 'تایید شده' : 'در انتظار تایید'}
    </Badge>
  )
}

const EditCommentModal = ({ open, toggle, comment, onSave }) => {
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: { title: '', describe: '', accept: true } })

  useEffect(() => {
    if (open && comment) reset({ title: comment.title || '', describe: comment.describe || '', accept: comment.accept ?? true })
  }, [open, comment])

  const submit = async values => {
    setSaving(true)
    const ok = await onSave(comment, values)
    setSaving(false)
    if (ok) toggle()
  }

  return (
    <FormModal isOpen={open} toggle={toggle} title='ویرایش نظر' onSubmit={handleSubmit(submit)} loading={saving}>
      <Col xs={12}>
        <Label className='form-label' for='c-title'>
          عنوان <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='title'
          control={control}
          rules={{ required: 'عنوان الزامی است' }}
          render={({ field }) => <Input id='c-title' invalid={!!errors.title} {...field} />}
        />
        {errors.title && <FormFeedback>{errors.title.message}</FormFeedback>}
      </Col>
      <Col xs={12}>
        <Label className='form-label' for='c-describe'>
          متن نظر <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='describe'
          control={control}
          rules={{ required: 'متن نظر الزامی است' }}
          render={({ field }) => <Input id='c-describe' type='textarea' rows={4} invalid={!!errors.describe} {...field} />}
        />
        {errors.describe && <FormFeedback>{errors.describe.message}</FormFeedback>}
      </Col>
      <Col xs={12}>
        <div className='form-switch form-check-success'>
          <Controller
            name='accept'
            control={control}
            render={({ field }) => <Input type='switch' id='c-accept' checked={!!field.value} onChange={e => field.onChange(e.target.checked)} />}
          />
          <Label className='form-check-label ms-50' for='c-accept'>
            نظر تایید شده باشد
          </Label>
        </div>
      </Col>
    </FormModal>
  )
}

const CommentItem = ({ comment, replies, onAccept, onEdit, onLoadReplies, isReply }) => {
  const [open, setOpen] = useState(false)
  const [loadingReplies, setLoadingReplies] = useState(false)

  const toggleReplies = async () => {
    if (!open && onLoadReplies) {
      setLoadingReplies(true)
      await onLoadReplies(comment)
      setLoadingReplies(false)
    }
    setOpen(o => !o)
  }

  const named = comment.userFullName || comment.author
  const avatarColor = isReply ? 'light-info' : 'light-primary'

  return (
    <div className={isReply ? 'ms-3 ps-1 border-start mt-1' : 'border-bottom pb-1 mb-1'}>
      <div className='d-flex align-items-start'>
        {named ? (
          <UserAvatar name={named} color={avatarColor} className='me-75 flex-shrink-0' />
        ) : (
          <Avatar color={avatarColor} icon={<User size={14} />} className='me-75 flex-shrink-0' />
        )}
        <div className='flex-grow-1' style={{ minWidth: 0 }}>
          <div className='d-flex align-items-start justify-content-between gap-1'>
            <div style={{ minWidth: 0 }}>
              <div className='d-flex flex-wrap align-items-center gap-50 mb-25'>
                <h6 className='fw-bolder mb-0 text-break'>{comment.title || 'بدون عنوان'}</h6>
                {acceptBadge(comment)}
              </div>
              <small className='text-muted'>
                {commentAuthor(comment)} · {formatDateTime(commentDate(comment))}
              </small>
            </div>
            <div className='d-flex flex-shrink-0'>
              <Button size='sm' color='flat-success' className='btn-icon' title='تایید' onClick={() => onAccept(comment, true)}>
                <Check size={14} />
              </Button>
              <Button size='sm' color='flat-danger' className='btn-icon' title='رد' onClick={() => onAccept(comment, false)}>
                <X size={14} />
              </Button>
              <Button size='sm' color='flat-primary' className='btn-icon' title='ویرایش' onClick={() => onEdit(comment)}>
                <Edit2 size={14} />
              </Button>
            </div>
          </div>
          <p className='mb-50 mt-50 text-break' style={{ whiteSpace: 'pre-line' }}>
            {comment.describe || '—'}
          </p>
          {!isReply ? (
            <Button size='sm' color='flat-secondary' className='px-50' onClick={toggleReplies} disabled={loadingReplies}>
              {loadingReplies ? <Spinner size='sm' className='me-50' /> : open ? <ChevronUp size={14} className='me-50' /> : <ChevronDown size={14} className='me-50' />}
              {replies.length ? `پاسخ‌ها (${formatNumber(replies.length)})` : 'پاسخ‌ها'}
            </Button>
          ) : null}
          {open && !isReply ? (
            replies.length ? (
              replies.map(r => <CommentItem key={r.id} comment={r} replies={[]} onAccept={onAccept} onEdit={onEdit} isReply />)
            ) : (
              <div className='ms-3 mt-50 text-muted small'>
                <CornerDownLeft size={12} className='me-50' />
                پاسخی ثبت نشده است
              </div>
            )
          ) : null}
        </div>
      </div>
    </div>
  )
}

const NewsComments = ({ newsId }) => {
  const { data, setData, loading, error, reload } = useApi(() => api.get('/News/GetAdminNewsComments', { params: { NewsId: newsId } }), [newsId], {
    initialData: [],
    select: d => unwrapList(d)
  })
  const [editing, setEditing] = useState(null)
  const [visible, setVisible] = useState(PAGE)

  const { roots, childrenOf } = useMemo(() => {
    const list = data || []
    const map = {}
    list.forEach(c => {
      if (c.parentId) (map[c.parentId] = map[c.parentId] || []).push(c)
    })
    return { roots: list.filter(c => !c.parentId), childrenOf: map }
  }, [data])

  const loadReplies = async comment => {
    try {
      const res = await api.get('/News/GetAdminRepliesComments', { params: { CommentId: comment.id } })
      const replies = unwrapList(res.data).map(r => ({ ...r, parentId: r.parentId || comment.id }))
      if (replies.length) {
        setData(prev => {
          const ids = new Set((prev || []).map(c => c.id))
          return [...(prev || []), ...replies.filter(r => !ids.has(r.id))]
        })
      }
    } catch (e) {
    }
  }

  const update = async (comment, values) => {
    try {
      const body = {
        id: comment.id,
        newsId: comment.newsId || newsId,
        title: values.title ?? comment.title ?? '',
        describe: values.describe ?? comment.describe ?? '',
        accept: values.accept
      }
      const res = ensureSuccess(await api.put('/News/UpdateNewsComment', body))
      notifySuccess(res, 'نظر به‌روزرسانی شد')
      setData(prev => (prev || []).map(c => (c.id === comment.id ? { ...c, ...body } : c)))
      return true
    } catch (e) {
      notifyError(e)
      return false
    }
  }

  const setAccept = async (comment, accept) => {
    const ok = await confirmAction({
      title: accept ? 'تایید نظر' : 'رد نظر',
      text: comment.title || comment.describe,
      confirmText: accept ? 'تایید شود' : 'رد شود',
      danger: !accept
    })
    if (ok) update(comment, { accept })
  }

  const shown = roots.slice(0, visible)
  const remaining = roots.length - shown.length

  return (
    <Card>
      <CardHeader className='border-bottom'>
        <div>
          <CardTitle tag='h4'>نظرات کاربران</CardTitle>
          <CardText className='font-small-3 text-muted mb-0 mt-25'>
            {loading ? 'در حال بارگذاری...' : data?.length ? `${formatNumber(data.length)} نظر ثبت شده` : 'بدون نظر'}
          </CardText>
        </div>
        <Button size='sm' color='flat-primary' className='btn-icon' title='بارگذاری مجدد' onClick={reload} disabled={loading}>
          <RefreshCw size={14} />
        </Button>
      </CardHeader>
      <CardBody className='pt-2'>
        {loading ? (
          <Loader />
        ) : error ? (
          <ErrorState text={error} onRetry={reload} />
        ) : roots.length ? (
          <Fragment>
            {shown.map(c => (
              <CommentItem
                key={c.id}
                comment={c}
                replies={childrenOf[c.id] || []}
                onAccept={setAccept}
                onEdit={setEditing}
                onLoadReplies={loadReplies}
              />
            ))}
            {remaining > 0 ? (
              <div className='text-center'>
                <Button color='primary' outline size='sm' onClick={() => setVisible(v => v + (PAGE * 2))}>
                  نمایش نظرات بیشتر ({formatNumber(remaining)} نظر دیگر)
                </Button>
              </div>
            ) : null}
          </Fragment>
        ) : (
          <EmptyState text='هنوز نظری برای این خبر ثبت نشده است' icon={MessageSquare} />
        )}
      </CardBody>
      <EditCommentModal open={!!editing} toggle={() => setEditing(null)} comment={editing} onSave={update} />
    </Card>
  )
}

export default NewsComments
