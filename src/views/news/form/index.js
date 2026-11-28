import { Fragment, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Controller, useForm } from 'react-hook-form'
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  Col,
  Form,
  FormFeedback,
  FormText,
  Input,
  Label,
  Nav,
  NavItem,
  NavLink,
  Row,
  Spinner,
  TabContent,
  TabPane
} from 'reactstrap'
import { ArrowRight, Image as ImageIcon, Save, Trash2 } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import { ErrorState, Loader, SelectInput, StatusBadge } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, resolveImage, toFormData, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { describeToHtml } from '@src/utility/format'

import { describeToEditable, editableToEditorJs, unwrapNews } from '../utils'

const emptyForm = {
  title: '',
  googleTitle: '',
  googleDescribe: '',
  miniDescribe: '',
  keyword: '',
  newsCatregoryId: '',
  isSlider: false,
  describe: ''
}

const Counter = ({ value, min, max }) => {
  const len = (value || '').length
  const bad = (min && len < min) || (max && len > max)
  return <small className={bad ? 'text-warning' : 'text-muted'}>{`${len.toLocaleString('fa-IR')}${max ? ` / ${max.toLocaleString('fa-IR')}` : ''}`}</small>
}

const NewsForm = () => {
  const { id } = useParams()
  const isEdit = !!id
  const navigate = useNavigate()

  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState('write')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)

  const categories = useApi(() => api.get('/News/GetListNewsCategory'), [], { initialData: [], select: d => unwrapList(d) })
  const news = useApi(() => (isEdit ? api.get(`/News/${id}`) : Promise.resolve(null)), [id], { select: unwrapNews, immediate: true })

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors }
  } = useForm({ defaultValues: emptyForm })

  useEffect(() => {
    if (isEdit && news.data) {
      const n = news.data
      reset({
        title: n.title || '',
        googleTitle: n.googleTitle || '',
        googleDescribe: n.googleDescribe || '',
        miniDescribe: n.miniDescribe || '',
        keyword: n.keyword || '',
        newsCatregoryId: n.newsCatregoryId || n.newsCategoryId || '',
        isSlider: !!n.isSlider,
        describe: describeToEditable(n.describe)
      })
    }
    if (!isEdit) reset(emptyForm)
  }, [news.data, isEdit])

  useEffect(() => {
    if (!file) {
      setPreview(null)
      return undefined
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const categoryOptions = useMemo(() => (categories.data || []).map(c => ({ value: c.id, label: c.categoryName || 'بدون نام' })), [categories.data])
  const describeValue = watch('describe')
  const previewHtml = useMemo(() => describeToHtml(editableToEditorJs(describeValue)), [describeValue])
  const currentImage = resolveImage(news.data?.currentImageAddress)
  const shownImage = preview || currentImage

  const onSubmit = async values => {
    setSaving(true)
    try {
      const body = {
        Title: values.title.trim(),
        GoogleTitle: values.googleTitle.trim(),
        GoogleDescribe: values.googleDescribe.trim(),
        MiniDescribe: values.miniDescribe.trim(),
        Describe: editableToEditorJs(values.describe),
        Keyword: values.keyword.trim(),
        IsSlider: !!values.isSlider,
        NewsCatregoryId: values.newsCatregoryId,
        Image: file || undefined
      }
      let res
      if (isEdit) {
        const n = news.data || {}
        res = await api.put(
          '/News/UpdateNews',
          toFormData({
            ...body,
            Id: id,
            Active: n.active ?? true,
            CurrentImageAddress: n.currentImageAddress,
            CurrentImageAddressTumb: n.currentImageAddressTumb
          })
        )
      } else {
        res = await api.post('/News/CreateNews', toFormData(body))
      }
      ensureSuccess(res)
      notifySuccess(res, isEdit ? 'خبر ویرایش شد' : 'خبر ایجاد شد')
      navigate(isEdit ? `/news/${id}` : '/news')
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  const pageTitle = isEdit ? 'ویرایش خبر' : 'افزودن خبر'
  const crumbs = [{ title: 'اخبار', link: '/news' }, ...(isEdit ? [{ title: news.data?.title || 'خبر', link: `/news/${id}` }] : []), { title: pageTitle }]

  if (isEdit && news.loading) return <Loader />
  if (isEdit && (news.error || !news.data)) {
    return (
      <Fragment>
        <Breadcrumbs title={pageTitle} data={crumbs} />
        <Card>
          <ErrorState text={news.error || 'خبر یافت نشد'} onRetry={news.reload} />
        </Card>
      </Fragment>
    )
  }

  return (
    <Fragment>
      <Breadcrumbs
        title={pageTitle}
        data={crumbs}
        actions={
          <Button color='secondary' outline tag={Link} to={isEdit ? `/news/${id}` : '/news'}>
            <ArrowRight size={14} className='me-50' />
            بازگشت
          </Button>
        }
      />
      <Form onSubmit={handleSubmit(onSubmit)}>
        <Row>
          <Col lg={8} xs={12}>
            <Card>
              <CardHeader className='border-bottom'>
                <CardTitle tag='h4'>محتوای خبر</CardTitle>
              </CardHeader>
              <CardBody className='pt-2'>
                <Row className='gy-1'>
                  <Col xs={12}>
                    <Label className='form-label' for='title'>
                      عنوان خبر <span className='text-danger'>*</span>
                    </Label>
                    <Controller
                      name='title'
                      control={control}
                      rules={{
                        required: 'عنوان خبر الزامی است',
                        minLength: { value: 3, message: 'عنوان باید حداقل ۳ کاراکتر باشد' }
                      }}
                      render={({ field }) => <Input id='title' invalid={!!errors.title} placeholder='عنوان خبر را وارد کنید' {...field} />}
                    />
                    {errors.title && <FormFeedback>{errors.title.message}</FormFeedback>}
                  </Col>
                  <Col xs={12}>
                    <div className='d-flex justify-content-between'>
                      <Label className='form-label' for='miniDescribe'>
                        توضیح کوتاه <span className='text-danger'>*</span>
                      </Label>
                      <Counter value={watch('miniDescribe')} max={300} />
                    </div>
                    <Controller
                      name='miniDescribe'
                      control={control}
                      rules={{ required: 'توضیح کوتاه الزامی است', maxLength: { value: 300, message: 'حداکثر ۳۰۰ کاراکتر' } }}
                      render={({ field }) => <Input id='miniDescribe' type='textarea' rows={3} invalid={!!errors.miniDescribe} {...field} />}
                    />
                    {errors.miniDescribe && <FormFeedback>{errors.miniDescribe.message}</FormFeedback>}
                  </Col>
                  <Col xs={12}>
                    <Label className='form-label'>
                      متن کامل <span className='text-danger'>*</span>
                    </Label>
                    <Nav tabs className='mb-1'>
                      <NavItem>
                        <NavLink active={tab === 'write'} onClick={() => setTab('write')} className='cursor-pointer'>
                          نوشتن
                        </NavLink>
                      </NavItem>
                      <NavItem>
                        <NavLink active={tab === 'preview'} onClick={() => setTab('preview')} className='cursor-pointer'>
                          پیش‌نمایش
                        </NavLink>
                      </NavItem>
                    </Nav>
                    <TabContent activeTab={tab}>
                      <TabPane tabId='write'>
                        <Controller
                          name='describe'
                          control={control}
                          rules={{ validate: v => (v && v.trim().length > 0) || 'متن خبر الزامی است' }}
                          render={({ field }) => <Input type='textarea' rows={14} invalid={!!errors.describe} placeholder='متن خبر...' {...field} />}
                        />
                        {errors.describe && <FormFeedback>{errors.describe.message}</FormFeedback>}
                        <FormText className='d-block mt-50'>هر خط یک پاراگراف است. برای تیتر، خط را با «## » و برای فهرست با «- » شروع کنید.</FormText>
                      </TabPane>
                      <TabPane tabId='preview'>
                        <div className='border rounded p-2 rich-content' style={{ minHeight: 320 }}>
                          {describeValue ? <div dangerouslySetInnerHTML={{ __html: previewHtml }} /> : <span className='text-muted'>هنوز متنی وارد نشده است؛ از زبانه «نوشتن» شروع کنید.</span>}
                        </div>
                      </TabPane>
                    </TabContent>
                  </Col>
                </Row>
              </CardBody>
            </Card>

            <Card>
              <CardHeader className='border-bottom'>
                <CardTitle tag='h4'>سئو</CardTitle>
              </CardHeader>
              <CardBody className='pt-2'>
                <Row className='gy-1'>
                  <Col md={6} xs={12}>
                    <div className='d-flex justify-content-between'>
                      <Label className='form-label' for='googleTitle'>
                        عنوان گوگل <span className='text-danger'>*</span>
                      </Label>
                      <Counter value={watch('googleTitle')} max={70} />
                    </div>
                    <Controller
                      name='googleTitle'
                      control={control}
                      rules={{ required: 'عنوان گوگل الزامی است' }}
                      render={({ field }) => <Input id='googleTitle' invalid={!!errors.googleTitle} {...field} />}
                    />
                    {errors.googleTitle && <FormFeedback>{errors.googleTitle.message}</FormFeedback>}
                  </Col>
                  <Col md={6} xs={12}>
                    <Label className='form-label' for='keyword'>
                      کلمات کلیدی
                    </Label>
                    <Controller
                      name='keyword'
                      control={control}
                      render={({ field }) => <Input id='keyword' placeholder='مثلا: ری‌اکت، جاوااسکریپت' {...field} />}
                    />
                  </Col>
                  <Col xs={12}>
                    <div className='d-flex justify-content-between'>
                      <Label className='form-label' for='googleDescribe'>
                        توضیحات گوگل <span className='text-danger'>*</span>
                      </Label>
                      <Counter value={watch('googleDescribe')} max={160} />
                    </div>
                    <Controller
                      name='googleDescribe'
                      control={control}
                      rules={{ required: 'توضیحات گوگل الزامی است' }}
                      render={({ field }) => <Input id='googleDescribe' type='textarea' rows={3} invalid={!!errors.googleDescribe} {...field} />}
                    />
                    {errors.googleDescribe && <FormFeedback>{errors.googleDescribe.message}</FormFeedback>}
                  </Col>
                </Row>
              </CardBody>
            </Card>
          </Col>

          <Col lg={4} xs={12}>
            <Card>
              <CardHeader className='border-bottom'>
                <CardTitle tag='h4'>انتشار</CardTitle>
              </CardHeader>
              <CardBody className='pt-2'>
                <div className='mb-1'>
                  <Label className='form-label'>
                    دسته‌بندی <span className='text-danger'>*</span>
                  </Label>
                  <Controller
                    name='newsCatregoryId'
                    control={control}
                    rules={{ required: 'دسته‌بندی را انتخاب کنید' }}
                    render={({ field }) => (
                      <SelectInput
                        options={categoryOptions}
                        value={field.value}
                        onChange={v => field.onChange(v || '')}
                        isLoading={categories.loading}
                        invalid={!!errors.newsCatregoryId}
                      />
                    )}
                  />
                  {errors.newsCatregoryId && <div className='invalid-feedback d-block'>{errors.newsCatregoryId.message}</div>}
                  <FormText className='d-block mt-50'>
                    <Link to='/news-categories'>مدیریت دسته‌بندی‌ها</Link>
                  </FormText>
                </div>
                <div className='form-switch form-check-primary mb-2'>
                  <Controller
                    name='isSlider'
                    control={control}
                    render={({ field }) => <Input type='switch' id='isSlider' checked={!!field.value} onChange={e => field.onChange(e.target.checked)} />}
                  />
                  <Label className='form-check-label ms-50' for='isSlider'>
                    نمایش در اسلایدر صفحه اصلی
                  </Label>
                </div>
                {isEdit ? (
                  <div className='d-flex align-items-center justify-content-between border-top pt-1 mb-50'>
                    <span className='fw-bolder'>وضعیت انتشار</span>
                    <StatusBadge active={news.data?.active} />
                  </div>
                ) : null}
                {isEdit ? <FormText className='d-block mb-2'>فعال‌سازی یا غیرفعال‌سازی از صفحه جزئیات خبر انجام می‌شود.</FormText> : null}
                <Button type='submit' color='primary' block disabled={saving}>
                  {saving ? <Spinner size='sm' className='me-50' /> : <Save size={14} className='me-50' />}
                  {isEdit ? 'ذخیره تغییرات' : 'ثبت خبر'}
                </Button>
              </CardBody>
            </Card>

            <Card>
              <CardHeader className='border-bottom'>
                <CardTitle tag='h4'>تصویر شاخص</CardTitle>
              </CardHeader>
              <CardBody className='pt-2'>
                <div className='border rounded d-flex align-items-center justify-content-center overflow-hidden mb-1' style={{ height: 180 }}>
                  {shownImage ? (
                    <img src={shownImage} alt='' className='w-100 h-100 object-fit-cover' />
                  ) : (
                    <div className='text-muted text-center'>
                      <ImageIcon size={32} className='mb-50' />
                      <div>تصویری انتخاب نشده</div>
                    </div>
                  )}
                </div>
                <div className='d-flex flex-wrap gap-1'>
                  <Button tag={Label} color='primary' outline size='sm' className='mb-0'>
                    <ImageIcon size={14} className='me-50' />
                    {shownImage ? 'تغییر تصویر' : 'انتخاب تصویر'}
                    <Input type='file' id='news-image' hidden accept='image/*' onChange={e => setFile(e.target.files?.[0] || null)} />
                  </Button>
                  {file ? (
                    <Button color='secondary' outline size='sm' onClick={() => setFile(null)}>
                      <Trash2 size={14} className='me-50' />
                      حذف انتخاب
                    </Button>
                  ) : null}
                </div>
                <FormText className='d-block mt-50'>{isEdit ? 'اگر تصویر جدیدی انتخاب نکنید، تصویر فعلی حفظ می‌شود.' : 'فرمت‌های مجاز: JPG، PNG و WEBP'}</FormText>
              </CardBody>
            </Card>
          </Col>
        </Row>
      </Form>
    </Fragment>
  )
}

export default NewsForm
