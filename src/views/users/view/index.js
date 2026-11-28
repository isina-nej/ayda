import { Fragment } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert, Button, Card, Col, Row } from 'reactstrap'

import Breadcrumbs from '@components/breadcrumbs'
import { Loader } from '@src/components'
import api from '@src/services/api'
import { useApi } from '@hooks/useApi'

import UserInfoCard from './UserInfoCard'
import UserTabs from './Tabs'
import { normalizeDetails } from './helpers'
import { userName } from '../constants'

import '@styles/react/apps/app-users.scss'

const UserView = () => {
  const { id } = useParams()
  const { data, loading, error, reload } = useApi(() => api.get(`/User/UserDetails/${id}`), [id], { select: normalizeDetails })

  const user = data ? { ...data, id: data.id ?? data.userId ?? id } : null

  return (
    <Fragment>
      <Breadcrumbs
        title={user ? userName(user) : 'جزئیات کاربر'}
        data={[{ title: 'مدیریت کاربران' }, { title: 'لیست کاربران', link: '/users' }, { title: 'جزئیات کاربر' }]}
      />
      {loading && !user ? (
        <Card>
          <Loader />
        </Card>
      ) : error || !user ? (
        <Alert color='danger'>
          <h4 className='alert-heading'>کاربر یافت نشد</h4>
          <div className='alert-body'>
            {error || `کاربری با شناسه ${id} وجود ندارد.`} بازگشت به <Link to='/users'>لیست کاربران</Link>
            <Button size='sm' color='danger' outline className='ms-1' onClick={reload}>
              تلاش مجدد
            </Button>
          </div>
        </Alert>
      ) : (
        <div className='app-user-view'>
          <Row>
            <Col xl='4' lg='5' md='5' xs='12'>
              <UserInfoCard user={user} onChanged={reload} />
            </Col>
            <Col xl='8' lg='7' md='7' xs='12'>
              <UserTabs user={user} onChanged={reload} />
            </Col>
          </Row>
        </div>
      )}
    </Fragment>
  )
}

export default UserView
