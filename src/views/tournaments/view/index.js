import { Fragment, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Badge, Button, Card, CardBody, Col, Nav, NavItem, NavLink, Row, Spinner } from 'reactstrap'
import { ArrowRight, Award, Calendar, Edit3, Power, Sliders, UserCheck, Users } from 'react-feather'

import Avatar from '@components/avatar'
import Breadcrumbs from '@components/breadcrumbs'
import { ErrorState, Loader, StatusBadge, confirmAction } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDate, formatNumber } from '@src/utility/format'

import { courseNameOf, createdAtOf, entityId, firstArray, isActiveOf, nameOf, termNameOf, unwrapObject } from '../shared'
import CriteriaTab from './CriteriaTab'
import RefereeTab from './RefereeTab'
import ScoreboardTab from './ScoreboardTab'
import TeamsTab from './TeamsTab'

const TABS = [
  { key: 'teams', label: 'تیم‌ها', icon: Users },
  { key: 'criteria', label: 'معیارهای امتیاز', icon: Sliders },
  { key: 'scoreboard', label: 'جدول امتیازات', icon: Award },
  { key: 'referee', label: 'پنل داوری', icon: Edit3 }
]

const StatItem = ({ icon: Icon, color, value, label }) => (
  <div className='d-flex align-items-center'>
    <Avatar color={`light-${color}`} icon={<Icon size={18} />} className='me-75 flex-shrink-0' />
    <div>
      <h4 className='fw-bolder mb-0'>{value}</h4>
      <small className='text-muted text-nowrap'>{label}</small>
    </div>
  </div>
)

const TournamentView = () => {
  const { id } = useParams()
  const [tab, setTab] = useState('teams')
  const [toggling, setToggling] = useState(false)

  const { data: t, loading, error, reload } = useApi(() => api.get(`/v2/tournament/admin/TournamentFull/${id}`), [id], {
    initialData: null,
    select: d => unwrapObject(d)
  })

  const teams = firstArray(t, ['teams', 'Teams', 'team', 'teamList', 'tournamentTeams'])
  const referees = firstArray(t, ['referees', 'refrees', 'judges', 'refereeList', 'tournamentReferees'])
  const mentors = firstArray(t, ['mentors', 'mentorList'])
  const active = isActiveOf(t)

  const toggleStatus = async () => {
    const ok = await confirmAction({ title: active ? 'غیرفعال‌سازی تورنمنت' : 'فعال‌سازی تورنمنت', text: nameOf(t), danger: active })
    if (!ok) return
    setToggling(true)
    try {
      const res = ensureSuccess(await api.patch('/v2/tournament/admin/statusTournament', { id: entityId(t) ?? id, status: !active }))
      notifySuccess(res, 'وضعیت تورنمنت تغییر کرد')
      reload()
    } catch (e) {
      notifyError(e)
    } finally {
      setToggling(false)
    }
  }

  const header = (
    <Breadcrumbs
      title='جزئیات تورنمنت'
      data={[{ title: 'تورنمنت' }, { title: 'تورنمنت‌ها', link: '/tournaments' }, { title: 'جزئیات' }]}
      actions={
        <Button tag={Link} to='/tournaments' color='secondary' outline>
          <ArrowRight size={14} className='me-50' />
          بازگشت
        </Button>
      }
    />
  )

  if (loading && !t) {
    return (
      <Fragment>
        {header}
        <Card>
          <Loader />
        </Card>
      </Fragment>
    )
  }

  if (error && !t) {
    return (
      <Fragment>
        {header}
        <Card>
          <ErrorState text={error} onRetry={reload} />
        </Card>
      </Fragment>
    )
  }

  return (
    <Fragment>
      {header}
      <Card>
        <CardBody>
          <Row className='align-items-center gy-2'>
            <Col xl={7} xs={12}>
              <div className='d-flex align-items-center'>
                <Avatar color={active ? 'light-primary' : 'light-secondary'} icon={<Award size={26} />} size='xl' className='me-1 flex-shrink-0' />
                <div style={{ minWidth: 0 }}>
                  <h3 className='mb-50 text-break'>{nameOf(t) || 'بدون نام'}</h3>
                  <div className='d-flex flex-wrap align-items-center gap-50'>
                    <StatusBadge active={active} />
                    {termNameOf(t) ? (
                      <Badge color='light-info' pill className='text-wrap text-start'>
                        ترم {termNameOf(t)}
                      </Badge>
                    ) : null}
                    {courseNameOf(t) ? (
                      <Badge color='light-secondary' pill className='text-wrap text-start'>
                        دوره {courseNameOf(t)}
                      </Badge>
                    ) : null}
                  </div>
                  <small className='text-muted d-flex align-items-center mt-50'>
                    <Calendar size={12} className='me-25' />
                    تاریخ ایجاد: {formatDate(createdAtOf(t))}
                  </small>
                </div>
              </div>
            </Col>
            <Col xl={5} xs={12}>
              <div className='d-flex flex-wrap justify-content-xl-end align-items-center gap-2'>
                <StatItem icon={Users} color='primary' value={formatNumber(teams.length)} label='تیم' />
                <StatItem icon={UserCheck} color='success' value={formatNumber(referees.length)} label='داور' />
                {mentors.length ? <StatItem icon={Award} color='warning' value={formatNumber(mentors.length)} label='منتور' /> : null}
                <Button color={active ? 'danger' : 'success'} outline className='text-nowrap' onClick={toggleStatus} disabled={toggling}>
                  {toggling ? <Spinner size='sm' className='me-50' /> : <Power size={14} className='me-50' />}
                  {active ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
                </Button>
              </div>
            </Col>
          </Row>
          <div className='d-flex flex-wrap align-items-center gap-50 mt-1 pt-1 border-top'>
            <span className='fw-bolder me-25'>داوران:</span>
            {referees.length ? (
              referees.map((r, i) => (
                <Badge key={entityId(r) ?? i} color='light-success' pill>
                  {nameOf(r) || r?.refreeName || r?.refereeName || 'داور'}
                </Badge>
              ))
            ) : (
              <span className='text-muted'>هنوز داوری برای این تورنمنت تعیین نشده است.</span>
            )}
          </div>
        </CardBody>
      </Card>

      <Nav pills className='mb-2 flex-nowrap overflow-auto'>
        {TABS.map(item => {
          const Icon = item.icon
          return (
            <NavItem key={item.key}>
              <NavLink active={tab === item.key} className='text-nowrap' onClick={() => setTab(item.key)}>
                <Icon size={16} className='me-50' />
                <span className='fw-bold'>{item.label}</span>
              </NavLink>
            </NavItem>
          )
        })}
      </Nav>

      {tab === 'teams' && <TeamsTab teams={teams} />}
      {tab === 'criteria' && <CriteriaTab tournamentId={id} />}
      {tab === 'scoreboard' && <ScoreboardTab tournamentId={id} />}
      {tab === 'referee' && <RefereeTab tournamentId={id} teams={teams} />}
    </Fragment>
  )
}

export default TournamentView
