import { Fragment } from 'react'
import classnames from 'classnames'
import { Badge, Button, Card, CardBody, Input, Label } from 'reactstrap'
import { Lock, Plus } from 'react-feather'

import { formatNumber } from '@src/utility/format'
import illustration from '@src/assets/images/pages/calendar-illustration.png'

import { statusFilters } from './utils'

const SidebarLeft = ({ selected, setSelected, onlyLocked, setOnlyLocked, onAdd, toggleSidebar, counts, loading, sources = [], source, setSource }) => {
  const toggleFilter = key => setSelected(s => (s.includes(key) ? s.filter(k => k !== key) : [...s, key]))

  return (
    <Fragment>
      <Card className='sidebar-wrapper shadow-none'>
        <CardBody className='card-body d-flex justify-content-center my-sm-0 mb-3'>
          <Button
            color='primary'
            block
            onClick={() => {
              toggleSidebar(false)
              onAdd()
            }}
          >
            <Plus size={14} className='me-50' />
            <span className='align-middle'>افزودن جلسه</span>
          </Button>
        </CardBody>
        <CardBody>
          {sources.length > 1 ? (
            <Fragment>
              <h5 className='section-label mb-1'>
                <span className='align-middle'>نمایش تقویم</span>
              </h5>
              {sources.map(s => (
                <div key={s.key} className='form-check mb-1'>
                  <Input type='radio' id={`source-${s.key}`} name='schedule-source' checked={source === s.key} onChange={() => setSource(s.key)} />
                  <Label className='form-check-label' for={`source-${s.key}`}>
                    {s.label}
                  </Label>
                </div>
              ))}
              <hr />
            </Fragment>
          ) : null}
          <h5 className='section-label mb-1'>
            <span className='align-middle'>فیلتر وضعیت</span>
          </h5>
          <div className='form-check mb-1'>
            <Input
              id='view-all'
              type='checkbox'
              className='select-all'
              checked={selected.length === statusFilters.length}
              onChange={e => setSelected(e.target.checked ? statusFilters.map(f => f.key) : [])}
            />
            <Label className='form-check-label' for='view-all'>
              نمایش همه
            </Label>
          </div>
          <div className='calendar-events-filter'>
            {statusFilters.map(filter => (
              <div key={filter.key} className={classnames('form-check mb-1 d-flex align-items-center', `form-check-${filter.color}`)}>
                <Input type='checkbox' className='input-filter' id={`${filter.key}-event`} checked={selected.includes(filter.key)} onChange={() => toggleFilter(filter.key)} />
                <Label className='form-check-label ms-50 flex-grow-1' for={`${filter.key}-event`}>
                  {filter.label}
                </Label>
                <Badge color={`light-${filter.color}`} pill>
                  {loading ? '...' : formatNumber(counts[filter.key] || 0)}
                </Badge>
              </div>
            ))}
          </div>
          <hr />
          <div className='form-switch form-check-danger'>
            <Input type='switch' id='only-locked' checked={onlyLocked} onChange={e => setOnlyLocked(e.target.checked)} />
            <Label className='form-check-label ms-50' for='only-locked'>
              فقط جلسات قفل‌شده
            </Label>
          </div>
          <div className='d-flex align-items-center text-muted font-small-3 mt-2'>
            <Lock size={12} className='me-50 flex-shrink-0' />
            <span>حضور و غیاب قفل‌شده</span>
          </div>
          <small className='text-muted d-block mt-50'>برای مشاهده جزئیات یا تغییر قفل، روی جلسه کلیک کنید.</small>
        </CardBody>
      </Card>
      <div className='mt-auto'>
        <img className='img-fluid' src={illustration} alt='' />
      </div>
    </Fragment>
  )
}

export default SidebarLeft
