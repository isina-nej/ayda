import { Fragment, useEffect, useMemo } from 'react'
import { Controller } from 'react-hook-form'
import { useDropzone } from 'react-dropzone'
import { Alert, Badge, Button, Col, FormFeedback, FormText, Input, Label, Row, Spinner } from 'reactstrap'
import { ArrowLeft, ArrowRight, Check, DownloadCloud, X } from 'react-feather'

import { DateInput, SelectInput } from '@src/components'
import { resolveImage } from '@src/services/api'
import { formatNumber, formatPrice, formatShortDate } from '@src/utility/format'

import '@styles/react/libs/file-uploader/file-uploader.scss'

const Field = ({ name, label, control, errors, rules, md = 6, type = 'text', placeholder, dir, rows, help }) => (
  <Col md={md} xs={12} className='mb-1'>
    <Label className='form-label' for={name}>
      {label}
      {rules?.required ? <span className='text-danger ms-25'>*</span> : null}
    </Label>
    <Controller
      name={name}
      control={control}
      rules={rules}
      render={({ field }) => (
        <Input id={name} type={type} rows={rows} dir={dir} placeholder={placeholder} invalid={!!errors[name]} {...field} value={field.value ?? ''} />
      )}
    />
    {errors[name] ? <FormFeedback>{errors[name].message}</FormFeedback> : help ? <FormText>{help}</FormText> : null}
  </Col>
)

const SelectField = ({ name, label, control, errors, rules, options, md = 6, isMulti, isLoading }) => (
  <Col md={md} xs={12} className='mb-1'>
    <Label className='form-label'>
      {label}
      {rules?.required ? <span className='text-danger ms-25'>*</span> : null}
    </Label>
    <Controller
      name={name}
      control={control}
      rules={rules}
      render={({ field }) => (
        <SelectInput options={options} value={field.value} onChange={v => field.onChange(v)} isMulti={isMulti} invalid={!!errors[name]} isLoading={isLoading} />
      )}
    />
    {errors[name] ? <FormFeedback className='d-block'>{errors[name].message}</FormFeedback> : null}
  </Col>
)

const StepHeader = ({ title, subtitle }) => (
  <div className='content-header mb-2'>
    <h5 className='mb-0'>{title}</h5>
    <small className='text-muted'>{subtitle}</small>
  </div>
)

export const StepNav = ({ onPrev, onNext, isLast, saving, submitText = 'ثبت دوره' }) => (
  <div className='d-flex justify-content-between mt-1'>
    <Button type='button' color='secondary' className='btn-prev' outline disabled={!onPrev || saving} onClick={onPrev}>
      <ArrowLeft size={14} className='align-middle me-sm-25 me-0' />
      <span className='align-middle d-sm-inline-block d-none'>قبلی</span>
    </Button>
    {isLast ? (
      <Button type='submit' color='success' disabled={saving}>
        {saving ? <Spinner size='sm' className='me-50' /> : <Check size={14} className='me-50' />}
        <span className='align-middle'>{submitText}</span>
      </Button>
    ) : (
      <Button type='button' color='primary' className='btn-next' onClick={onNext}>
        <span className='align-middle d-sm-inline-block d-none'>بعدی</span>
        <ArrowRight size={14} className='align-middle ms-sm-25 ms-0' />
      </Button>
    )}
  </div>
)

const required = msg => ({ required: msg })

