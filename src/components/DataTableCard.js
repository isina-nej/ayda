import { Fragment, useEffect, useMemo, useState } from 'react'

import DataTable from 'react-data-table-component'
import ReactPaginate from 'react-paginate'
import { ChevronDown, FileText, Share } from 'react-feather'
import {
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  Col,
  DropdownItem,
  DropdownMenu,
  DropdownToggle,
  Input,
  Row,
  Spinner,
  UncontrolledDropdown
} from 'reactstrap'

import { formatNumber } from '@src/utility/format'
import { EmptyState, ErrorState } from './ui'

import '@styles/react/libs/tables/react-dataTable-component.scss'

const getValue = (row, key) => (typeof key === 'function' ? key(row) : String(key).split('.').reduce((o, k) => (o ? o[k] : undefined), row))

const downloadCSV = (columns, rows, fileName = 'export') => {
  const cols = columns.filter(c => c.selector && typeof c.name === 'string')
  const escape = v => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lines = [cols.map(c => escape(c.name)).join(',')]
  rows.forEach(r => lines.push(cols.map(c => escape(c.selector(r))).join(',')))
  const blob = new Blob([`﻿${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `${fileName}.csv`
  link.click()
  URL.revokeObjectURL(link.href)
}

const DataTableCard = ({
  title,
  headerRight,
  columns,
  data = [],
  loading = false,
  serverSide = false,
  total,
  page: pageProp,
  perPage: perPageProp,
  onPageChange,
  onPerPageChange,
  searchValue: searchProp,
  onSearchChange,
  searchKeys,
  searchPlaceholder = 'جستجو...',
  hideSearch = false,
  actions,
  filters,
  exportName,
  noDataText = 'موردی برای نمایش وجود ندارد',
  error,
  onRetry,
  perPageOptions = [10, 25, 50],
  className,
  ...tableProps
}) => {
  const [localPage, setLocalPage] = useState(1)
  const [localPerPage, setLocalPerPage] = useState(perPageOptions[0])
  const [localSearch, setLocalSearch] = useState('')

  const page = pageProp ?? localPage
  const perPage = perPageProp ?? localPerPage
  const search = searchProp ?? localSearch

  const setPage = p => (onPageChange ? onPageChange(p) : setLocalPage(p))
  const setPerPage = n => {
    if (onPerPageChange) onPerPageChange(n)
    else setLocalPerPage(n)
    setPage(1)
  }
  const setSearch = v => {
    if (onSearchChange) onSearchChange(v)
    else setLocalSearch(v)
    if (!serverSide) setLocalPage(1)
  }

  const safeData = Array.isArray(data) ? data : []

  const filtered = useMemo(() => {
    if (serverSide || !search) return safeData
    const q = search.trim().toLowerCase()
    const keys = searchKeys || columns.filter(c => c.selector).map(c => c.selector)
    return safeData.filter(row => keys.some(k => String(getValue(row, k) ?? '').toLowerCase().includes(q)))
  }, [safeData, search, serverSide, searchKeys, columns])

  const totalCount = serverSide ? total ?? safeData.length : filtered.length
  const pageCount = Math.max(1, Math.ceil(totalCount / perPage))
  const rows = serverSide ? safeData : filtered.slice((page - 1) * perPage, page * perPage)

  useEffect(() => {
    if (!serverSide && page > pageCount) setLocalPage(pageCount)
  }, [pageCount])

  const CustomPagination = () => (
    <div className='d-flex justify-content-between align-items-center flex-wrap px-2'>
      <small className='text-muted my-1'>
        {totalCount ? `نمایش ${formatNumber(((page - 1) * perPage) + 1)} تا ${formatNumber(Math.min(page * perPage, totalCount))} از ${formatNumber(totalCount)} مورد` : ''}
      </small>
      <ReactPaginate
        previousLabel=''
        nextLabel=''
        pageCount={pageCount}
        activeClassName='active'
        forcePage={Math.min(page, pageCount) - 1}
        onPageChange={p => setPage(p.selected + 1)}
        pageClassName='page-item'
        nextLinkClassName='page-link'
        nextClassName='page-item next'
        previousClassName='page-item prev'
        previousLinkClassName='page-link'
        pageLinkClassName='page-link'
        breakLabel='...'
        pageLabelBuilder={p => formatNumber(p)}
        breakClassName='page-item'
        breakLinkClassName='page-link'
        containerClassName='pagination react-paginate justify-content-end my-2'
      />
    </div>
  )

  const SubHeader = (
    <div className='w-100 mt-2 mb-75'>
      <Row className='mx-0'>
        <Col xl='4' className='d-flex align-items-center p-0'>
          <div className='d-flex align-items-center w-100'>
            <label htmlFor='rows-per-page'>نمایش</label>
            <Input
              className='mx-50'
              type='select'
              id='rows-per-page'
              value={perPage}
              onChange={e => setPerPage(parseInt(e.currentTarget.value))}
              style={{ width: '5rem' }}
            >
              {perPageOptions.map(o => (
                <option key={o} value={o}>
                  {formatNumber(o)}
                </option>
              ))}
            </Input>
            <label htmlFor='rows-per-page'>ردیف</label>
          </div>
        </Col>
        <Col
          xl='8'
          className='d-flex align-items-sm-center justify-content-xl-end justify-content-start flex-xl-nowrap flex-wrap flex-sm-row flex-column pe-xl-1 p-0 mt-xl-0 mt-1 gap-1'
        >
          {!hideSearch && (
            <div className='d-flex align-items-center'>
              <Input
                className='w-100'
                type='text'
                value={search}
                placeholder={searchPlaceholder}
                onChange={e => setSearch(e.target.value)}
                style={{ minWidth: 220 }}
              />
            </div>
          )}
          <div className='d-flex align-items-center gap-1 table-header-actions'>
            {exportName !== false && (
              <UncontrolledDropdown>
                <DropdownToggle color='secondary' caret outline>
                  <Share className='font-small-4 me-50' />
                  <span className='align-middle'>خروجی</span>
                </DropdownToggle>
                <DropdownMenu>
                  <DropdownItem className='w-100' onClick={() => downloadCSV(columns, serverSide ? safeData : filtered, exportName || 'export')}>
                    <FileText className='font-small-4 me-50' />
                    <span className='align-middle'>CSV</span>
                  </DropdownItem>
                </DropdownMenu>
              </UncontrolledDropdown>
            )}
            {actions}
          </div>
        </Col>
      </Row>
    </div>
  )

  return (
    <Fragment>
      {filters ? (
        <Card>
          <CardHeader>
            <CardTitle tag='h4'>فیلترها</CardTitle>
          </CardHeader>
          <CardBody>{filters}</CardBody>
        </Card>
      ) : null}
      <Card className={`overflow-hidden ${className || ''}`}>
        {title ? (
          <CardHeader className='border-bottom'>
            <CardTitle tag='h4'>{title}</CardTitle>
            {headerRight}
          </CardHeader>
        ) : null}
        <div className='react-dataTable'>
          <DataTable
            noHeader
            subHeader
            pagination
            responsive
            persistTableHead
            paginationServer
            columns={columns}
            data={rows}
            progressPending={loading}
            progressComponent={
              <div className='d-flex justify-content-center align-items-center p-5'>
                <Spinner color='primary' />
              </div>
            }
            noDataComponent={error ? <ErrorState text={error} onRetry={onRetry} /> : <EmptyState text={noDataText} />}
            sortIcon={<ChevronDown />}
            className='react-dataTable'
            paginationComponent={CustomPagination}
            subHeaderComponent={SubHeader}
            {...tableProps}
          />
        </div>
      </Card>
    </Fragment>
  )
}

export default DataTableCard
