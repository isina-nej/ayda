import { Fragment, useState } from 'react'
import { Badge, Button, Card, CardBody, Col, Row, Spinner } from 'reactstrap'
import { Bell, BookOpen, Calendar, Edit, PieChart, Power, RotateCcw, Trash2 } from 'react-feather'

import Avatar from '@components/avatar'
import { StatusBadge, confirmAction, confirmDelete } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, resolveImage } from '@src/services/api'
import { formatDate, formatNumber } from '@src/utility/format'

import { RoleBadges, userName, userPicture } from '../constants'
import { COURSE_KEYS, RESERVE_KEYS, buildUpdateBody, findArray, genderLabel } from './helpers'
import EditUserModal from './EditUserModal'
import SendNotificationModal from './SendNotificationModal'

const InfoRow = ({ label, children, title, ltr, wrap }) => {
  const empty = children === null || children === undefined || children === ''
  return (
    <li className='d-flex align-items-start mb-75'>
      <span className='fw-bolder text-nowrap me-1'>{label}:</span>
      {empty ? (
        <span className='text-muted'>—</span>
      ) : (
        <span dir={ltr ? 'ltr' : undefined} className={wrap ? 'text-break' : 'text-truncate'} style={{ minWidth: 0 }} title={wrap ? undefined : title}>
          {children}
        </span>
      )}
    </li>
  )
}