export const BasicInfoStep = ({ control, errors, nav }) => (
  <Fragment>
    <StepHeader title='اطلاعات پایه' subtitle='عنوان، توضیحات و اطلاعات سئو دوره' />
    <Row>
      <Field name='title' label='عنوان دوره' control={control} errors={errors} rules={{ ...required('عنوان دوره الزامی است'), minLength: { value: 3, message: 'عنوان باید حداقل ۳ کاراکتر باشد' } }} />
      <Field name='miniDescribe' label='توضیح کوتاه' control={control} errors={errors} rules={required('توضیح کوتاه الزامی است')} />
      <Field
        name='describe'
        label='توضیحات کامل'
        md={12}
        type='textarea'
        rows={6}
        control={control}
        errors={errors}
        rules={{ ...required('توضیحات دوره الزامی است'), minLength: { value: 10, message: 'توضیحات باید حداقل ۱۰ کاراکتر باشد' } }}
        help='هر خط به عنوان یک پاراگراف ذخیره می‌شود.'
      />
      <Field name='googleTitle' label='عنوان گوگل (سئو)' control={control} errors={errors} rules={required('عنوان گوگل الزامی است')} />
      <Field name='uniqeUrlString' label='آدرس یکتا' dir='ltr' placeholder='react-course' control={control} errors={errors} />
      <Field name='googleSchema' label='توضیحات سئو (گوگل)' md={12} type='textarea' rows={2} control={control} errors={errors} />
      <Field name='shortLink' label='لینک کوتاه' dir='ltr' placeholder='https://...' control={control} errors={errors} />
    </Row>
    <StepNav {...nav} />
  </Fragment>
)

export const DetailsStep = ({ control, errors, nav, meta, metaLoading, getValues }) => {
  const opts = useMemo(
    () => ({
      types: (meta?.courseTypeDtos || []).map(t => ({ value: t.id, label: t.typeName })),
      levels: (meta?.courseLevelDtos || []).map(l => ({ value: l.id, label: l.levelName })),
      statuses: (meta?.statusDtos || []).map(st => ({ value: st.id, label: st.statusName })),
      teachers: (meta?.teachers || []).map(t => ({ value: t.teacherId ?? t.id, label: t.fullName || t.teacherName })),
      terms: (meta?.termDtos || []).map(t => ({ value: t.id, label: `${t.termName}${t.expire ? ' (منقضی)' : ''}` })),
      classes: (meta?.classRoomDtos || []).map(c => ({ value: c.id, label: `${c.classRoomName}${c.capacity ? ` (ظرفیت ${formatNumber(c.capacity)})` : ''}` }))
    }),
    [meta]
  )

  return (
    <Fragment>
      <StepHeader title='جزئیات دوره' subtitle='نوع، سطح، مدرس، زمان‌بندی و هزینه' />
      <Row>
        <SelectField name='courseTypeId' label='نوع دوره' options={opts.types} isLoading={metaLoading} control={control} errors={errors} rules={required('نوع دوره را انتخاب کنید')} md={4} />
        <SelectField name='courseLvlId' label='سطح دوره' options={opts.levels} isLoading={metaLoading} control={control} errors={errors} rules={required('سطح دوره را انتخاب کنید')} md={4} />
        <SelectField name='teacherId' label='مدرس' options={opts.teachers} isLoading={metaLoading} control={control} errors={errors} rules={required('مدرس را انتخاب کنید')} md={4} />
        <SelectField name='tremId' label='ترم' options={opts.terms} isLoading={metaLoading} control={control} errors={errors} rules={required('ترم را انتخاب کنید')} md={4} />
        <SelectField name='classId' label='کلاس' options={opts.classes} isLoading={metaLoading} control={control} errors={errors} rules={required('کلاس را انتخاب کنید')} md={4} />
        <SelectField name='statusId' label='وضعیت دوره' options={opts.statuses} isLoading={metaLoading} control={control} errors={errors} rules={required('وضعیت دوره را انتخاب کنید')} md={4} />
        <Field name='capacity' label='ظرفیت' type='number' md={3} control={control} errors={errors} rules={{ ...required('ظرفیت الزامی است'), min: { value: 1, message: 'ظرفیت باید بیشتر از صفر باشد' } }} />
        <Field name='sessionNumber' label='تعداد جلسات' type='number' md={3} control={control} errors={errors} rules={{ ...required('تعداد جلسات الزامی است'), min: { value: 1, message: 'حداقل یک جلسه' } }} />
        <Field name='cost' label='قیمت (تومان)' type='number' md={3} control={control} errors={errors} rules={{ ...required('قیمت الزامی است'), min: { value: 0, message: 'قیمت نامعتبر است' } }} />
        <Field name='currentCoursePaymentNumber' label='تعداد اقساط پرداخت' type='number' md={3} control={control} errors={errors} rules={{ min: { value: 0, message: 'عدد نامعتبر' } }} />
        <Col md={6} xs={12} className='mb-1'>
          <Label className='form-label' for='startTime'>
            تاریخ شروع<span className='text-danger ms-25'>*</span>
          </Label>
          <Controller
            name='startTime'
            control={control}
            rules={required('تاریخ شروع الزامی است')}
            render={({ field }) => <DateInput id='startTime' value={field.value} onChange={field.onChange} invalid={!!errors.startTime} />}
          />
          {errors.startTime && <FormFeedback className='d-block'>{errors.startTime.message}</FormFeedback>}
        </Col>
        <Col md={6} xs={12} className='mb-1'>
          <Label className='form-label' for='endTime'>
            تاریخ پایان<span className='text-danger ms-25'>*</span>
          </Label>
          <Controller
            name='endTime'
            control={control}
            rules={{
              required: 'تاریخ پایان الزامی است',
              validate: v => !getValues('startTime') || new Date(v) > new Date(getValues('startTime')) || 'تاریخ پایان باید بعد از تاریخ شروع باشد'
            }}
            render={({ field }) => <DateInput id='endTime' value={field.value} onChange={field.onChange} invalid={!!errors.endTime} />}
          />
          {errors.endTime && <FormFeedback className='d-block'>{errors.endTime.message}</FormFeedback>}
        </Col>
      </Row>
      <StepNav {...nav} />
    </Fragment>
  )
}

