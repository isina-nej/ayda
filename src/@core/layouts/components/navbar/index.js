import { Fragment } from 'react'

import { Menu, Moon, Sun } from 'react-feather'
import { NavItem, NavLink } from 'reactstrap'

import NavbarUser from './NavbarUser'
import NotificationDropdown from './NotificationDropdown'

const ThemeNavbar = props => {
  const { skin, setSkin, setMenuVisibility } = props

  return (
    <Fragment>
      <div className='bookmark-wrapper d-flex align-items-center'>
        <ul className='nav navbar-nav align-items-center'>
          <NavItem className='mobile-menu d-xl-none'>
            <NavLink className='nav-menu-main menu-toggle hidden-xs is-active' onClick={() => setMenuVisibility(true)}>
              <Menu className='ficon' />
            </NavLink>
          </NavItem>
          <NavItem>
            <NavLink className='nav-link-style' onClick={() => setSkin(skin === 'dark' ? 'light' : 'dark')}>
              {skin === 'dark' ? <Sun className='ficon' /> : <Moon className='ficon' />}
            </NavLink>
          </NavItem>
          <NotificationDropdown />
        </ul>
      </div>
      <NavbarUser />
    </Fragment>
  )
}

export default ThemeNavbar
