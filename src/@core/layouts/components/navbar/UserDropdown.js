// ** React Imports
import { Link, useNavigate } from 'react-router-dom'

// ** Store & Actions
import { useDispatch, useSelector } from 'react-redux'
import { handleLogout } from '@store/authentication'

// ** Third Party Components
import { User, Settings, Power, MessageSquare } from 'react-feather'
import { UncontrolledDropdown, DropdownMenu, DropdownToggle, DropdownItem } from 'reactstrap'

// ** Custom Components
import Avatar from '@components/avatar'
import { resolveImage } from '@src/services/api'
import { roleLabel } from '@src/services/session'

const UserDropdown = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const userData = useSelector(state => state.auth.userData) || {}

  const avatar = resolveImage(userData.avatar)
  const roles = userData.roles || []
  const mainRole = roles.find(r => ['superadmin', 'admin'].includes(String(r).toLowerCase())) || roles[0]

  const logout = e => {
    e.preventDefault()
    dispatch(handleLogout())
    navigate('/login', { replace: true })
  }

  return (
    <UncontrolledDropdown tag='li' className='dropdown-user nav-item'>
      <DropdownToggle href='/' tag='a' className='nav-link dropdown-user-link' onClick={e => e.preventDefault()}>
        <div className='user-nav d-sm-flex d-none'>
          <span className='user-name fw-bold'>{userData.fullName || userData.email || 'کاربر'}</span>
          <span className='user-status'>{mainRole ? roleLabel(mainRole) : ''}</span>
        </div>
        {avatar ? (
          <Avatar img={avatar} imgHeight='40' imgWidth='40' status='online' />
        ) : (
          <Avatar initials content={userData.fullName || 'کاربر'} color='light-primary' status='online' />
        )}
      </DropdownToggle>
      <DropdownMenu end>
        {userData.id ? (
          <DropdownItem tag={Link} to={`/users/${userData.id}`}>
            <User size={14} className='me-75' />
            <span className='align-middle'>پروفایل من</span>
          </DropdownItem>
        ) : null}
        <DropdownItem tag={Link} to='/account-settings'>
          <Settings size={14} className='me-75' />
          <span className='align-middle'>تنظیمات حساب</span>
        </DropdownItem>
        <DropdownItem tag={Link} to='/tickets'>
          <MessageSquare size={14} className='me-75' />
          <span className='align-middle'>تیکت‌ها</span>
        </DropdownItem>
        <DropdownItem divider />
        <DropdownItem tag='a' href='/login' onClick={logout}>
          <Power size={14} className='me-75' />
          <span className='align-middle'>خروج</span>
        </DropdownItem>
      </DropdownMenu>
    </UncontrolledDropdown>
  )
}

export default UserDropdown
