import { Fragment, useEffect, useRef, useState } from 'react'
import { useDispatch } from 'react-redux'
import { Controller, useForm } from 'react-hook-form'
import { Badge, Button, Card, CardBody, CardHeader, CardText, CardTitle, Col, Form, FormFeedback, Input, Label, Progress, Row, Spinner } from 'reactstrap'
import { Check, Trash2, Upload } from 'react-feather'

import Avatar from '@components/avatar'
import { DateInput, ErrorState, Loader, SelectInput, confirmDelete } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, resolveImage, toFormData } from '@src/services/api'
import { handleUpdateUser } from '@store/authentication'
import { formatNumber, toISO } from '@src/utility/format'

const IMAGE_LIST_KEYS = ['userImage', 'userImages', 'images', 'profileImages', 'imageList', 'pictures', 'userProfileImages']

export const imageList = profile => {
  for (const k of IMAGE_LIST_KEYS) if (Array.isArray(profile?.[k])) return profile[k]
  return []
}
const imageId = img => img?.id ?? img?.imageId ?? img?.pictureId
const imageSrc = img => (typeof img === 'string' ? img : img?.puctureAddress || img?.pictureAddress || img?.imageAddress || img?.address || img?.url || img?.path)

export const profileAvatar = p => p?.currentPictureAddress || p?.pictureAddress || imageSrc(imageList(p)[0]) || null

const genderOptions = [
  { value: 'true', label: 'مرد' },
  { value: 'false', label: 'زن' }
]

const toValues = p => ({
  fName: p?.fName ?? p?.fname ?? '',
  lName: p?.lName ?? p?.lname ?? '',
  nationalCode: p?.nationalCode ?? '',
  gender: p?.gender === false || p?.gender === 'false' ? 'false' : 'true',
  birthDay: p?.birthDay ?? '',
  homeAdderess: p?.homeAdderess ?? '',
  linkdinProfile: p?.linkdinProfile ?? '',
  telegramLink: p?.telegramLink ?? '',
  userAbout: p?.userAbout ?? '',
  latitude: p?.latitude ?? '',
  longitude: p?.longitude ?? '',
  receiveMessageEvent: !!p?.receiveMessageEvent
})

