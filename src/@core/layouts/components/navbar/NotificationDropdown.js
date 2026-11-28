import { Link } from 'react-router-dom'
import PerfectScrollbar from 'react-perfect-scrollbar'
import { Bell, Check } from 'react-feather'
import { Badge, DropdownMenu, DropdownItem, DropdownToggle, UncontrolledDropdown, Button } from 'reactstrap'

import Avatar from '@components/avatar'
import api, { unwrapList, notifyError } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDateTime, formatNumber } from '@src/utility/format'

const NotificationDropdown = () => {
  const { data, setData, reload } = useApi(() => api.get('/v2/notification/alert/mineNoSeen'), [], { initialData: [], select: d => unwrapList(d) })
  const items = data || []

  const markSeen = async id => {
    try {
      await api.patch(`/v2/notification/alert/see/${id}`)
      setData(items.filter(n => (n.id ?? n._id) !== id))
    } catch (e) {
      notifyError(e)
    }
  }

  const markAll = async () => {
    await Promise.allSettled(items.map(n => api.patch(`/v2/notification/alert/see/${n.id ?? n._id}`)))
    reload()
  }

  return (
    <UncontrolledDropdown tag='li' className='dropdown-notification nav-item' onToggle={(e, open) => open && reload()}>
      <DropdownToggle tag='a' className='nav-link' href='/' onClick={e => e.preventDefault()}>
        <Bell size={21} />
        {items.length ? (
          <Badge pill color='danger' className='badge-up'>
            {items.length > 99 ? '+۹۹' : formatNumber(items.length)}
          </Badge>
        ) : null}
      </DropdownToggle>
      <DropdownMenu tag='ul' className='dropdown-menu-media mt-0'>
        <li className='dropdown-menu-header'>
          <DropdownItem className='d-flex' tag='div' header>
            <h4 className='notification-title mb-0 me-auto'>اعلان‌ها</h4>
            <Badge tag='div' color='light-primary' pill>
              {formatNumber(items.length)} جدید
            </Badge>
          </DropdownItem>
        </li>
        <PerfectScrollbar component='li' className='media-list scrollable-container' options={{ wheelPropagation: false }}>
          {items.length === 0 ? (
            <div className='p-2 text-center text-muted'>اعلان خوانده نشده‌ای ندارید</div>
          ) : (
            items.map(item => {
              const id = item.id ?? item._id
              return (
                <div key={id} className='d-flex'>
                  <div className='list-item d-flex align-items-start w-100'>
                    <div className='me-1'>
                      <Avatar icon={<Bell size={14} />} color='light-primary' />
                    </div>
                    <div className='list-item-body flex-grow-1'>
                      <p className='media-heading mb-25'>{item.message || item.text || item.title}</p>
                      <small className='notification-text'>{formatDateTime(item.createdAt || item.insertDate || item.date)}</small>
                    </div>
                    <Button color='flat-success' size='sm' className='btn-icon' title='خوانده شد' onClick={() => markSeen(id)}>
                      <Check size={14} />
                    </Button>
                  </div>
                </div>
              )
            })
          )}
        </PerfectScrollbar>
        <li className='dropdown-menu-footer d-flex gap-1'>
          <Button color='primary' outline block disabled={!items.length} onClick={markAll}>
            همه خوانده شد
          </Button>
          <Button color='primary' block tag={Link} to='/notifications'>
            ارسال اعلان
          </Button>
        </li>
      </DropdownMenu>
    </UncontrolledDropdown>
  )
}

export default NotificationDropdown
