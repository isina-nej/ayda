import { Fragment, useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Button, Col, FormFeedback, FormText, Input, Label } from 'reactstrap'
import { Edit, Folder, Image as ImageIcon, Plus, UploadCloud } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import { DataTableCard, EmptyState, EntityAvatar, ErrorState, FormModal, RowActions } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, resolveImage, toFormData, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'

const emptyForm = { categoryName: '', googleTitle: '', googleDescribe: '', iconName: '', iconAddress: '' }

const googleDescribeOf = r => r.googleDescribe ?? r.GoogleDescribe ?? ''

const CategoryFormModal = ({ open, toggle, editing, onSaved }) => {
  const [saving, setSaving] = useState(false)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: emptyForm })

  useEffect(() => {
    if (!open) return
    setFile(null)
    reset(
      editing ? {
            categoryName: editing.categoryName || '',
            googleTitle: editing.googleTitle || '',
            googleDescribe: googleDescribeOf(editing),
            iconName: editing.iconName || '',
            iconAddress: editing.iconAddress || ''
          } : emptyForm
    )
  }, [open, editing])

  useEffect(() => {
    if (!file) {
      setPreview(null)
      return undefined
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const onSubmit = async values => {
    setSaving(true)
    try {
      const body = {
        CategoryName: values.categoryName.trim(),
        GoogleTitle: values.googleTitle.trim(),
        GoogleDescribe: values.googleDescribe.trim(),
        IconName: values.iconName.trim(),
        IconAddress: values.iconAddress.trim(),
        Image: file || undefined
      }
      const res = editing ? await api.put('/News/UpdateNewsCategory', toFormData({ ...body, Id: editing.id })) : await api.post('/News/CreateNewsCategory', toFormData(body))
      ensureSuccess(res)
      notifySuccess(res, editing ? 'دسته‌بندی ویرایش شد' : 'دسته‌بندی افزوده شد')
      toggle()
      onSaved()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  const iconPreview = preview || resolveImage(editing?.image || editing?.imageAddress)

  return (
    <FormModal isOpen={open} toggle={toggle} title={editing ? 'ویرایش دسته‌بندی' : 'افزودن دسته‌بندی'} onSubmit={handleSubmit(onSubmit)} loading={saving}>
      <Col xs={12}>
        <Label className='form-label' for='categoryName'>
          نام دسته‌بندی <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='categoryName'
          control={control}
          rules={{ required: 'نام دسته‌بندی الزامی است' }}
          render={({ field }) => <Input id='categoryName' invalid={!!errors.categoryName} {...field} />}
        />
        {errors.categoryName && <FormFeedback>{errors.categoryName.message}</FormFeedback>}
      </Col>
      <Col md={6} xs={12}>
        <Label className='form-label' for='googleTitle'>
          عنوان گوگل <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='googleTitle'
          control={control}
          rules={{ required: 'عنوان گوگل الزامی است' }}
          render={({ field }) => <Input id='googleTitle' invalid={!!errors.googleTitle} {...field} />}
        />
        {errors.googleTitle && <FormFeedback>{errors.googleTitle.message}</FormFeedback>}
      </Col>
      <Col md={6} xs={12}>
        <Label className='form-label' for='iconName'>
          نام آیکون
        </Label>
        <Controller name='iconName' control={control} render={({ field }) => <Input id='iconName' dir='ltr' placeholder='feather' {...field} />} />
      </Col>
      <Col xs={12}>
        <Label className='form-label' for='googleDescribe'>
          توضیحات گوگل
        </Label>
        <Controller
          name='googleDescribe'
          control={control}
          render={({ field }) => <Input id='googleDescribe' type='textarea' rows={2} {...field} />}
        />
      </Col>
      <Col xs={12}>
        <Label className='form-label' for='iconAddress'>
          آدرس آیکون
        </Label>
        <Controller
          name='iconAddress'
          control={control}
          render={({ field }) => <Input id='iconAddress' dir='ltr' placeholder='https://...' {...field} />}
        />
      </Col>
      <Col xs={12}>
        <Label className='form-label' for='cat-image'>
          تصویر
        </Label>
        <div className='d-flex align-items-center gap-1'>
          {preview ? (
            <img src={preview} alt='' width={42} height={42} className='rounded object-fit-cover flex-shrink-0' />
          ) : (
            <EntityAvatar src={iconPreview} icon={ImageIcon} size='lg' className='flex-shrink-0' />
          )}
          <Button tag={Label} for='cat-image' color='primary' outline size='sm' className='mb-0'>
            <UploadCloud size={14} className='me-50' />
            {iconPreview ? 'تغییر تصویر' : 'انتخاب تصویر'}
          </Button>
          <Input id='cat-image' type='file' hidden accept='image/*' onChange={e => setFile(e.target.files?.[0] || null)} />
          {file ? (
            <small className='text-muted text-truncate' dir='ltr' title={file.name}>
              {file.name}
            </small>
          ) : null}
        </div>
        {editing ? <FormText className='d-block mt-50'>اگر تصویر جدیدی انتخاب نکنید، تصویر فعلی حفظ می‌شود.</FormText> : null}
      </Col>
    </FormModal>
  )
}

const NewsCategories = () => {
  const { data, loading, error, reload } = useApi(() => api.get('/News/GetListNewsCategory'), [], { initialData: [], select: d => unwrapList(d) })
  const [modal, setModal] = useState({ open: false, editing: null })

  const columns = [
    {
      name: 'نام دسته‌بندی',
      selector: r => r.categoryName,
      sortable: true,
      minWidth: '220px',
      cell: r => (
        <div className='d-flex align-items-center' style={{ minWidth: 0 }}>
          <EntityAvatar src={r.image || r.imageAddress} icon={Folder} />
          <span className='fw-bolder py-50' title={r.categoryName}>
            {r.categoryName || '—'}
          </span>
        </div>
      )
    },
    {
      name: 'عنوان گوگل',
      selector: r => r.googleTitle || '',
      sortable: true,
      minWidth: '180px',
      cell: r => (
        <span className='py-50' title={r.googleTitle}>
          {r.googleTitle || '—'}
        </span>
      )
    },
    {
      name: 'توضیحات گوگل',
      selector: googleDescribeOf,
      minWidth: '240px',
      grow: 2,
      wrap: true,
      cell: r => (
        <span className='text-muted py-50' title={googleDescribeOf(r)}>
          {googleDescribeOf(r) || '—'}
        </span>
      )
    },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: r => <RowActions items={[{ label: 'ویرایش', icon: Edit, onClick: () => setModal({ open: true, editing: r }) }]} />
    }
  ]

  return (
    <Fragment>
      <Breadcrumbs title='دسته‌بندی اخبار' data={[{ title: 'اخبار', link: '/news' }, { title: 'دسته‌بندی‌ها' }]} />
      <DataTableCard
        columns={columns}
        data={data}
        loading={loading}
        searchKeys={['categoryName', 'googleTitle']}
        exportName='news-categories'
        noDataComponent={error ? <ErrorState text={error} onRetry={reload} /> : <EmptyState icon={Folder} text='هنوز دسته‌بندی‌ای برای اخبار ثبت نشده است' />}
        actions={
          <Button color='primary' onClick={() => setModal({ open: true, editing: null })}>
            <Plus size={14} className='me-50' />
            افزودن دسته‌بندی
          </Button>
        }
      />
      <CategoryFormModal open={modal.open} toggle={() => setModal(m => ({ ...m, open: false }))} editing={modal.editing} onSaved={reload} />
    </Fragment>
  )
}

export default NewsCategories