const renderFileSize = size => (size > 1024 * 1024 ? `${(size / 1024 / 1024).toFixed(1)} مگابایت` : `${(size / 1024).toFixed(1)} کیلوبایت`)

export const ImageStep = ({ control, errors, nav, watch, setValue, currentImage }) => {
  const file = watch('image')
  const imageAddress = watch('imageAddress')
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  const { getRootProps, getInputProps } = useDropzone({
    multiple: false,
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.gif'] },
    maxSize: 5 * 1024 * 1024,
    onDrop: accepted => accepted[0] && setValue('image', accepted[0], { shouldDirty: true }),
    onDropRejected: () => setValue('image', null)
  })

  const shown = preview || resolveImage(imageAddress) || resolveImage(currentImage)

  return (
    <Fragment>
      <StepHeader title='تصویر دوره' subtitle='بارگذاری تصویر یا وارد کردن آدرس تصویر' />
      <Row>
        <Col lg={7} xs={12} className='mb-1'>
          <div {...getRootProps({ className: 'dropzone' })}>
            <input {...getInputProps()} />
            <div className='d-flex align-items-center justify-content-center flex-column'>
              <DownloadCloud size={56} />
              <h5 className='mt-1'>تصویر را اینجا رها کنید یا برای انتخاب کلیک کنید</h5>
              <p className='text-secondary mb-0'>فرمت‌های PNG، JPG و WEBP – حداکثر ۵ مگابایت</p>
            </div>
          </div>
          {file ? (
            <div className='d-flex align-items-center justify-content-between border rounded p-1 mt-1'>
              <div>
                <p className='mb-0 fw-bolder ltr-text'>{file.name}</p>
                <small className='text-muted'>{renderFileSize(file.size)}</small>
              </div>
              <Button color='danger' outline size='sm' className='btn-icon' onClick={() => setValue('image', null)}>
                <X size={14} />
              </Button>
            </div>
          ) : null}
          <Row className='mt-2'>
            <Field name='imageAddress' label='یا آدرس اینترنتی تصویر' md={12} dir='ltr' placeholder='https://...' control={control} errors={errors} />
            <Field name='tumbImageAddress' label='آدرس تصویر بندانگشتی (اختیاری)' md={12} dir='ltr' placeholder='https://...' control={control} errors={errors} />
          </Row>
        </Col>
        <Col lg={5} xs={12} className='mb-1'>
          <Label className='form-label'>پیش‌نمایش</Label>
          <div className='border rounded d-flex align-items-center justify-content-center overflow-hidden' style={{ minHeight: 220 }}>
            {shown ? <img src={shown} alt='' className='img-fluid' style={{ maxHeight: 300 }} /> : <span className='text-muted'>تصویری انتخاب نشده است</span>}
          </div>
          {preview ? (
            <Badge color='light-success' className='mt-50'>
              تصویر جدید
            </Badge>
          ) : currentImage && !imageAddress ? (
            <Badge color='light-secondary' className='mt-50'>
              تصویر فعلی دوره
            </Badge>
          ) : null}
        </Col>
      </Row>
      <StepNav {...nav} />
    </Fragment>
  )
}

