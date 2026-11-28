import { Fragment, useRef, useState } from 'react'
import { Button, Card, CardBody, Nav, NavItem, NavLink, TabContent, TabPane } from 'reactstrap'
import { Folder, Lock, Search, Slash, Users } from 'react-feather'

import Avatar from '@components/avatar'
import Breadcrumbs from '@components/breadcrumbs'
import { ErrorState } from '@src/components'
import api from '@src/services/api'
import { useApi } from '@hooks/useApi'

import CasesTab from './CasesTab'
import IdentitiesTab from './IdentitiesTab'
import LookupCard from './LookupCard'
import NewBanModal from './NewBanModal'
import StatsSection, { normalizeStats } from './StatsSection'

const NO_ACCESS = 'دسترسی به این بخش را ندارید'

const TABS = [
  { key: 'cases', label: 'پرونده‌ها', icon: Folder },
  { key: 'identities', label: 'هویت‌های مسدود', icon: Users },
  { key: 'lookup', label: 'جستجوی هویت', icon: Search }
]

const BanSystem = () => {
  const [tab, setTab] = useState('cases')
  const [newBan, setNewBan] = useState({ open: false, initial: null })
  const [version, setVersion] = useState(0)
  const lookupRef = useRef(null)

  const stats = useApi(() => api.get('/Ban/Stats'), [], { initialData: null, select: d => normalizeStats(d) })

  const refreshAll = () => {
    stats.reload()
    setVersion(v => v + 1)
  }

  const openLookup = ({ type, value }) => {
    setTab('lookup')
    lookupRef.current?.lookup(type, value)
  }

  if (stats.error === NO_ACCESS) {
    return (
      <Fragment>
        <Breadcrumbs title='سیستم مسدودسازی' data={[{ title: 'امنیت' }, { title: 'سیستم مسدودسازی' }]} />
        <Card>
          <CardBody className='text-center py-5'>
            <Avatar color='light-warning' icon={<Lock size={24} />} size='xl' className='mb-2' />
            <h4 className='mb-75'>دسترسی به سیستم مسدودسازی ندارید</h4>
            <p className='text-muted mb-2'>حساب کاربری شما مجوز مشاهده و مدیریت این بخش را ندارد. برای دسترسی با مدیر ارشد سامانه هماهنگ کنید.</p>
            <Button color='primary' outline onClick={stats.reload}>
              بررسی مجدد
            </Button>
          </CardBody>
        </Card>
      </Fragment>
    )
  }

  return (
    <Fragment>
      <Breadcrumbs
        title='سیستم مسدودسازی'
        data={[{ title: 'امنیت' }, { title: 'سیستم مسدودسازی' }]}
        actions={
          <Button color='danger' onClick={() => setNewBan({ open: true, initial: null })}>
            <Slash size={14} className='me-50' />
            مسدودسازی جدید
          </Button>
        }
      />

      {stats.error && !stats.data ? (
        <Card>
          <ErrorState text={stats.error} onRetry={stats.reload} />
        </Card>
      ) : (
        <StatsSection stats={stats.data} loading={stats.loading} />
      )}

      <Nav pills className='mb-2 flex-nowrap overflow-auto'>
        {TABS.map(t => {
          const Icon = t.icon
          return (
            <NavItem key={t.key}>
              <NavLink active={tab === t.key} className='text-nowrap' onClick={() => setTab(t.key)}>
                <Icon size={16} className='me-50' />
                <span className='fw-bold'>{t.label}</span>
              </NavLink>
            </NavItem>
          )
        })}
      </Nav>
      <TabContent activeTab={tab}>
        <TabPane tabId='cases'>
          <CasesTab refreshKey={version} onChanged={refreshAll} onLookup={openLookup} />
        </TabPane>
        <TabPane tabId='identities'>
          <IdentitiesTab refreshKey={version} onChanged={refreshAll} onLookup={openLookup} />
        </TabPane>
        <TabPane tabId='lookup'>
          <LookupCard ref={lookupRef} onBan={initial => setNewBan({ open: true, initial })} />
        </TabPane>
      </TabContent>

      <NewBanModal open={newBan.open} initial={newBan.initial} toggle={() => setNewBan(s => ({ ...s, open: !s.open }))} onCreated={refreshAll} />
    </Fragment>
  )
}

export default BanSystem
