import { Fragment, useEffect, useState } from 'react'
import { Button, Col, Label, Progress, Row } from 'reactstrap'
import { Award, Eye, Plus, RotateCcw, Trash2, User, UserCheck, UserMinus } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import StatsHorizontal from '@components/widgets/stats/StatsHorizontal'
import { AvatarCell, DataTableCard, RowActions, SelectInput, StatusBadge, confirmAction, confirmDelete } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, unwrapList, unwrapTotal } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { useDebounce } from '@hooks/useDebounce'
import { formatDate, formatNumber } from '@src/utility/format'

import AddUserSidebar from './AddUserSidebar'
import { ROLE_LIST, RoleBadges, completionColor, getUserRoles, roleLabel, userName, userPicture } from '../constants'

import '@styles/react/apps/app-users.scss'

const countUsers = params => api.get('/User/UserMannage', { params: { PageNumber: 1, RowsOfPage: 1, ...params } }).then(res => unwrapTotal(res.data))

const StatBox = ({ color, title, icon, value, loading }) => (
  <StatsHorizontal
    color={color}
    statTitle={title}
    icon={icon}
    renderStats={<h3 className='fw-bolder mb-75 text-nowrap'>{loading ? '…' : value === null || value === undefined ? '—' : formatNumber(value)}</h3>}
  />
)

const activeOptions = [
  { value: 'true', label: 'فعال' },
  { value: 'false', label: 'غیرفعال' }
]
const deletedOptions = [
  { value: 'false', label: 'کاربران عادی' },
  { value: 'true', label: 'حذف‌شده' }
]