const extUrl = href => (/^https?:\/\//.test(href) ? href : href.startsWith('@') ? `https://t.me/${href.slice(1)}` : `https://${href}`)

const ExtLink = ({ href }) => (
  <a href={extUrl(href)} target='_blank' rel='noopener noreferrer'>
    {href}
  </a>
)

const MiniStat = ({ icon, value, label }) => (
  <div className='d-flex flex-column align-items-center text-center px-50'>
    <Badge color='light-primary' className='rounded p-75'>
      {icon}
    </Badge>
    <h4 className='mb-0 mt-50 text-nowrap'>{value}</h4>
    <small className='text-muted text-nowrap'>{label}</small>
  </div>
)

const UserInfoCard = ({ user, onChanged }) => {
  const [editOpen, setEditOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [busy, setBusy] = useState(null)

  const name = userName(user)
  const img = resolveImage(userPicture(user))
  const courses = findArray(user, COURSE_KEYS)
  const reserves = findArray(user, RESERVE_KEYS)
  const completion = Number(user.profileCompletionPercentage)

  const run = async (key, fn, successText) => {
    setBusy(key)
    try {
      const res = ensureSuccess(await fn())
      notifySuccess(res, successText)
      onChanged?.()
    } catch (e) {
      notifyError(e)
    } finally {
      setBusy(null)
    }
  }

  const toggleActive = async () => {
    const ok = await confirmAction({
      title: user.active ? 'غیرفعال‌سازی کاربر' : 'فعال‌سازی کاربر',
      text: `حساب «${name}» ${user.active ? 'غیرفعال' : 'فعال'} شود؟`,
      danger: !!user.active
    })
    if (ok) run('active', () => api.put('/User/UpdateUser', buildUpdateBody(user, { active: !user.active })), 'وضعیت کاربر تغییر کرد')
  }

  const remove = async () => {
    if (await confirmDelete(`کاربر «${name}»`)) run('delete', () => api.delete('/User/DeleteUser', { data: { userId: user.id } }), 'کاربر حذف شد')
  }

  const restore = async () => {
    if (await confirmAction({ title: 'بازگردانی کاربر', text: `کاربر «${name}» بازگردانی شود؟` })) run('delete', () => api.put('/User/ReverseToActiveUser', { userId: user.id }), 'کاربر بازگردانی شد')
  }

  return (
    <Fragment>
      <Card>
        <CardBody>
          <div className='user-avatar-section'>
            <div className='d-flex align-items-center flex-column'>
              {img ? (
                <img height='110' width='110' alt={name} src={img} className='img-fluid rounded mt-3 mb-2' style={{ objectFit: 'cover' }} />
              ) : (
                <Avatar
                  initials
                  color='light-primary'
                  className='rounded mt-3 mb-2'
                  content={name}
                  contentStyles={{ borderRadius: 0, fontSize: 'calc(40px)', width: '100%', height: '100%' }}
                  style={{ height: '110px', width: '110px' }}
                />
              )}
              <div className='d-flex flex-column align-items-center text-center'>
                <div className='user-info'>
                  <h4 className='text-break'>{name}</h4>
                  <RoleBadges user={user} wrapperClassName='justify-content-center' />
                </div>
              </div>
            </div>
          </div>

          <div className='d-flex justify-content-around my-2 pt-75'>
            <MiniStat icon={<PieChart className='font-medium-2' />} value={`${formatNumber(isNaN(completion) ? 0 : completion)}٪`} label='تکمیل پروفایل' />
            {courses ? <MiniStat icon={<BookOpen className='font-medium-2' />} value={formatNumber(courses.length)} label='دوره' /> : null}
            {reserves ? <MiniStat icon={<Calendar className='font-medium-2' />} value={formatNumber(reserves.length)} label='رزرو' /> : null}
          </div>

          <h4 className='fw-bolder border-bottom pb-50 mb-1'>جزئیات</h4>
          <div className='info-container'>
            <ul className='list-unstyled mb-0'>
              <InfoRow label='شناسه' ltr>
                {user.id !== undefined && user.id !== null ? String(user.id) : null}
              </InfoRow>
              <InfoRow label='نام کاربری' ltr title={user.userName}>
                {user.userName}
              </InfoRow>
              <InfoRow label='ایمیل' ltr title={user.gmail || user.email}>
                {user.gmail || user.email}
              </InfoRow>
              <InfoRow label='ایمیل بازیابی' ltr title={user.recoveryEmail}>
                {user.recoveryEmail}
              </InfoRow>
              <InfoRow label='موبایل' ltr>
                {user.phoneNumber}
              </InfoRow>
              <InfoRow label='وضعیت'>
                {user.isDelete ? <StatusBadge active={false} falseText='حذف‌شده' falseColor='light-danger' /> : <StatusBadge active={!!user.active} />}
              </InfoRow>
              <InfoRow label='کد ملی' ltr>
                {user.nationalCode}
              </InfoRow>
              <InfoRow label='جنسیت'>{genderLabel(user.gender)}</InfoRow>
              <InfoRow label='تاریخ تولد'>{user.birthDay ? formatDate(user.birthDay) : null}</InfoRow>
              <InfoRow label='تاریخ عضویت'>{user.insertDate ? formatDate(user.insertDate) : null}</InfoRow>
              <InfoRow label='ورود دو مرحله‌ای'>
                <StatusBadge active={!!user.twoStepAuth} />
              </InfoRow>
              <InfoRow label='لینکدین' ltr title={user.linkdinProfile}>
                {user.linkdinProfile ? <ExtLink href={user.linkdinProfile} /> : null}
              </InfoRow>
              <InfoRow label='تلگرام' ltr title={user.telegramLink}>
                {user.telegramLink ? <ExtLink href={user.telegramLink} /> : null}
              </InfoRow>
              <InfoRow label='آدرس' wrap>
                {user.homeAdderess}
              </InfoRow>
            </ul>
            {user.userAbout ? (
              <div className='mt-1'>
                <span className='fw-bolder d-block mb-25'>درباره:</span>
                <p className='text-break mb-0' style={{ whiteSpace: 'pre-line' }}>
                  {user.userAbout}
                </p>
              </div>
            ) : null}
          </div>

          <Row className='g-1 pt-2'>
            <Col xs='6'>
              <Button block color='primary' onClick={() => setEditOpen(true)}>
                <Edit size={14} className='me-50' />
                ویرایش
              </Button>
            </Col>
            <Col xs='6'>
              <Button block color='primary' outline onClick={() => setNotifOpen(true)}>
                <Bell size={14} className='me-50' />
                ارسال اعلان
              </Button>
            </Col>
            <Col xs='6'>
              <Button block color={user.active ? 'warning' : 'success'} outline onClick={toggleActive} disabled={!!busy || user.isDelete}>
                {busy === 'active' ? <Spinner size='sm' className='me-50' /> : <Power size={14} className='me-50' />}
                {user.active ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
              </Button>
            </Col>
            <Col xs='6'>
              {user.isDelete ? (
                <Button block color='success' outline onClick={restore} disabled={!!busy}>
                  {busy === 'delete' ? <Spinner size='sm' className='me-50' /> : <RotateCcw size={14} className='me-50' />}
                  بازگردانی
                </Button>
              ) : (
                <Button block color='danger' outline onClick={remove} disabled={!!busy}>
                  {busy === 'delete' ? <Spinner size='sm' className='me-50' /> : <Trash2 size={14} className='me-50' />}
                  حذف
                </Button>
              )}
            </Col>
          </Row>
        </CardBody>
      </Card>
      <EditUserModal open={editOpen} toggle={() => setEditOpen(o => !o)} user={user} onSaved={onChanged} />
      <SendNotificationModal open={notifOpen} toggle={() => setNotifOpen(o => !o)} userId={user.id} userName={name} />
    </Fragment>
  )
}

export default UserInfoCard