const ProfileImages = ({ profile, onChanged }) => {
  const dispatch = useDispatch()
  const fileRef = useRef(null)
  const [busy, setBusy] = useState(null)
  const images = imageList(profile)
  const current = profileAvatar(profile)
  const currentImg = resolveImage(current)
  const name = [profile?.fName, profile?.lName].filter(Boolean).join(' ') || 'کاربر'

  const run = async (key, fn, text, after) => {
    setBusy(key)
    try {
      const res = ensureSuccess(await fn())
      notifySuccess(res, text)
      after?.()
      onChanged?.()
    } catch (e) {
      notifyError(e)
    } finally {
      setBusy(null)
    }
  }

  const upload = e => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return notifyError({ response: { data: 'فقط فایل تصویری مجاز است' } })
    if (file.size > 2 * 1024 * 1024) return notifyError({ response: { data: 'حجم تصویر باید کمتر از ۲ مگابایت باشد' } })
    run('upload', () => api.post('/SharePanel/AddProfileImage', toFormData({ formFile: file })), 'تصویر پروفایل بارگذاری شد')
  }

  const select = img => run(`s-${imageId(img)}`, () => api.post('/SharePanel/SelectProfileImage', toFormData({ ImageId: imageId(img) })), 'تصویر پروفایل انتخاب شد', () => dispatch(handleUpdateUser({ avatar: imageSrc(img) })))

  const remove = async img => {
    if (!(await confirmDelete('این تصویر'))) return
    run(`d-${imageId(img)}`, () => api.delete('/SharePanel/DeleteProfileImage', { data: toFormData({ DeleteEntityId: imageId(img) }) }), 'تصویر حذف شد')
  }

  return (
    <Fragment>
      <div className='d-flex flex-wrap'>
        <div className='me-25'>
          {currentImg ? (
            <img className='rounded me-50' src={currentImg} alt={name} height='100' width='100' style={{ objectFit: 'cover' }} />
          ) : (
            <Avatar
              initials
              content={name}
              color='light-primary'
              className='rounded me-50'
              contentStyles={{ borderRadius: 0, fontSize: 'calc(32px)', width: '100%', height: '100%' }}
              style={{ height: '100px', width: '100px' }}
            />
          )}
        </div>
        <div className='d-flex align-items-end mt-75 ms-1'>
          <div>
            <Button className='mb-75 me-75' size='sm' color='primary' onClick={() => fileRef.current?.click()} disabled={busy === 'upload'}>
              {busy === 'upload' ? <Spinner size='sm' className='me-50' /> : <Upload size={14} className='me-50' />}
              بارگذاری تصویر جدید
            </Button>
            <input ref={fileRef} type='file' hidden accept='image/*' onChange={upload} />
            <p className='mb-0 font-small-3 text-muted'>فرمت‌های مجاز JPG، PNG یا GIF – حداکثر ۲ مگابایت</p>
          </div>
        </div>
      </div>
      {images.length ? (
        <div className='mt-2'>
          <h6 className='mb-1'>تصاویر بارگذاری‌شده</h6>
          <div className='d-flex flex-wrap gap-1'>
            {images.map((img, i) => {
              const src = resolveImage(imageSrc(img))
              const isCurrent = current && imageSrc(img) === current
              const id = imageId(img)
              return (
                <div key={id ?? i} className={`border rounded p-50 text-center ${isCurrent ? 'border-primary' : ''}`} style={{ width: 112 }}>
                  {src ? (
                    <img src={src} alt='' width='96' height='96' className='rounded mb-50' style={{ objectFit: 'cover' }} />
                  ) : (
                    <div className='bg-light-secondary rounded mb-50' style={{ width: 96, height: 96 }} />
                  )}
                  {isCurrent ? (
                    <Badge color='light-primary' pill className='d-block'>
                      تصویر فعلی
                    </Badge>
                  ) : (
                    <div className='d-flex justify-content-center gap-50'>
                      <Button size='sm' color='success' outline className='btn-icon' title='انتخاب' onClick={() => select(img)} disabled={!!busy || id === undefined}>
                        {busy === `s-${id}` ? <Spinner size='sm' /> : <Check size={14} />}
                      </Button>
                      <Button size='sm' color='danger' outline className='btn-icon' title='حذف' onClick={() => remove(img)} disabled={!!busy || id === undefined}>
                        {busy === `d-${id}` ? <Spinner size='sm' /> : <Trash2 size={14} />}
                      </Button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      ) : null}
    </Fragment>
  )
}

const AccountTab = ({ profile, loading, error, reload }) => {
  const dispatch = useDispatch()
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty }
  } = useForm({ defaultValues: toValues(profile) })

  useEffect(() => {
    if (profile) reset(toValues(profile))
  }, [profile])

  const onSubmit = async v => {
    setSaving(true)
    try {
      const body = toFormData({
        FName: v.fName.trim(),
        LName: v.lName.trim(),
        UserAbout: v.userAbout,
        LinkdinProfile: v.linkdinProfile,
        TelegramLink: v.telegramLink,
        ReceiveMessageEvent: String(!!v.receiveMessageEvent),
        HomeAdderess: v.homeAdderess,
        NationalCode: v.nationalCode,
        Gender: v.gender,
        BirthDay: toISO(v.birthDay),
        Latitude: v.latitude,
        Longitude: v.longitude
      })
      const res = ensureSuccess(await api.put('/SharePanel/UpdateProfileInfo', body))
      notifySuccess(res, 'اطلاعات حساب ذخیره شد')
      dispatch(handleUpdateUser({ fullName: `${v.fName.trim()} ${v.lName.trim()}`.trim(), avatar: profileAvatar(profile) }))
      reload()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  if (loading && !profile) {
    return (
      <Card>
        <Loader />
      </Card>
    )
  }
  if (error && !profile) {
    return (
      <Card>
        <ErrorState text={error} onRetry={reload} />
      </Card>
    )
  }

  const completion = Number(profile?.profileCompletionPercentage)

  const text = (name, label, { md = 6, rules, ...props } = {}) => (
    <Col sm={md} className='mb-1'>
      <Label className='form-label' for={`acc-${name}`}>
        {label} {rules?.required ? <span className='text-danger'>*</span> : null}
      </Label>
      <Controller name={name} control={control} rules={rules} render={({ field }) => <Input id={`acc-${name}`} invalid={!!errors[name]} {...props} {...field} />} />
      {errors[name] && <FormFeedback>{errors[name].message}</FormFeedback>}
    </Col>
  )

  return (
    <Card>
      <CardHeader className='border-bottom gap-1'>
        <div>
          <CardTitle tag='h4'>جزئیات پروفایل</CardTitle>
          <CardText className='font-small-3 text-muted mb-0 mt-25'>این اطلاعات در پروفایل شما نمایش داده می‌شود</CardText>
        </div>
        {!isNaN(completion) ? (
          <div style={{ width: 200 }}>
            <div className='d-flex justify-content-between mb-25'>
              <small className='text-nowrap'>تکمیل پروفایل</small>
              <small className='fw-bolder'>{formatNumber(completion)}٪</small>
            </div>
            <Progress value={completion} style={{ height: 6 }} />
          </div>
        ) : null}
      </CardHeader>
      <CardBody className='py-2 my-25'>
        <ProfileImages profile={profile} onChanged={reload} />
        <Form className='mt-2 pt-50' onSubmit={handleSubmit(onSubmit)}>
          <Row>
            {text('fName', 'نام', { rules: { required: 'نام الزامی است' } })}
            {text('lName', 'نام خانوادگی', { rules: { required: 'نام خانوادگی الزامی است' } })}
            <Col sm='6' className='mb-1'>
              <Label className='form-label'>ایمیل</Label>
              <Input value={profile?.gmail || profile?.email || ''} dir='ltr' disabled readOnly />
            </Col>
            <Col sm='6' className='mb-1'>
              <Label className='form-label'>شماره موبایل</Label>
              <Input value={profile?.phoneNumber || ''} dir='ltr' disabled readOnly />
            </Col>
            {text('nationalCode', 'کد ملی', { dir: 'ltr', rules: { pattern: { value: /^\d{10}$/, message: 'کد ملی باید ۱۰ رقم باشد' } } })}
            <Col sm='6' className='mb-1'>
              <Label className='form-label'>جنسیت</Label>
              <Controller name='gender' control={control} render={({ field }) => <SelectInput options={genderOptions} value={field.value} onChange={v => field.onChange(v)} />} />
            </Col>
            <Col sm='6' className='mb-1'>
              <Label className='form-label'>تاریخ تولد</Label>
              <Controller name='birthDay' control={control} render={({ field }) => <DateInput value={field.value} onChange={field.onChange} />} />
            </Col>
            {text('telegramLink', 'تلگرام', { dir: 'ltr', placeholder: '@username' })}
            {text('linkdinProfile', 'لینکدین', { dir: 'ltr', md: 12, placeholder: 'https://linkedin.com/in/...' })}
            {text('homeAdderess', 'آدرس', { md: 12 })}
            {text('latitude', 'عرض جغرافیایی', { dir: 'ltr' })}
            {text('longitude', 'طول جغرافیایی', { dir: 'ltr' })}
            {text('userAbout', 'درباره من', { md: 12, type: 'textarea', rows: 4 })}
            <Col xs='12' className='mb-1'>
              <Controller
                name='receiveMessageEvent'
                control={control}
                render={({ field }) => (
                  <div className='form-switch form-check-primary d-flex align-items-center'>
                    <Input type='switch' id='acc-receiveMessageEvent' checked={!!field.value} onChange={e => field.onChange(e.target.checked)} />
                    <Label className='form-check-label ms-50 mb-0' for='acc-receiveMessageEvent'>
                      دریافت پیام رویدادها و اطلاعیه‌ها
                    </Label>
                  </div>
                )}
              />
            </Col>
            <Col className='mt-2' sm='12'>
              <Button type='submit' className='me-1' color='primary' disabled={saving}>
                {saving && <Spinner size='sm' className='me-50' />}
                ذخیره تغییرات
              </Button>
              <Button color='secondary' outline type='button' disabled={saving || !isDirty} onClick={() => reset(toValues(profile))}>
                بازنشانی
              </Button>
            </Col>
          </Row>
        </Form>
      </CardBody>
    </Card>
  )
}

export default AccountTab
