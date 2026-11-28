import { Fragment, useMemo } from 'react'
import Chart from 'react-apexcharts'
import { Activity, BarChart2, Calendar, RefreshCw, TrendingUp } from 'react-feather'
import { Button, Card, CardBody, CardHeader, CardText, CardTitle, Col, Progress, Row } from 'reactstrap'

import Breadcrumbs from '@components/breadcrumbs'
import StatsHorizontal from '@components/widgets/stats/StatsHorizontal'
import { DataTableCard, EmptyState, ErrorState, Loader } from '@src/components'
import api, { unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDate, formatNumber } from '@src/utility/format'

import { useChartTheme } from '@src/views/dashboard/chartTheme'
import { shortDay } from '@src/views/dashboard/ChartCards'

import '@styles/react/libs/charts/apex-charts.scss'

const num = v => (isFinite(Number(v)) ? Number(v) : 0)
const round2 = v => Math.round(v * 100) / 100

const ChartCard = ({ title, subtitle, loading, error, onRetry, empty, emptyText, children }) => (
  <Card>
    <CardHeader className='align-items-start'>
      <div>
        <CardTitle tag='h4'>{title}</CardTitle>
        {subtitle ? <CardText className='font-small-3 text-muted mt-25 mb-0'>{subtitle}</CardText> : null}
      </div>
    </CardHeader>
    <CardBody>
      {loading ? <Loader /> : error ? <ErrorState text={error} onRetry={onRetry} /> : empty ? <EmptyState icon={BarChart2} text={emptyText || 'داده‌ای برای نمایش وجود ندارد'} /> : children}
    </CardBody>
  </Card>
)

