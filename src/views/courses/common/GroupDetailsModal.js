import { Fragment } from 'react'

import { Badge, Col } from 'reactstrap'

import { AvatarCell, DetailItem, ErrorState, FormModal, Loader, StatusBadge } from '@src/components'
import api, { unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDate, formatNumber } from '@src/utility/format'
import { normalizeCourseUser, pick } from './utils'

const GroupDetailsModal = ({ group, toggle }) => {
  const id = group?._id
  const { data, loading, error, reload } = useApi(() => (id ? api.get('/CourseGroup/Details', { params: { Id: id } }) : Promise.resolve({ data: null, status: 200 })), [id])
  const info = data && typeof data === 'object' ? data.courseGroupDto || data.groupDto || data.courseGroup || data : null
  const members = data && typeof data === 'object' ? unwrapList(data.courseUserListDto || data.courseUsers || data.users || data.students || []) : []
  const fields = info ? [
        ['نام گروه', pick(info, 'groupName') || group?._name],
        ['دوره', pick(info, 'courseName', 'courseTitle') || group?._courseName],
        ['مدرس', pick(info, 'teacherName') || group?._teacherName],
        ['ظرفیت', (pick(info, 'groupCapacity') ?? group?._capacity) !== undefined ? `${formatNumber(pick(info, 'groupCapacity') ?? group?._capacity)} نفر` : '—']
      ].filter(([, v]) => v !== undefined && v !== null && v !== '') : []

  return (
    <FormModal isOpen={!!group} toggle={toggle} title='جزئیات گروه' subtitle={group?._name} hideFooter onSubmit={e => e.preventDefault()}>
      {loading ? (
        <Loader />
      ) : error ? (
        <ErrorState text={error} onRetry={reload} />
      ) : (
        <Fragment>
          <Col xs={12}>
            <ul className='list-unstyled mb-0'>
              {fields.map(([label, value]) => (
                <DetailItem key={label} label={label}>
                  {value}
                </DetailItem>
              ))}
            </ul>
          </Col>
          <Col xs={12}>
            <h6 className='fw-bolder border-bottom pb-50 mb-1'>
              اعضای گروه
              {members.length ? (
                <Badge color='light-primary' pill className='ms-50'>
                  {formatNumber(members.length)}
                </Badge>
              ) : null}
            </h6>
            {members.length ? (
              members.map((m, i) => {
                const u = normalizeCourseUser(m)
                return (
                  <div key={u._id || i} className='d-flex align-items-center justify-content-between mb-75'>
                    <AvatarCell title={u._name} subtitle={u._date ? `عضویت: ${formatDate(u._date)}` : null} />
                    {pick(m, 'peymentDone', 'paymentDone', 'isPaid') !== undefined ? (
                      <StatusBadge active={u._paid} trueText='پرداخت شده' falseText='پرداخت نشده' falseColor='light-danger' />
                    ) : null}
                  </div>
                )
              })
            ) : (
              <p className='text-muted font-small-3 mb-0'>هنوز دانشجویی در این گروه ثبت نشده است.</p>
            )}
          </Col>
        </Fragment>
      )}
    </FormModal>
  )
}

export default GroupDetailsModal
