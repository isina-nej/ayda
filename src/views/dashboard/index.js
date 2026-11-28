import { useSelector } from 'react-redux'
import { Col, Row } from 'reactstrap'

import api from '@src/services/api'
import { useApi } from '@hooks/useApi'

import { StatisticsCard, WelcomeCard } from './StatCards'
import { RequestsCard, ReservesPercentCard, TechnologyCard, UsersPercentCard } from './ChartCards'
import { LatestCoursesCard, LatestUsersCard, TopCoursesCard } from './ListCards'

import '@styles/react/libs/charts/apex-charts.scss'
import '@styles/base/pages/dashboard-ecommerce.scss'

const Dashboard = () => {
  const user = useSelector(s => s.auth.userData)

  const report = useApi(() => api.get('/Report/DashboardReport'), [])
  const landing = useApi(() => api.get('/Home/LandingReport'), [])

  const statsLoading = report.loading || landing.loading
  const statsError = report.error && landing.error ? report.error : null
  const retryStats = () => {
    if (report.error) report.reload()
    if (landing.error) landing.reload()
  }

  return (
    <div id='dashboard-ecommerce'>
      <Row className='match-height'>
        <Col xl='4' md='6' xs='12'>
          <WelcomeCard user={user} report={report.data} />
        </Col>
        <Col xl='8' md='6' xs='12'>
          <StatisticsCard report={report.data} landing={landing.data} loading={statsLoading} error={statsError} onRetry={retryStats} />
        </Col>
      </Row>
      <Row className='match-height'>
        <Col lg='4' md='6' xs='12'>
          <UsersPercentCard report={report.data} loading={report.loading} error={report.error} onRetry={report.reload} />
        </Col>
        <Col lg='4' md='6' xs='12'>
          <ReservesPercentCard report={report.data} loading={report.loading} error={report.error} onRetry={report.reload} />
        </Col>
        <Col lg='4' md='12' xs='12'>
          <TechnologyCard />
        </Col>
      </Row>
      <Row className='match-height'>
        <Col lg='8' xs='12'>
          <RequestsCard />
        </Col>
        <Col lg='4' xs='12'>
          <TopCoursesCard />
        </Col>
      </Row>
      <Row className='match-height'>
        <Col lg='7' xs='12'>
          <LatestUsersCard />
        </Col>
        <Col lg='5' xs='12'>
          <LatestCoursesCard />
        </Col>
      </Row>
    </div>
  )
}

export default Dashboard
