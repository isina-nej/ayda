import { useEffect, useState } from 'react'
import { Card, CardBody, CardHeader, CardText, CardTitle, Input, Label, Spinner } from 'reactstrap'
import { Shield } from 'react-feather'

import Avatar from '@components/avatar'
import { confirmAction } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess } from '@src/services/api'

import { ROLE_LIST, ROLE_META, getUserRoles, roleLabel } from '../constants'

const ROLE_DESCRIPTIONS = {
  superadmin: 'دسترسی کامل به تمام بخش‌های سیستم',
  admin: 'مدیریت کاربران، دوره‌ها و محتوای سایت',
  teacher: 'ایجاد و مدیریت دوره‌ها و دانشجویان خود',
  student: 'ثبت‌نام در دوره‌ها و استفاده از پنل دانشجویی'
}

const RolesTab = ({ user, onChanged }) => {
  const [roles, setRoles] = useState(getUserRoles(user))
  const [busy, setBusy] = useState(null)

  useEffect(() => setRoles(getUserRoles(user)), [user])

  const toggle = async (role, enable) => {
    const ok = await confirmAction({
      title: enable ? 'افزودن نقش' : 'حذف نقش',
      text: `نقش «${roleLabel(role.name)}» ${enable ? 'به کاربر اضافه' : 'از کاربر حذف'} شود؟`,
      danger: !enable
    })
    if (!ok) return
    setBusy(role.id)
    try {
      const res = ensureSuccess(await api.post('/User/AddUserAccess', { roleId: role.id, userId: Number(user.id) }, { params: { Enable: enable } }))
      notifySuccess(res, enable ? 'نقش به کاربر اضافه شد' : 'نقش از کاربر حذف شد')
      setRoles(r => (enable ? Array.from(new Set([...r, role.name])) : r.filter(x => x !== role.name)))
      onChanged?.()
    } catch (e) {
      notifyError(e)
    } finally {
      setBusy(null)
    }
  }

  return (
    <Card>
      <CardHeader className='border-bottom'>
        <div>
          <CardTitle tag='h4'>نقش‌ها و دسترسی‌ها</CardTitle>
          <CardText className='font-small-3 text-muted mb-0 mt-25'>هر تغییر بلافاصله روی دسترسی کاربر اعمال می‌شود</CardText>
        </div>
      </CardHeader>
      <CardBody className='pt-2'>
        {ROLE_LIST.map((role, idx) => {
          const checked = roles.includes(role.name)
          return (
            <div key={role.id} className={`d-flex align-items-center justify-content-between ${idx < ROLE_LIST.length - 1 ? 'mb-2' : ''}`}>
              <div className='d-flex align-items-center' style={{ minWidth: 0 }}>
                <Avatar color={ROLE_META[role.name]?.color || 'light-primary'} icon={<Shield size={18} />} className='me-1 flex-shrink-0' />
                <div style={{ minWidth: 0 }}>
                  <h6 className='mb-0'>{roleLabel(role.name)}</h6>
                  <small className='text-muted'>{ROLE_DESCRIPTIONS[role.name]}</small>
                </div>
              </div>
              <div className='d-flex align-items-center flex-shrink-0 ms-1'>
                {busy === role.id ? <Spinner size='sm' className='me-1' /> : null}
                <div className='form-switch form-check-primary'>
                  <Input type='switch' id={`role-${role.id}`} checked={checked} disabled={busy !== null} onChange={() => toggle(role, !checked)} />
                  <Label className='form-check-label' for={`role-${role.id}`} />
                </div>
              </div>
            </div>
          )
        })}
      </CardBody>
    </Card>
  )
}

export default RolesTab
