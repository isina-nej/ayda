import { Badge } from 'reactstrap'

import { Users } from 'react-feather'

import { DataTableCard, EntityAvatar } from '@src/components'
import { formatDate, formatNumber } from '@src/utility/format'

import { Clamp, createdAtOf, entityId, firstArray, nameOf } from '../shared'

export const teamMembers = t => firstArray(t, ['teammates', 'teamMates', 'members', 'users', 'players', 'teamUsers', 'teammate'])

export const mentorOf = t => t?.mentorName || nameOf(t?.mentor) || ''

export const leaderOf = t => t?.leaderName || t?.creatorName || nameOf(t?.leader || t?.creator || t?.owner || t?.user) || ''

const MembersCell = ({ team }) => {
  const members = teamMembers(team)
  if (!members.length) return <span className='text-muted'>عضوی ثبت نشده</span>
  return (
    <div className='d-flex flex-wrap gap-50 py-50'>
      {members.map((m, i) => (
        <Badge key={entityId(m) ?? `${nameOf(m)}-${i}`} color='light-primary' pill>
          {nameOf(m) || 'بدون نام'}
        </Badge>
      ))}
    </div>
  )
}

const TeamsTab = ({ teams = [] }) => {
  const columns = [
    {
      name: 'نام تیم',
      minWidth: '220px',
      maxWidth: '320px',
      sortable: true,
      selector: t => nameOf(t),
      cell: t => (
        <div className='d-flex align-items-center py-50' style={{ minWidth: 0 }}>
          <EntityAvatar icon={Users} className='me-1 flex-shrink-0' />
          <div className='d-flex flex-column' style={{ minWidth: 0 }}>
            <Clamp className='fw-bolder' title={nameOf(t)}>
              {nameOf(t) || 'بدون نام'}
            </Clamp>
            <Clamp tag='small' className='text-muted'>
              {leaderOf(t) ? `سرگروه: ${leaderOf(t)}` : `${formatNumber(teamMembers(t).length)} عضو`}
            </Clamp>
          </div>
        </div>
      )
    },
    { name: 'منتور', minWidth: '150px', maxWidth: '220px', sortable: true, selector: t => mentorOf(t), cell: t => mentorOf(t) || <span className='text-muted'>بدون منتور</span> },
    {
      name: 'اعضا',
      minWidth: '280px',
      sortable: true,
      sortFunction: (a, b) => teamMembers(a).length - teamMembers(b).length,
      selector: t => teamMembers(t).map(nameOf).join('، '),
      cell: t => <MembersCell team={t} />
    },
    { name: 'تاریخ ثبت', width: '140px', selector: t => formatDate(createdAtOf(t)), cell: t => <span className='text-nowrap'>{formatDate(createdAtOf(t))}</span> }
  ]

  return (
    <DataTableCard
      title='تیم‌های شرکت‌کننده'
      headerRight={<Badge color='light-primary' pill>{formatNumber(teams.length)} تیم</Badge>}
      columns={columns}
      data={teams}
      searchKeys={[t => nameOf(t), t => mentorOf(t), t => teamMembers(t).map(nameOf).join(' ')]}
      exportName='tournament-teams'
      noDataText='هنوز تیمی در این تورنمنت ثبت‌نام نکرده است'
    />
  )
}

export default TeamsTab
