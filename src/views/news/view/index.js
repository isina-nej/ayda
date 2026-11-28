import { Fragment, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Badge, Button, Card, CardBody, CardImg, CardText, CardTitle, Col, Row, Spinner } from 'reactstrap'
import { Edit, Eye, Heart, MessageSquare, Power, Star, ThumbsDown } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import { DetailItem, ErrorState, Loader, StatusBadge, UserAvatar, confirmAction } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, resolveImage, toFormData } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { describeToHtml, formatDate, formatDateTime, formatNumber } from '@src/utility/format'

import { unwrapNews } from '../utils'
import NewsComments from './Comments'
import NewsFiles from './Files'

const NewsView = () => {
  const { id } = useParams()
  const { data: news, setData, loading, error, reload } = useApi(() => api.get(`/News/${id}`), [id], { select: unwrapNews })
  const [toggling, setToggling] = useState(false)

  const toggleActive = async () => {
    const ok = await confirmAction({ title: news.active ? 'غیرفعال‌سازی خبر' : 'فعال‌سازی خبر', text: news.title, danger: !!news.active })
    if (!ok) return
    setToggling(true)
    try {
      const res = ensureSuccess(await api.put('/News/ActiveDeactiveNews', toFormData({ Active: !news.active, Id: id })))
      notifySuccess(res, news.active ? 'خبر غیرفعال شد' : 'خبر فعال شد')
      setData(n => ({ ...n, active: !n.active }))
    } catch (e) {
      notifyError(e)
    } finally {
      setToggling(false)
    }
  }

  if (loading) return <Loader />
  if (error || !news) {
    return (
      <Fragment>
        <Breadcrumbs title='جزئیات خبر' data={[{ title: 'اخبار', link: '/news' }, { title: 'جزئیات' }]} />
        <Card>
          <ErrorState text={error || 'خبر یافت نشد'} onRetry={reload} />
        </Card>
      </Fragment>
    )
  }

  const cover = resolveImage(news.currentImageAddress || news.currentImageAddressTumb)
  const html = describeToHtml(news.describe)
  const keywords = String(news.keyword || '')
    .split(/[,،]/)
    .map(k => k.trim())
    .filter(Boolean)
  const rate = news.newsRate || {}
  const views = news.currentView ?? news._count?.newsView

  return (
    <Fragment>
      <Breadcrumbs
        title='جزئیات خبر'
        data={[{ title: 'اخبار', link: '/news' }, { title: news.title || 'خبر' }]}
        actions={
          <Fragment>
            <Button color={news.active ? 'outline-danger' : 'outline-success'} onClick={toggleActive} disabled={toggling}>
              {toggling ? <Spinner size='sm' className='me-50' /> : <Power size={14} className='me-50' />}
              {news.active ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
            </Button>
            <Button color='primary' tag={Link} to={`/news/${id}/edit`}>
              <Edit size={14} className='me-50' />
              ویرایش
            </Button>
          </Fragment>
        }
      />
      <Row>
        <Col lg={8} xs={12}>
          <Card className='mb-2'>
            {cover ? <CardImg src={cover} className='img-fluid object-fit-cover' style={{ maxHeight: 420 }} top alt={news.title} /> : null}
            <CardBody>
              <CardTitle tag='h3' className='text-break'>{news.title || 'بدون عنوان'}</CardTitle>
              <div className='d-flex align-items-center'>
                <UserAvatar src={news.addUserProfileImage} name={news.addUserFullName} className='me-50' />
                <div>
                  <small className='text-muted me-25'>نوشته</small>
                  <small className='fw-bolder'>{news.addUserFullName || '—'}</small>
                  <span className='text-muted ms-50 me-25'>|</span>
                  <small className='text-muted'>{formatDate(news.insertDate)}</small>
                </div>
              </div>
              <div className='my-1 py-25 d-flex flex-wrap gap-50'>
                {news.newsCatregoryName ? (
                  <Badge color='light-primary' pill>
                    {news.newsCatregoryName}
                  </Badge>
                ) : null}
                <StatusBadge active={news.active} />
                {news.isSlider ? (
                  <Badge color='light-info' pill>
                    اسلایدر
                  </Badge>
                ) : null}
                <Badge color='light-secondary' pill>
                  <Eye size={12} className='me-25' />
                  {formatNumber(views ?? 0)} بازدید
                </Badge>
                <Badge color='light-danger' pill>
                  <Heart size={12} className='me-25' />
                  {formatNumber(news.currentLikeCount ?? 0)} پسند
                </Badge>
                <Badge color='light-warning' pill title='تعداد نپسندیدن'>
                  <ThumbsDown size={12} className='me-25' />
                  {formatNumber(news.currentDissLikeCount ?? 0)} نپسند
                </Badge>
                <Badge color='light-success' pill>
                  <MessageSquare size={12} className='me-25' />
                  {formatNumber(news.commentsCount ?? news._count?.newsComment ?? 0)} نظر
                </Badge>
              </div>
              {news.miniDescribe ? <CardText className='lead fs-5 text-muted'>{news.miniDescribe}</CardText> : null}
              {html ? (
                <div className='rich-content' dangerouslySetInnerHTML={{ __html: html }} />
              ) : (
                <CardText className='text-muted'>متنی برای این خبر ثبت نشده است.</CardText>
              )}
              {keywords.length ? (
                <Fragment>
                  <hr className='my-2' />
                  <div className='d-flex flex-wrap gap-50 align-items-center'>
                    <small className='text-muted me-50'>کلمات کلیدی:</small>
                    {keywords.map(k => (
                      <Badge key={k} color='light-secondary'>
                        {k}
                      </Badge>
                    ))}
                  </div>
                </Fragment>
              ) : null}
            </CardBody>
          </Card>
          <NewsComments newsId={id} />
        </Col>
        <Col lg={4} xs={12}>
          <Card>
            <CardBody>
              <h4 className='mb-1'>اطلاعات خبر</h4>
              <ul className='list-unstyled mb-0'>
                <DetailItem label='دسته‌بندی'>{news.newsCatregoryName}</DetailItem>
                <DetailItem label='تاریخ ثبت'>{formatDateTime(news.insertDate)}</DetailItem>
                <DetailItem label='آخرین ویرایش'>{formatDateTime(news.updateDate)}</DetailItem>
                <DetailItem label='امتیاز'>
                  <Star size={12} className='text-warning me-25' />
                  {formatNumber(rate.avg ?? 0)} ({formatNumber(rate.count ?? 0)} رای)
                </DetailItem>
                <DetailItem label='علاقه‌مندی‌ها'>{formatNumber(news.inUsersFavoriteCount ?? news._count?.newsFavorite ?? 0)}</DetailItem>
                <DetailItem label='شناسه'>
                  <span className='ltr-text small text-break'>{news.id}</span>
                </DetailItem>
              </ul>
              <hr />
              <h5 className='mb-1'>سئو</h5>
              <ul className='list-unstyled mb-0'>
                <DetailItem label='عنوان گوگل'>{news.googleTitle || '—'}</DetailItem>
                <DetailItem label='توضیحات گوگل'>{news.googleDescribe || '—'}</DetailItem>
              </ul>
            </CardBody>
          </Card>
          <NewsFiles newsId={id} />
        </Col>
      </Row>
    </Fragment>
  )
}

export default NewsView