export const TechStep = ({ control, errors, nav, meta, metaLoading, existingTechIds = [], watch }) => {
  const options = (meta?.technologyDtos || []).map(t => ({ value: t.id, label: t.techName }))
  const values = watch()
  return (
    <Fragment>
      <StepHeader title='تکنولوژی‌ها و ثبت نهایی' subtitle='تکنولوژی‌های مرتبط را انتخاب و دوره را ثبت کنید' />
      <Row>
        <SelectField name='techIds' label='تکنولوژی‌ها' isMulti options={options} isLoading={metaLoading} control={control} errors={errors} md={12} />
        {existingTechIds.length ? (
          <Col xs={12}>
            <Alert color='info'>
              <div className='alert-body'>تکنولوژی‌هایی که از قبل به دوره متصل هستند دوباره ارسال نمی‌شوند و امکان حذف آن‌ها از این صفحه وجود ندارد.</div>
            </Alert>
          </Col>
        ) : null}
        <Col xs={12}>
          <div className='border rounded p-1 mb-1'>
            <h6 className='fw-bolder mb-1'>خلاصه دوره</h6>
            <Row className='gy-1'>
              <Col md={9} xs={12}>
                <small className='text-muted d-block'>عنوان</small>
                <span className='fw-bolder text-break'>{values.title || '—'}</span>
              </Col>
              <Col md={3} xs={12}>
                <small className='text-muted d-block'>وضعیت</small>
                <span className='fw-bolder'>{(meta?.statusDtos || []).find(st => String(st.id) === String(values.statusId))?.statusName || '—'}</span>
              </Col>
              <Col md={3} xs={6}>
                <small className='text-muted d-block'>قیمت</small>
                <span className='fw-bolder text-nowrap'>{values.cost === '' ? '—' : Number(values.cost) ? formatPrice(values.cost) : 'رایگان'}</span>
              </Col>
              <Col md={3} xs={6}>
                <small className='text-muted d-block'>ظرفیت</small>
                <span className='fw-bolder'>{values.capacity !== '' ? `${formatNumber(values.capacity)} نفر` : '—'}</span>
              </Col>
              <Col md={3} xs={6}>
                <small className='text-muted d-block'>تعداد جلسات</small>
                <span className='fw-bolder'>{formatNumber(values.sessionNumber, '—')}</span>
              </Col>
              <Col md={3} xs={6}>
                <small className='text-muted d-block'>تاریخ برگزاری</small>
                <span className='fw-bolder text-nowrap'>{values.startTime ? `${formatShortDate(values.startTime)} تا ${formatShortDate(values.endTime)}` : '—'}</span>
              </Col>
            </Row>
          </div>
        </Col>
      </Row>
      <StepNav {...nav} isLast />
    </Fragment>
  )
}
