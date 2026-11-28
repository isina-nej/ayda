import { useEffect, useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Alert, Badge, Button, Card, CardBody, CardHeader, CardTitle, Col, FormFeedback, Input, Label, Row } from 'reactstrap'
import { Edit, Eye, Plus, Trash2 } from 'react-feather'

import { DataTableCard, ErrorState, FormModal, Loader, RowActions, SelectInput, confirmDelete, promptText } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDateTime, formatNumber } from '@src/utility/format'

import { createdAtOf, entityId, nameOf } from '../shared'
import { ScoreDetailModal, fieldIdOf, fieldNameOf, flattenScoreRecords, toNum, totalOf } from './scoreUtils'

const rangeText = f => {
  const min = toNum(f.min)
  const max = toNum(f.max)
  if (min === null && max === null) return ''
  return `${formatNumber(min ?? 0)} تا ${formatNumber(max ?? '—')}`
}

const AddScoreModal = ({ open, toggle, fields, teamOptions, onSaved }) => {
  const [saving, setSaving] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: { teamId: null, scores: {} } })

  useEffect(() => {
    if (open) reset({ teamId: null, scores: Object.fromEntries(fields.map(f => [entityId(f), ''])) })
  }, [open, fields])

  const onSubmit = async values => {
    setSaving(true)
    try {
      const listOfScore = fields
        .map(f => ({ fieldId: entityId(f), score: values.scores?.[entityId(f)] }))
        .filter(s => s.score !== '' && s.score !== undefined && s.score !== null)
        .map(s => ({ ...s, score: String(s.score) }))
      const res = ensureSuccess(await api.post('/v2/tournament/referee/addScore', { listOfScore, teamId: values.teamId }))
      notifySuccess(res, 'نمرات ثبت شد')
      toggle()
      onSaved()
    } catch (e) {
      notifyError(e)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormModal isOpen={open} toggle={toggle} title='ثبت نمره برای تیم' subtitle='برای هر معیار نمره را در بازه مجاز وارد کنید' onSubmit={handleSubmit(onSubmit)} loading={saving} size='lg' submitText='ثبت نمرات'>
      <Col xs={12}>
        <Label className='form-label'>تیم</Label>
        <Controller
          name='teamId'
          control={control}
          rules={{ required: 'انتخاب تیم الزامی است' }}
          render={({ field }) => <SelectInput options={teamOptions} value={field.value} onChange={v => field.onChange(v)} invalid={!!errors.teamId} />}
        />
        {errors.teamId && <FormFeedback className='d-block'>{errors.teamId.message}</FormFeedback>}
      </Col>
      {!fields.length ? (
        <Col xs={12}>
          <Alert color='warning' className='mb-0'>
            <div className='alert-body'>برای این تورنمنت معیار امتیازدهی تعریف نشده است.</div>
          </Alert>
        </Col>
      ) : (
        fields.map(f => {
          const fid = entityId(f)
          const min = toNum(f.min)
          const max = toNum(f.max)
          const err = errors.scores?.[fid]
          return (
            <Col md={6} xs={12} key={fid}>
              <Label className='form-label' for={`score-${fid}`}>
                {nameOf(f) || 'معیار'} {rangeText(f) ? <small className='text-muted'>({rangeText(f)})</small> : null}
              </Label>
              <Controller
                name={`scores.${fid}`}
                control={control}
                rules={{
                  required: 'نمره الزامی است',
                  validate: v => {
                    const n = Number(v)
                    if (isNaN(n)) return 'عدد نامعتبر'
                    if (min !== null && n < min) return `حداقل ${formatNumber(min)}`
                    if (max !== null && n > max) return `حداکثر ${formatNumber(max)}`
                    return true
                  }
                }}
                render={({ field }) => <Input id={`score-${fid}`} type='number' step='any' min={min ?? undefined} max={max ?? undefined} invalid={!!err} {...field} />}
              />
              {err && <FormFeedback>{err.message}</FormFeedback>}
            </Col>
          )
        })
      )}
    </FormModal>
  )
}

