import { Fragment, useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Alert, Badge, Button, Card, CardBody, CardHeader, CardText, CardTitle, Col, FormFeedback, Input, Label, ListGroup, ListGroupItem, Row } from 'reactstrap'
import { BarChart2, Info, Layers, Monitor, Plus, Users } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import { DataTableCard, EmptyState, EntityAvatar, ErrorState, FormModal, Loader } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatNumber } from '@src/utility/format'

const typeLabels = { online: 'آنلاین', offline: 'حضوری', inperson: 'حضوری', 'in-person': 'حضوری', hybrid: 'ترکیبی', both: 'ترکیبی' }
const typeLabel = t => {
  const raw = String(t.typeName || t.name || '').trim()
  return typeLabels[raw.toLowerCase()] || raw || '—'
}

const LevelFormModal = ({ open, toggle, onSaved }) => {
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: { levelName: '' } })

  useEffect(() => {
    if (open) reset({ levelName: '' })
  }, [open])

  const onSubmit = async values => {
    setSaving(true)
    try {
      const res = ensureSuccess(await api.post('/CourseLevel', { levelName: values.levelName.trim() }))
      notifySuccess(res, 'سطح دوره افزوده شد')
      toggle()
      onSaved()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormModal
      isOpen={open}
      toggle={toggle}
      title='افزودن سطح دوره'
      subtitle='پس از ثبت، امکان ویرایش یا حذف سطح وجود ندارد.'
      onSubmit={handleSubmit(onSubmit)}
      loading={saving}
    >
      <Col xs={12}>
        <Label className='form-label' for='levelName'>
          نام سطح <span className='text-danger'>*</span>
        </Label>
        <Controller
          name='levelName'
          control={control}
          rules={{ required: 'نام سطح الزامی است' }}
          render={({ field }) => <Input id='levelName' placeholder='مثلا: پیشرفته' invalid={!!errors.levelName} {...field} />}
        />
        {errors.levelName && <FormFeedback>{errors.levelName.message}</FormFeedback>}
      </Col>
    </FormModal>
  )
}

const CourseTypesCard = () => {
  const { data, loading, error, reload } = useApi(() => api.get('/CourseType/GetCourseTypes'), [], { initialData: [], select: d => unwrapList(d) })
  return (
    <Card>
      <CardHeader className='border-bottom'>
        <div>
          <CardTitle tag='h4'>انواع دوره</CardTitle>
          <CardText className='font-small-3 text-muted mb-0 mt-25'>نحوه برگزاری دوره‌ها</CardText>
        </div>
        <Badge color='light-secondary' pill>
          فقط مشاهده
        </Badge>
      </CardHeader>
      <CardBody className='pt-1'>
        {loading ? (
          <Loader className='p-2' />
        ) : error ? (
          <ErrorState text={error} onRetry={reload} />
        ) : data?.length ? (
          <ListGroup flush>
            {data.map((t, i) => {
              const raw = String(t.typeName || t.name || '')
              const label = typeLabel(t)
              return (
                <ListGroupItem key={t.id ?? i} className='d-flex align-items-center px-0'>
                  <EntityAvatar icon={label === 'حضوری' ? Users : Monitor} color='light-info' />
                  <div className='d-flex flex-column' style={{ minWidth: 0 }}>
                    <span className='fw-bolder py-50'>{label}</span>
                    {label !== raw && raw ? (
                      <small className='text-muted text-truncate' dir='ltr'>
                        {raw}
                      </small>
                    ) : null}
                  </div>
                </ListGroupItem>
              )
            })}
          </ListGroup>
        ) : (
          <EmptyState text='نوع دوره‌ای ثبت نشده است' icon={Layers} />
        )}
      </CardBody>
    </Card>
  )
}

const CourseLevels = () => {
  const { data, loading, error, reload } = useApi(() => api.get('/CourseLevel/GetAllCourseLevel'), [], { initialData: [], select: d => unwrapList(d) })
  const [open, setOpen] = useState(false)

  const columns = [
    {
      name: 'ردیف',
      width: '90px',
      selector: r => (data || []).indexOf(r) + 1,
      cell: r => <span className='text-muted'>{formatNumber((data || []).indexOf(r) + 1)}</span>
    },
    {
      name: 'نام سطح',
      selector: r => r.levelName,
      sortable: true,
      minWidth: '200px',
      cell: r => (
        <div className='d-flex align-items-center' style={{ minWidth: 0 }}>
          <EntityAvatar icon={BarChart2} />
          <span className='fw-bolder py-50' title={r.levelName}>
            {r.levelName || '—'}
          </span>
        </div>
      )
    }
  ]

  return (
    <Fragment>
      <Breadcrumbs
        title='سطوح دوره'
        data={[{ title: 'اطلاعات پایه' }, { title: 'سطوح دوره' }]}
        actions={
          <Button color='primary' onClick={() => setOpen(true)}>
            <Plus size={14} className='me-50' />
            افزودن سطح
          </Button>
        }
      />
      <Alert color='info'>
        <div className='alert-body d-flex align-items-center'>
          <Info size={16} className='me-50 flex-shrink-0' />
          <span>سطوح دوره فقط قابل افزودن هستند؛ ویرایش و حذف سطح‌های موجود در حال حاضر امکان‌پذیر نیست.</span>
        </div>
      </Alert>
      <Row>
        <Col lg={8} xs={12}>
          <DataTableCard
            columns={columns}
            data={data}
            loading={loading}
            searchKeys={['levelName']}
            exportName='course-levels'
            noDataComponent={error ? <ErrorState text={error} onRetry={reload} /> : <EmptyState icon={BarChart2} text='هنوز سطحی برای دوره‌ها ثبت نشده است' />}
          />
        </Col>
        <Col lg={4} xs={12}>
          <CourseTypesCard />
        </Col>
      </Row>
      <LevelFormModal open={open} toggle={() => setOpen(false)} onSaved={reload} />
    </Fragment>
  )
}

export default CourseLevels
