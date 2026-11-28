import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, Col, Label, Row } from 'reactstrap'
import { Edit, Eye, FileText, Heart, Plus, Power } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import { DataTableCard, EmptyState, EntityAvatar, ErrorState, RowActions, SelectInput, StatusBadge, confirmAction } from '@src/components'
import api, { ensureSuccess, notifyError, notifySuccess, toFormData, unwrapList, unwrapTotal } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { useDebounce } from '@hooks/useDebounce'
import { formatDate, formatNumber } from '@src/utility/format'

import { newsImage } from '../utils'

const activeOptions = [
  { value: 'all', label: 'همه' },
  { value: 'true', label: 'فعال' },
  { value: 'false', label: 'غیرفعال' }
]

const cleanName = v => String(v || '').replace(/\bnull\b/g, '').trim()

export const NewsTitleCell = ({ row }) => (
  <div className='d-flex align-items-center py-50 w-100' style={{ minWidth: 0 }}>
    <EntityAvatar src={newsImage(row)} icon={FileText} />
    <div className='d-flex flex-column' style={{ minWidth: 0 }}>
      <Link to={`/news/${row.id}`} className='text-body fw-bolder' title={row.title}>
        {row.title || 'بدون عنوان'}
      </Link>
      <small className='text-muted'>{cleanName(row.addUserFullName) ? `نوشته ${cleanName(row.addUserFullName)}` : 'نویسنده نامشخص'}</small>
    </div>
  </div>
)

const NewsList = () => {
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [search, setSearch] = useState('')
  const [isActive, setIsActive] = useState('all')
  const [sort, setSort] = useState({ col: '', type: '' })
  const query = useDebounce(search)

  const { data, loading, error, reload } = useApi(
    () => api.get('/News/AdminNewsFilterList', {
        params: {
          PageNumber: page,
          RowsOfPage: perPage,
          Query: query || undefined,
          SortingCol: sort.col || undefined,
          SortType: sort.type || undefined,
          IsActive: isActive === 'all' ? undefined : isActive
        }
      }),
    [page, perPage, query, isActive, sort.col, sort.type],
    {
      initialData: { list: [], total: 0 },
      select: d => {
        const list = unwrapList(d, 'news')
        return { list, total: unwrapTotal(d, list) }
      }
    }
  )

  const toggleActive = async row => {
    const ok = await confirmAction({
      title: row.active ? 'غیرفعال‌سازی خبر' : 'فعال‌سازی خبر',
      text: row.title,
      danger: !!row.active
    })
    if (!ok) return
    try {
      const res = ensureSuccess(await api.put('/News/ActiveDeactiveNews', toFormData({ Active: !row.active, Id: row.id })))
      notifySuccess(res, row.active ? 'خبر غیرفعال شد' : 'خبر فعال شد')
      reload()
    } catch (e) {
      notifyError(e)
    }
  }

  const columns = [
    {
      name: 'خبر',
      sortable: true,
      sortField: 'title',
      minWidth: '300px',
      grow: 3,
      wrap: true,
      selector: r => r.title,
      cell: r => <NewsTitleCell row={r} />
    },
    {
      name: 'دسته‌بندی',
      selector: r => r.newsCatregoryName || '',
      minWidth: '150px',
      maxWidth: '220px',
      cell: r => (r.newsCatregoryName ? (
          <Badge color='light-primary' pill className='text-truncate' title={r.newsCatregoryName}>
            {r.newsCatregoryName}
          </Badge>
        ) : (
          '—'
        ))
    },
    {
      name: 'بازدید / پسند',
      sortable: true,
      sortField: 'currentView',
      minWidth: '150px',
      selector: r => r.currentView ?? 0,
      cell: r => (
        <div className='d-flex align-items-center gap-1 text-nowrap'>
          <span>
            <Eye size={14} className='text-muted me-25' />
            {formatNumber(r.currentView ?? 0)}
          </span>
          <span>
            <Heart size={14} className='text-danger me-25' />
            {formatNumber(r.currentLikeCount ?? 0)}
          </span>
        </div>
      )
    },
    {
      name: 'تاریخ ثبت',
      sortable: true,
      sortField: 'insertDate',
      minWidth: '130px',
      selector: r => r.insertDate,
      cell: r => <span className='text-nowrap'>{formatDate(r.insertDate)}</span>
    },
    { name: 'وضعیت', minWidth: '100px', selector: r => (r.active ? 'فعال' : 'غیرفعال'), cell: r => <StatusBadge active={r.active} /> },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: r => (
        <RowActions
          items={[
            { label: 'مشاهده جزئیات', icon: Eye, to: `/news/${r.id}` },
            { label: 'ویرایش', icon: Edit, to: `/news/${r.id}/edit` },
            { label: r.active ? 'غیرفعال‌سازی' : 'فعال‌سازی', icon: Power, color: r.active ? 'danger' : 'success', onClick: () => toggleActive(r) }
          ]}
        />
      )
    }
  ]

  return (
    <Fragment>
      <Breadcrumbs title='اخبار و مقالات' data={[{ title: 'اخبار' }, { title: 'لیست اخبار' }]} />
      <DataTableCard
        serverSide
        columns={columns}
        data={data.list}
        total={data.total}
        loading={loading}
        page={page}
        perPage={perPage}
        onPageChange={setPage}
        onPerPageChange={n => {
          setPerPage(n)
          setPage(1)
        }}
        searchValue={search}
        onSearchChange={v => {
          setSearch(v)
          setPage(1)
        }}
        searchPlaceholder='جستجوی عنوان خبر...'
        sortServer
        onSort={(column, direction) => {
          setSort({ col: column.sortField || '', type: direction === 'asc' ? 'ASC' : 'DESC' })
          setPage(1)
        }}
        exportName='news'
        noDataComponent={
          error ? <ErrorState text={error} onRetry={reload} /> : <EmptyState icon={FileText} text={query || isActive !== 'all' ? 'خبری با این مشخصات پیدا نشد' : 'هنوز خبری ثبت نشده است'} />
        }
        filters={
          <Row>
            <Col lg={4} md={6} xs={12}>
              <Label className='form-label'>وضعیت انتشار</Label>
              <SelectInput
                options={activeOptions}
                value={isActive}
                onChange={v => {
                  setIsActive(v || 'all')
                  setPage(1)
                }}
              />
            </Col>
          </Row>
        }
        actions={
          <Button color='primary' tag={Link} to='/news/new'>
            <Plus size={14} className='me-50' />
            افزودن خبر
          </Button>
        }
      />
    </Fragment>
  )
}

export default NewsList