const RefereeTab = ({ tournamentId, teams }) => {
  const fieldsApi = useApi(() => api.get(`/v2/tournament/referee/ScoreFields/${tournamentId}`), [tournamentId], { initialData: [], select: d => unwrapList(d) })
  const scoresApi = useApi(() => api.get(`/v2/tournament/referee/myScore/${tournamentId}`), [tournamentId], {
    initialData: [],
    select: d => flattenScoreRecords(d)
  })
  const [addOpen, setAddOpen] = useState(false)
  const [detail, setDetail] = useState(null)

  const fields = fieldsApi.data
  const fieldById = useMemo(() => new Map(fields.map(f => [String(entityId(f)), f])), [fields])

  const teamOptions = useMemo(() => {
    const map = new Map()
    ;(teams || []).forEach(t => entityId(t) !== undefined && map.set(String(entityId(t)), nameOf(t) || 'تیم بدون نام'))
    scoresApi.data.forEach(s => s.teamId !== undefined && !map.has(String(s.teamId)) && map.set(String(s.teamId), s.teamName || 'تیم'))
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }))
  }, [teams, scoresApi.data])

  const teamName = s => s.teamName || teamOptions.find(o => o.value === String(s.teamId))?.label || '—'
  const fieldLabel = s => fieldNameOf(s) || nameOf(fieldById.get(String(fieldIdOf(s)))) || '—'

  const edit = async s => {
    const f = fieldById.get(String(fieldIdOf(s))) || {}
    const value = await promptText({
      title: 'ویرایش نمره',
      inputLabel: `${fieldLabel(s)}${rangeText(f) ? ` (${rangeText(f)})` : ''}`,
      inputValue: String(totalOf(s) ?? ''),
      confirmText: 'ذخیره'
    })
    if (value === null) return
    const n = Number(value)
    const min = toNum(f.min)
    const max = toNum(f.max)
    if (isNaN(n) || (min !== null && n < min) || (max !== null && n > max)) {
      toast.error('نمره واردشده معتبر نیست')
      return
    }
    try {
      const sid = entityId(s)
      const res = ensureSuccess(await api.put(`/v2/tournament/referee/updateScore/${sid}`, { id: sid, score: String(n) }))
      notifySuccess(res, 'نمره ویرایش شد')
      scoresApi.reload()
    } catch (e) {
      notifyError(e)
    }
  }

  const remove = async s => {
    if (!(await confirmDelete(`نمره «${fieldLabel(s)}» برای تیم «${teamName(s)}»`))) return
    try {
      const res = ensureSuccess(await api.delete(`/v2/tournament/referee/score/${entityId(s)}`))
      notifySuccess(res, 'نمره حذف شد')
      scoresApi.reload()
    } catch (e) {
      notifyError(e)
    }
  }

  const columns = [
    { name: 'تیم', minWidth: '130px', sortable: true, selector: s => teamName(s), cell: s => <span className='fw-bolder'>{teamName(s)}</span> },
    { name: 'معیار', minWidth: '130px', sortable: true, wrap: true, selector: s => fieldLabel(s), cell: s => fieldLabel(s) },
    { name: 'نمره', width: '80px', sortable: true, selector: s => totalOf(s) ?? 0, cell: s => <span className='fw-bolder'>{formatNumber(totalOf(s), '—')}</span> },
    { name: 'تاریخ ثبت', width: '150px', selector: s => formatDateTime(createdAtOf(s)), cell: s => <span className='text-nowrap'>{formatDateTime(createdAtOf(s))}</span> },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: s => (
        <RowActions
          items={[
            { label: 'مشاهده جزئیات', icon: Eye, onClick: () => setDetail({ teamId: s.teamId, teamName: teamName(s) }), hidden: s.teamId === undefined },
            { label: 'ویرایش نمره', icon: Edit, onClick: () => edit(s), hidden: entityId(s) === undefined },
            { label: 'حذف نمره', icon: Trash2, color: 'danger', onClick: () => remove(s), hidden: entityId(s) === undefined }
          ]}
        />
      )
    }
  ]

  return (
    <Row>
      <Col lg={4} xs={12}>
        <Card>
          <CardHeader className='border-bottom'>
            <div>
              <CardTitle tag='h4'>معیارهای داوری</CardTitle>
              <p className='font-small-3 text-muted mb-0 mt-25'>بازه مجاز نمره هر معیار</p>
            </div>
          </CardHeader>
          <CardBody className='pt-2'>
            {fieldsApi.loading ? (
              <Loader className='p-2' />
            ) : fieldsApi.error ? (
              <ErrorState text={fieldsApi.error} onRetry={fieldsApi.reload} />
            ) : !fields.length ? (
              <p className='text-muted mb-0'>معیاری برای داوری تعریف نشده است.</p>
            ) : (
              fields.map(f => (
                <div key={entityId(f)} className='d-flex justify-content-between align-items-center gap-1 mb-1'>
                  <span>{nameOf(f)}</span>
                  {rangeText(f) ? (
                    <Badge color='light-primary' pill className='text-nowrap'>
                      {rangeText(f)}
                    </Badge>
                  ) : null}
                </div>
              ))
            )}
            <Button color='primary' block className='mt-2' onClick={() => setAddOpen(true)} disabled={fieldsApi.loading || !!fieldsApi.error}>
              <Plus size={14} className='me-50' />
              ثبت نمره برای تیم
            </Button>
          </CardBody>
        </Card>
      </Col>
      <Col lg={8} xs={12}>
        <DataTableCard
          title='نمرات ثبت‌شده توسط من'
          columns={columns}
          data={scoresApi.data}
          loading={scoresApi.loading}
          searchKeys={[s => teamName(s), s => fieldLabel(s)]}
          exportName='my-scores'
          noDataText={scoresApi.error || 'هنوز نمره‌ای ثبت نکرده‌اید'}
        />
      </Col>
      <AddScoreModal open={addOpen} toggle={() => setAddOpen(o => !o)} fields={fields} teamOptions={teamOptions} onSaved={scoresApi.reload} />
      <ScoreDetailModal
        open={!!detail}
        toggle={() => setDetail(null)}
        title='جزئیات نمرات من'
        subtitle={detail?.teamName}
        url={detail ? `/v2/tournament/referee/ScoreDetail/${detail.teamId}` : null}
      />
    </Row>
  )
}

export default RefereeTab
