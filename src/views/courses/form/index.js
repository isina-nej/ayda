import { Fragment, useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Card, CardBody, Form } from 'reactstrap'
import { Cpu, FileText, Image as ImageIcon, Info } from 'react-feather'

import Wizard from '@components/wizard'
import Breadcrumbs from '@components/breadcrumbs'
import { ErrorState, Loader } from '@src/components'
import api, { ensureSuccess, getErrorMessage, notifyError, notifySuccess, toFormData, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { describeToText, textToEditorJs, toISO } from '@src/utility/format'

import { BasicInfoStep, DetailsStep, ImageStep, TechStep } from './steps'
import { loadCourse, pick, truncate } from '../common/utils'

const emptyValues = {
  title: '',
  miniDescribe: '',
  describe: '',
  googleTitle: '',
  googleSchema: '',
  uniqeUrlString: '',
  shortLink: '',
  courseTypeId: null,
  courseLvlId: null,
  statusId: null,
  teacherId: null,
  tremId: null,
  classId: null,
  capacity: '',
  sessionNumber: '',
  cost: '',
  currentCoursePaymentNumber: '',
  startTime: '',
  endTime: '',
  image: null,
  imageAddress: '',
  tumbImageAddress: '',
  techIds: []
}

const STEP_FIELDS = [
  ['title', 'miniDescribe', 'describe', 'googleTitle', 'googleSchema', 'uniqeUrlString', 'shortLink'],
  ['courseTypeId', 'courseLvlId', 'teacherId', 'tremId', 'classId', 'statusId', 'capacity', 'sessionNumber', 'cost', 'currentCoursePaymentNumber', 'startTime', 'endTime'],
  ['imageAddress', 'tumbImageAddress'],
  ['techIds']
]

const existingTechs = (course, techs = []) => {
  const list = [
    ...(course?.courseTech || course?.courseTeches || course?.technologies || course?.techs || []),
    ...(course?._publicDetails?.courseTech || [])
  ]
  const ids = new Set()
  list.forEach(t => {
    if (t?.techId) ids.add(String(t.techId))
    const name = t?.tech?.techName || t?.techName
    if (name) {
      const m = techs.find(x => x.techName === name)
      if (m) ids.add(String(m.id))
    }
  })
  return [...ids]
}

const toValues = (c, techIds) => ({
  ...emptyValues,
  title: c.title || '',
  miniDescribe: c.miniDescribe || '',
  describe: describeToText(c.describe),
  googleTitle: c.googleTitle || '',
  googleSchema: pick(c, 'googleSchema', 'googleDescribe') || '',
  uniqeUrlString: pick(c, 'uniqeUrlString', 'uniqueUrlString') || '',
  shortLink: c.shortLink || '',
  courseTypeId: pick(c, 'courseTypeId', 'typeId') ?? null,
  courseLvlId: pick(c, 'courseLvlId', 'courseLevelId', 'levelId') ?? null,
  statusId: pick(c, 'statusId', 'courseStatusId') ?? null,
  teacherId: pick(c, 'teacherId') ?? null,
  tremId: pick(c, 'tremId', 'termId') ?? null,
  classId: pick(c, 'classId', 'classRoomId') ?? null,
  capacity: c.capacity ?? '',
  sessionNumber: c.sessionNumber ?? '',
  cost: c.cost ?? '',
  currentCoursePaymentNumber: pick(c, 'currentCoursePaymentNumber', 'paymentNumber') ?? '',
  startTime: toISO(c.startTime) || '',
  endTime: toISO(c.endTime) || '',
  imageAddress: '',
  tumbImageAddress: '',
  techIds
})

const findCreatedCourseId = async (res, title) => {
  const d = res?.data || {}
  const direct = pick(d, 'id', 'courseId') || pick(d.data || {}, 'id', 'courseId') || (typeof d.data === 'string' ? d.data : undefined)
  if (direct) return direct
  try {
    const list = await api.get('/Course/CourseList', { params: { PageNumber: 1, RowsOfPage: 20, Query: title } })
    const rows = unwrapList(list.data, 'courseDtos').filter(c => c.title === title)
    rows.sort((x, y) => new Date(y.lastUpdate || 0) - new Date(x.lastUpdate || 0))
    return rows[0]?.courseId
  } catch (e) {
    return undefined
  }
}

const CourseForm = () => {
  const { id } = useParams()
  const isEdit = !!id
  const navigate = useNavigate()
  const ref = useRef(null)
  const [stepper, setStepper] = useState(null)
  const [saving, setSaving] = useState(false)
  const [course, setCourse] = useState(null)
  const [courseError, setCourseError] = useState(null)
  const [courseLoading, setCourseLoading] = useState(isEdit)
  const [existingTechIds, setExistingTechIds] = useState([])

  const { data: meta, loading: metaLoading } = useApi(() => api.get('/Course/GetCreate'), [], { initialData: null })

  const {
    control,
    handleSubmit,
    reset,
    trigger,
    watch,
    setValue,
    getValues,
    formState: { errors }
  } = useForm({ defaultValues: emptyValues })

  const fetchCourse = () => {
    setCourseLoading(true)
    setCourseError(null)
    loadCourse(id)
      .then(setCourse)
      .catch(e => setCourseError(getErrorMessage(e, 'دوره یافت نشد')))
      .finally(() => setCourseLoading(false))
  }

  useEffect(() => {
    if (isEdit) fetchCourse()
    else {
      setCourse(null)
      reset(emptyValues)
    }
  }, [id])

  useEffect(() => {
    if (isEdit || metaLoading || getValues('statusId')) return
    const first = meta?.statusDtos?.[0]?.id
    if (first) setValue('statusId', first)
  }, [isEdit, metaLoading, meta])

  useEffect(() => {
    if (!isEdit || !course || metaLoading) return
    const techIds = existingTechs(course, meta?.technologyDtos)
    setExistingTechIds(techIds)
    reset(toValues(course, techIds))
  }, [course, metaLoading])

  const goNext = async index => {
    const ok = await trigger(STEP_FIELDS[index])
    if (ok && stepper) stepper.next()
  }

  const onInvalid = errs => {
    const idx = STEP_FIELDS.findIndex(fields => fields.some(f => errs[f]))
    if (idx >= 0 && stepper) stepper.to(idx + 1)
    toast.error('لطفا خطاهای فرم را برطرف کنید')
  }

  const onSubmit = async values => {
    setSaving(true)
    try {
      const originalText = isEdit ? describeToText(course?.describe) : null
      const describe = isEdit && values.describe === originalText ? course.describe : textToEditorJs(values.describe)
      const body = {
        Title: values.title,
        Describe: describe,
        MiniDescribe: values.miniDescribe,
        Capacity: values.capacity,
        CourseTypeId: values.courseTypeId,
        SessionNumber: values.sessionNumber,
        CurrentCoursePaymentNumber: values.currentCoursePaymentNumber === '' ? 0 : values.currentCoursePaymentNumber,
        TremId: values.tremId,
        ClassId: values.classId,
        CourseLvlId: values.courseLvlId,
        CourseStatusId: values.statusId,
        TeacherId: values.teacherId,
        Cost: values.cost,
        UniqeUrlString: values.uniqeUrlString,
        Image: values.image || undefined,
        StartTime: toISO(values.startTime),
        EndTime: toISO(values.endTime),
        GoogleSchema: values.googleSchema,
        GoogleTitle: values.googleTitle,
        ShortLink: values.shortLink,
        ImageAddress: values.imageAddress || (isEdit && !values.image ? course?.imageAddress : undefined),
        TumbImageAddress: values.tumbImageAddress || values.imageAddress || (isEdit && !values.image ? course?.tumbImageAddress : undefined)
      }
      const res = isEdit ? await api.put('/Course', toFormData({ ...body, Id: id })) : await api.post('/Course', toFormData(body))
      ensureSuccess(res)
      notifySuccess(res, isEdit ? 'دوره با موفقیت ویرایش شد' : 'دوره با موفقیت ایجاد شد')

      const courseId = isEdit ? id : await findCreatedCourseId(res, values.title)
      const newTechs = (values.techIds || []).filter(t => !existingTechIds.includes(String(t)))
      if (newTechs.length) {
        if (!courseId) {
          toast.error('شناسه دوره جدید پیدا نشد؛ تکنولوژی‌ها را از صفحه ویرایش دوره اضافه کنید')
        } else {
          try {
            ensureSuccess(await api.post('/Course/AddCourseTechnology', newTechs.map(techId => ({ techId })), { params: { courseId } }))
            toast.success('تکنولوژی‌ها به دوره اضافه شدند')
          } catch (e) {
            notifyError(e, 'افزودن تکنولوژی‌ها با خطا مواجه شد')
          }
        }
      }
      navigate(courseId ? `/courses/${courseId}` : '/courses')
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  const stepProps = { control, errors, watch, setValue, getValues, meta, metaLoading }
  const navFor = i => ({
    onPrev: i > 0 ? () => stepper && stepper.previous() : null,
    onNext: () => goNext(i),
    saving,
    submitText: isEdit ? 'ذخیره تغییرات' : 'ثبت دوره'
  })

  const steps = [
    { id: 'course-basic', title: 'اطلاعات پایه', subtitle: 'عنوان و توضیحات', icon: <FileText size={18} />, content: <BasicInfoStep {...stepProps} nav={navFor(0)} /> },
    { id: 'course-details', title: 'جزئیات', subtitle: 'مدرس، زمان و هزینه', icon: <Info size={18} />, content: <DetailsStep {...stepProps} nav={navFor(1)} /> },
    {
      id: 'course-image',
      title: 'تصویر',
      subtitle: 'تصویر دوره',
      icon: <ImageIcon size={18} />,
      content: <ImageStep {...stepProps} nav={navFor(2)} currentImage={course?.imageAddress || course?.tumbImageAddress} />
    },
    {
      id: 'course-techs',
      title: 'تکنولوژی‌ها',
      subtitle: 'و ثبت نهایی',
      icon: <Cpu size={18} />,
      content: <TechStep {...stepProps} nav={navFor(3)} existingTechIds={existingTechIds} />
    }
  ]

  const title = isEdit ? 'ویرایش دوره' : 'افزودن دوره'

  return (
    <Fragment>
      <Breadcrumbs
        title={title}
        data={[{ title: 'دوره‌ها', link: '/courses' }, ...(isEdit ? [{ title: truncate(course?.title, 40) || 'دوره', link: `/courses/${id}` }] : []), { title }]}
      />
      {isEdit && courseLoading ? (
        <Card>
          <Loader />
        </Card>
      ) : isEdit && courseError ? (
        <Card>
          <CardBody>
            <ErrorState text={courseError} onRetry={fetchCourse} />
          </CardBody>
        </Card>
      ) : (
        <Form onSubmit={handleSubmit(onSubmit, onInvalid)}>
          <div className='modern-horizontal-wizard'>
            <Wizard type='modern-horizontal' ref={ref} steps={steps} options={{ linear: false }} instance={el => setStepper(el)} />
          </div>
        </Form>
      )}
    </Fragment>
  )
}

export default CourseForm
