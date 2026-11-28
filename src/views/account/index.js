import { Fragment, useState } from 'react'
import { Col, Nav, NavItem, NavLink, Row, TabContent, TabPane } from 'reactstrap'
import { Briefcase, Link as LinkIcon, Lock, User } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import api from '@src/services/api'
import { useApi } from '@hooks/useApi'

import AccountTab from './AccountTab'
import SecurityTab from './SecurityTab'
import JobHistoriesTab from './JobHistoriesTab'
import LinkedAccountsTab from './LinkedAccountsTab'

import '@styles/react/libs/flatpickr/flatpickr.scss'
import '@styles/react/pages/page-account-settings.scss'

const TABS = [
  { id: 'account', label: 'حساب کاربری', icon: User },
  { id: 'security', label: 'امنیت', icon: Lock },
  { id: 'jobs', label: 'سوابق شغلی', icon: Briefcase },
  { id: 'accounts', label: 'حساب‌های متصل', icon: LinkIcon }
]

const AccountSettings = () => {
  const [activeTab, setActiveTab] = useState('account')
  const profile = useApi(() => api.get('/SharePanel/GetProfileInfo'), [], {
    select: d => (d && d.data && typeof d.data === 'object' && !Array.isArray(d.data) && d.fName === undefined ? d.data : d)
  })

  return (
    <Fragment>
      <Breadcrumbs title='تنظیمات حساب' data={[{ title: 'حساب کاربری' }, { title: 'تنظیمات حساب' }]} />
      <Row>
        <Col xs={12}>
          <Nav pills className='mb-2 flex-nowrap overflow-auto'>
            {TABS.map(t => {
              const Icon = t.icon
              return (
                <NavItem key={t.id}>
                  <NavLink active={activeTab === t.id} onClick={() => setActiveTab(t.id)} className='text-nowrap'>
                    <Icon size={18} className='me-50' />
                    <span className='fw-bold'>{t.label}</span>
                  </NavLink>
                </NavItem>
              )
            })}
          </Nav>
          <TabContent activeTab={activeTab}>
            <TabPane tabId='account'>
              <AccountTab profile={profile.data} loading={profile.loading} error={profile.error} reload={profile.reload} />
            </TabPane>
            <TabPane tabId='security'>{activeTab === 'security' ? <SecurityTab /> : null}</TabPane>
            <TabPane tabId='jobs'>{activeTab === 'jobs' ? <JobHistoriesTab /> : null}</TabPane>
            <TabPane tabId='accounts'>{activeTab === 'accounts' ? <LinkedAccountsTab /> : null}</TabPane>
          </TabContent>
        </Col>
      </Row>
    </Fragment>
  )
}

export default AccountSettings