const RequestLogs = () => {
  const { base, palette, labelColor } = useChartTheme()
  const { data, loading, error, reload } = useApi(() => api.get('/log/request'), [], {
    initialData: [],
    select: d => unwrapList(d)
      .filter(r => r && r.date)
      .map(r => ({ ...r, totalCount: num(r.totalCount), avg: num(r.avg) }))
      .sort((a, b) => new Date(a.date) - new Date(b.date))
  })

  const summary = useMemo(() => {
    if (!data.length) return null
    const total = data.reduce((s, r) => s + r.totalCount, 0)
    const busiest = data.reduce((m, r) => (r.totalCount > m.totalCount ? r : m), data[0])
    const avgAvg = data.reduce((s, r) => s + r.avg, 0) / data.length
    return { total, perDay: total / data.length, busiest, avgAvg, days: data.length, last: data[data.length - 1] }
  }, [data])

  const newestFirst = useMemo(() => [...data].reverse(), [data])
  const categories = data.map(r => shortDay(r.date))
  const xaxis = {
    categories,
    tickAmount: Math.min(12, categories.length),
    labels: { style: { colors: labelColor }, rotate: 0, hideOverlappingLabels: true },
    axisBorder: { show: false },
    axisTicks: { show: false }
  }

  const areaOptions = {
    ...base,
    chart: { ...base.chart, type: 'area', zoom: { enabled: false } },
    colors: [palette.primary],
    dataLabels: { enabled: false },
    stroke: { curve: 'smooth', width: 2.5 },
    fill: { type: 'gradient', gradient: { shadeIntensity: 0.9, opacityFrom: 0.55, opacityTo: 0.05, stops: [0, 90, 100] } },
    xaxis,
    yaxis: { ...base.yaxis, labels: { style: { colors: labelColor }, formatter: v => formatNumber(Math.round(v)) } },
    tooltip: { ...base.tooltip, y: { formatter: v => `${formatNumber(v)} درخواست` } }
  }

  const lineOptions = {
    ...base,
    chart: { ...base.chart, type: 'line', zoom: { enabled: false } },
    colors: [palette.warning],
    dataLabels: { enabled: false },
    stroke: { curve: 'straight', width: 3 },
    markers: { size: 0, hover: { size: 5 } },
    xaxis,
    yaxis: { ...base.yaxis, labels: { style: { colors: labelColor }, formatter: v => formatNumber(round2(v)) } },
    tooltip: { ...base.tooltip, y: { formatter: v => formatNumber(round2(v)) } }
  }

  const maxCount = summary ? summary.busiest.totalCount || 1 : 1

  const columns = [
    {
      name: 'تاریخ',
      minWidth: '160px',
      sortable: true,
      selector: r => formatDate(r.date),
      sortFunction: (a, b) => new Date(a.date) - new Date(b.date),
      cell: r => <span className='fw-bolder text-nowrap'>{formatDate(r.date)}</span>
    },
    {
      name: 'تعداد درخواست',
      minWidth: '240px',
      sortable: true,
      selector: r => r.totalCount,
      cell: r => (
        <div className='w-100'>
          <small className='fw-bold'>{formatNumber(r.totalCount)}</small>
          <Progress value={(r.totalCount / maxCount) * 100} style={{ height: 6 }} />
        </div>
      )
    },
    { name: 'شاخص میانگین', minWidth: '130px', maxWidth: '180px', sortable: true, selector: r => r.avg, cell: r => <span className='text-nowrap'>{formatNumber(round2(r.avg))}</span> }
  ]

  const stat = v => <h3 className='fw-bolder mb-75 text-nowrap'>{loading ? '…' : summary ? v : '—'}</h3>
  const hasAvg = data.some(r => r.avg)

  return (
    <Fragment>
      <Breadcrumbs
        title='گزارش درخواست‌ها'
        data={[{ title: 'سیستم' }, { title: 'گزارش درخواست‌ها' }]}
        actions={
          <Button color='primary' outline onClick={reload} disabled={loading}>
            <RefreshCw size={14} className='me-50' />
            بارگذاری مجدد
          </Button>
        }
      />
      <Row className='match-height'>
        <Col lg='3' sm='6'>
          <StatsHorizontal color='primary' statTitle='کل درخواست‌ها' icon={<Activity size={20} />} renderStats={stat(formatNumber(summary?.total))} />
        </Col>
        <Col lg='3' sm='6'>
          <StatsHorizontal color='info' statTitle='میانگین روزانه' icon={<BarChart2 size={20} />} renderStats={stat(formatNumber(Math.round(summary?.perDay || 0)))} />
        </Col>
        <Col lg='3' sm='6'>
          <StatsHorizontal color='warning' statTitle='پربارترین روز' icon={<TrendingUp size={20} />} renderStats={stat(formatDate(summary?.busiest?.date))} />
        </Col>
        <Col lg='3' sm='6'>
          <StatsHorizontal color='success' statTitle='درخواست‌های آخرین روز' icon={<Calendar size={20} />} renderStats={stat(formatNumber(summary?.last?.totalCount))} />
        </Col>
      </Row>
      <Row className='match-height'>
        <Col xs='12'>
          <ChartCard
            title='تعداد درخواست‌ها بر اساس روز'
            subtitle={summary ? `از ${formatDate(data[0].date)} تا ${formatDate(summary.last.date)} · ${formatNumber(summary.days)} روز` : null}
            loading={loading}
            error={error}
            onRetry={reload}
            empty={!data.length}
          >
            <Chart options={areaOptions} series={[{ name: 'درخواست‌ها', data: data.map(r => r.totalCount) }]} type='area' height={320} />
          </ChartCard>
        </Col>
        <Col xs='12'>
          <ChartCard
            title='روند شاخص میانگین'
            subtitle={summary && hasAvg ? `میانگین کل: ${formatNumber(round2(summary.avgAvg))}` : null}
            loading={loading}
            error={error}
            onRetry={reload}
            empty={!data.length || !hasAvg}
            emptyText='برای این بازه مقداری برای شاخص میانگین ثبت نشده است'
          >
            <Chart options={lineOptions} series={[{ name: 'میانگین', data: data.map(r => round2(r.avg)) }]} type='line' height={260} />
          </ChartCard>
        </Col>
      </Row>
      <DataTableCard
        title='جزئیات روزانه'
        columns={columns}
        data={newestFirst}
        loading={loading}
        searchKeys={['date', r => formatDate(r.date)]}
        searchPlaceholder='جستجوی تاریخ...'
        exportName='request-logs'
      />
    </Fragment>
  )
}

export default RequestLogs