const UsersList = () => {
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState({ col: undefined, type: undefined })
  const [roleId, setRoleId] = useState(null)
  const [active, setActive] = useState(null)
  const [deleted, setDeleted] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const query = useDebounce(search, 450)

  useEffect(() => setPage(1), [query, roleId, active, deleted])

  const { data, loading, reload } = useApi(
    () => api.get('/User/UserMannage', {
        params: {
          PageNumber: page,
          RowsOfPage: perPage,
          Query: query || undefined,
          SortingCol: sort.col,
          SortType: sort.type,
          IsActiveUser: active ?? undefined,
          IsDeletedUser: deleted ?? undefined,
          roleId: roleId ?? undefined
        }
      }),
    [page, perPage, query, sort.col, sort.type, roleId, active, deleted],
    {
      initialData: { list: [], total: 0, roles: [] },
      select: d => {
        const list = unwrapList(d, 'listUser')
        return { list, total: unwrapTotal(d, list), roles: Array.isArray(d?.roles) ? d.roles : [] }
      }
    }
  )

  const stats = useApi(
    async () => {
      const [total, activeCount, teachers] = await Promise.all([countUsers({}), countUsers({ IsActiveUser: true }), countUsers({ roleId: 2 })])
      return { total, active: activeCount, inactive: Math.max(0, total - activeCount), teachers }
    },
    [],
    { initialData: {} }
  )

  const refreshAll = () => {
    reload()
    stats.reload()
  }

  const roleOptions = (data.roles.length ? data.roles : ROLE_LIST).map(r => ({ value: r.id, label: roleLabel(r.name) }))

  const handleDelete = async row => {
    if (!(await confirmDelete(`کاربر «${userName(row)}»`))) return
    try {
      const res = ensureSuccess(await api.delete('/User/DeleteUser', { data: { userId: row.id } }))
      notifySuccess(res, 'کاربر حذف شد')
      refreshAll()
    } catch (e) {
      notifyError(e)
    }
  }

  const handleRestore = async row => {
    if (!(await confirmAction({ title: 'بازگردانی کاربر', text: `کاربر «${userName(row)}» دوباره فعال شود؟`, confirmText: 'بله، بازگردانی شود' }))) return
    try {
      const res = ensureSuccess(await api.put('/User/ReverseToActiveUser', { userId: row.id }))
      notifySuccess(res, 'کاربر بازگردانی شد')
      refreshAll()
    } catch (e) {
      notifyError(e)
    }
  }

  const columns = [
    {
      name: 'کاربر',
      minWidth: '220px',
      maxWidth: '260px',
      sortable: true,
      sortField: 'fName',
      selector: r => userName(r),
      cell: r => (
        <div className='w-100 overflow-hidden'>
          <AvatarCell
            src={userPicture(r)}
            title={userName(r)}
            subtitle={
              r.gmail || r.userName ? (
                <span dir='ltr' className='d-block text-truncate text-end' title={r.gmail || r.userName}>
                  {r.gmail || r.userName}
                </span>
              ) : null
            }
            to={`/users/${r.id}`}
          />
        </div>
      )
    },
    {
      name: 'موبایل',
      minWidth: '115px',
      maxWidth: '125px',
      selector: r => r.phoneNumber || '',
      cell: r => (r.phoneNumber ? (
          <span dir='ltr' className='text-truncate text-nowrap' title={r.phoneNumber}>
            {r.phoneNumber}
          </span>
        ) : (
          <span className='text-muted'>—</span>
        ))
    },
    {
      name: 'نقش‌ها',
      minWidth: '150px',
      selector: r => getUserRoles(r).map(roleLabel).join('، '),
      cell: r => <RoleBadges user={r} max={2} wrapperClassName='flex-nowrap' className='me-25' />
    },
    {
      name: 'تکمیل پروفایل',
      minWidth: '130px',
      maxWidth: '160px',
      sortable: true,
      sortField: 'profileCompletionPercentage',
      selector: r => r.profileCompletionPercentage ?? 0,
      cell: r => {
        const p = Number(r.profileCompletionPercentage) || 0
        return (
          <div className='w-100'>
            <small className='fw-bold'>{formatNumber(p)}٪</small>
            <Progress value={p} color={completionColor(p)} className={`progress-bar-${completionColor(p)}`} style={{ height: 6 }} />
          </div>
        )
      }
    },
    {
      name: 'تاریخ عضویت',
      minWidth: '115px',
      maxWidth: '150px',
      sortable: true,
      sortField: 'insertDate',
      selector: r => formatDate(r.insertDate),
      cell: r => <span className='text-nowrap'>{formatDate(r.insertDate)}</span>
    },
    {
      name: 'وضعیت',
      minWidth: '90px',
      maxWidth: '110px',
      sortable: true,
      sortField: 'active',
      selector: r => (r.isDelete ? 'حذف‌شده' : r.active ? 'فعال' : 'غیرفعال'),
      cell: r => (r.isDelete ? (
          <StatusBadge active={false} falseText='حذف‌شده' falseColor='light-danger' />
        ) : (
          <StatusBadge active={!!r.active} />
        ))
    },
    {
      name: 'عملیات',
      width: '80px',
      center: true,
      cell: r => (
        <RowActions
          items={[
            { label: 'مشاهده جزئیات', icon: Eye, to: `/users/${r.id}` },
            { label: 'بازگردانی', icon: RotateCcw, color: 'success', onClick: () => handleRestore(r), hidden: !r.isDelete },
            { label: 'حذف', icon: Trash2, color: 'danger', onClick: () => handleDelete(r), hidden: !!r.isDelete }
          ]}
        />
      )
    }
  ]

  const filters = (
    <Row className='gy-1'>
      <Col md='4'>
        <Label className='form-label'>نقش</Label>
        <SelectInput options={roleOptions} value={roleId} onChange={v => setRoleId(v)} isClearable placeholder='همه نقش‌ها' />
      </Col>
      <Col md='4'>
        <Label className='form-label'>وضعیت فعالیت</Label>
        <SelectInput options={activeOptions} value={active} onChange={v => setActive(v)} isClearable placeholder='همه' />
      </Col>
      <Col md='4'>
        <Label className='form-label'>حذف‌شده‌ها</Label>
        <SelectInput options={deletedOptions} value={deleted} onChange={v => setDeleted(v)} isClearable placeholder='همه' />
      </Col>
    </Row>
  )

  return (
    <Fragment>
      <Breadcrumbs title='کاربران' data={[{ title: 'مدیریت کاربران' }, { title: 'لیست کاربران' }]} />
      <div className='app-user-list'>
        <Row className='match-height'>
          <Col lg='3' sm='6'>
            <StatBox color='primary' title='کل کاربران' icon={<User size={20} />} loading={stats.loading} value={stats.data?.total} />
          </Col>
          <Col lg='3' sm='6'>
            <StatBox color='success' title='کاربران فعال' icon={<UserCheck size={20} />} loading={stats.loading} value={stats.data?.active} />
          </Col>
          <Col lg='3' sm='6'>
            <StatBox color='secondary' title='کاربران غیرفعال' icon={<UserMinus size={20} />} loading={stats.loading} value={stats.data?.inactive} />
          </Col>
          <Col lg='3' sm='6'>
            <StatBox color='warning' title='اساتید' icon={<Award size={20} />} loading={stats.loading} value={stats.data?.teachers} />
          </Col>
        </Row>

        <DataTableCard
          serverSide
          columns={columns}
          data={data.list}
          total={data.total}
          loading={loading}
          page={page}
          perPage={perPage}
          onPageChange={setPage}
          onPerPageChange={setPerPage}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder='جستجوی نام، ایمیل، موبایل...'
          sortServer
          onSort={(column, direction) => {
            setSort({ col: column.sortField, type: direction === 'desc' ? 'DESC' : 'ASC' })
            setPage(1)
          }}
          filters={filters}
          exportName='users'
          actions={
            <Button color='primary' onClick={() => setSidebarOpen(true)}>
              <Plus size={14} className='me-50' />
              افزودن کاربر
            </Button>
          }
        />
      </div>
      <AddUserSidebar open={sidebarOpen} toggleSidebar={() => setSidebarOpen(o => !o)} onSaved={refreshAll} />
    </Fragment>
  )
}

export default UsersList
