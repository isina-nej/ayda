import { useMemo } from 'react'
import Chart from 'react-apexcharts'
import { Link } from 'react-router-dom'
import { Card, CardBody, CardHeader, CardText, CardTitle, Col, Row } from 'reactstrap'

import { EmptyState, ErrorState, Loader } from '@src/components'
import api, { unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatNumber } from '@src/utility/format'

import { useChartTheme } from './chartTheme'

const pct = v => {
  const n = Number(v)
  if (!isFinite(n)) return 0
  return Math.max(0, Math.min(100, Math.round(n)))
}

const CardBodyState = ({ loading, error, onRetry, empty, children }) => {
  if (loading) return <Loader />
  if (error) return <ErrorState text={error} onRetry={onRetry} />
  if (empty) return <EmptyState />
  return children
}

export const PercentCard = ({ title, series, labels, colors, footer, loading, error, onRetry }) => {
  const { trackColor, headingColor, labelColor } = useChartTheme()
  const options = {
    chart: { fontFamily: 'inherit', sparkline: { enabled: true } },
    labels,
    colors,
    stroke: { lineCap: 'round' },
    plotOptions: {
      radialBar: {
        hollow: { size: '45%' },
        track: { background: trackColor, strokeWidth: '100%', margin: 8 },
        dataLabels: {
          name: { fontSize: '1rem', color: labelColor, offsetY: -6 },
          value: {
            fontSize: '1.6rem',
            fontWeight: 600,
            color: headingColor,
            offsetY: 8,
            formatter: v => `${formatNumber(v)}٪`
          },
          total: {
            show: true,
            label: labels[0],
            color: labelColor,
            formatter: () => `${formatNumber(series[0])}٪`
          }
        }
      }
    },
    legend: { show: false }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle tag='h4'>{title}</CardTitle>
      </CardHeader>
      <CardBodyState loading={loading} error={error} onRetry={onRetry}>
        <CardBody className='pt-0'>
          <Chart options={options} series={series} type='radialBar' height={250} />
          <div className='d-flex justify-content-center flex-wrap gap-2 mt-1'>
            {labels.map((l, i) => (
              <div key={l} className='d-flex align-items-center'>
                <span className='bullet bullet-sm me-50' style={{ backgroundColor: colors[i] }} />
                <span className='fw-bold me-25'>{l}:</span>
                <span>{formatNumber(series[i])}٪</span>
              </div>
            ))}
          </div>
        </CardBody>
        {footer ? (
          <Row className='border-top text-center mx-0'>
            {footer.map((f, i) => (
              <Col key={f.label} xs={12 / footer.length} className={i < footer.length - 1 ? 'border-end py-1' : 'py-1'}>
                <CardText className='text-muted mb-0'>{f.label}</CardText>
                <h3 className='fw-bolder mb-0'>{formatNumber(f.value)}</h3>
              </Col>
            ))}
          </Row>
        ) : null}
      </CardBodyState>
    </Card>
  )
}

export const UsersPercentCard = ({ report, loading, error, onRetry }) => {
  const { palette } = useChartTheme()
  return (
    <PercentCard
      title='فعالیت کاربران'
      labels={['کاربران فعال', 'کاربران تعاملی']}
      series={[pct(report?.activeUserPercent), pct(report?.interActiveUserPercent)]}
      colors={[palette.primary, palette.info]}
      footer={[
        { label: 'کل کاربران', value: report?.allUser },
        { label: 'پروفایل ناقص', value: report?.inCompeletUserCount }
      ]}
      loading={loading}
      error={error}
      onRetry={onRetry}
    />
  )
}

export const ReservesPercentCard = ({ report, loading, error, onRetry }) => {
  const { palette } = useChartTheme()
  return (
    <PercentCard
      title='وضعیت رزروها'
      labels={['تأییدشده', 'تأییدنشده']}
      series={[pct(report?.reserveAcceptPercent), pct(report?.reserveNotAcceptPercent)]}
      colors={[palette.success, palette.danger]}
      footer={[
        { label: 'کل رزروها', value: report?.allReserve },
        { label: 'تأییدشده', value: report?.allReserveAccept }
      ]}
      loading={loading}
      error={error}
      onRetry={onRetry}
    />
  )
}

export const TechnologyCard = () => {
  const { palette, labelColor, headingColor, dark } = useChartTheme()
  const { data, loading, error, reload } = useApi(() => api.get('/Report/DashboardTechnologyReport'), [], {
    initialData: [],
    select: d => {
      const list = unwrapList(d)
        .filter(t => t && t.techName && !String(t.techName).startsWith('<'))
        .map(t => ({ name: t.techName, count: Number(t.countUsed) || 0 }))
        .filter(t => t.count > 0)
        .sort((a, b) => b.count - a.count)
      const top = list.slice(0, 6)
      const rest = list.slice(6).reduce((s, t) => s + t.count, 0)
      return rest ? [...top, { name: 'سایر', count: rest }] : top
    }
  })

  const total = data.reduce((s, t) => s + t.count, 0)
  const options = {
    chart: { fontFamily: 'inherit', toolbar: { show: false } },
    labels: data.map(d => d.name),
    colors: [palette.primary, palette.info, palette.success, palette.warning, palette.danger, '#a8aaae', palette.secondary],
    stroke: { width: 0 },
    dataLabels: { enabled: false },
    legend: { show: true, position: 'bottom', fontFamily: 'inherit', labels: { colors: labelColor }, markers: { offsetX: 4 }, itemMargin: { horizontal: 8 } },
    tooltip: { theme: dark ? 'dark' : 'light', y: { formatter: v => `${formatNumber(v)} دوره` } },
    plotOptions: {
      pie: {
        donut: {
          size: '68%',
          labels: {
            show: true,
            name: { fontSize: '1rem', color: labelColor },
            value: { fontSize: '1.5rem', fontWeight: 600, color: headingColor, formatter: v => formatNumber(v) },
            total: { show: true, label: 'مجموع', color: labelColor, formatter: () => formatNumber(total) }
          }
        }
      }
    }
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle tag='h4'>تکنولوژی‌های پرکاربرد</CardTitle>
          <CardText className='font-small-3 text-muted mb-0 mt-25'>تعداد استفاده در دوره‌ها</CardText>
        </div>
      </CardHeader>
      <CardBody>
        <CardBodyState loading={loading} error={error} onRetry={reload} empty={!data.length}>
          <Chart options={options} series={data.map(d => d.count)} type='donut' height={320} />
        </CardBodyState>
      </CardBody>
    </Card>
  )
}

const dayFmt = new Intl.DateTimeFormat('fa-IR', { month: 'short', day: 'numeric' })
export const shortDay = d => {
  const date = new Date(d)
  return isNaN(date.getTime()) ? String(d) : dayFmt.format(date)
}

export const RequestsCard = () => {
  const { base, palette, labelColor } = useChartTheme()
  const { data, loading, error, reload } = useApi(() => api.get('/log/request'), [], {
    initialData: [],
    select: d => unwrapList(d)
      .filter(r => r && r.date)
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(-30)
  })

  const total = useMemo(() => data.reduce((s, r) => s + (Number(r.totalCount) || 0), 0), [data])

  const options = {
    ...base,
    chart: { ...base.chart, type: 'area', zoom: { enabled: false } },
    colors: [palette.primary],
    dataLabels: { enabled: false },
    stroke: { curve: 'smooth', width: 2.5 },
    grid: { ...(base.grid || {}), padding: { left: 24, right: 24 } },
    fill: { type: 'gradient', gradient: { shadeIntensity: 0.9, opacityFrom: 0.55, opacityTo: 0.05, stops: [0, 90, 100] } },
    xaxis: {
      categories: data.map(r => shortDay(r.date)),
      tickAmount: 10,
      labels: { style: { colors: labelColor }, rotate: 0, hideOverlappingLabels: true },
      axisBorder: { show: false },
      axisTicks: { show: false }
    },
    yaxis: { ...base.yaxis, labels: { style: { colors: labelColor }, formatter: v => formatNumber(Math.round(v)) } },
    tooltip: { ...base.tooltip, y: { formatter: v => `${formatNumber(v)} درخواست` } }
  }

  return (
    <Card>
      <CardHeader className='align-items-start'>
        <div>
          <CardTitle tag='h4'>درخواست‌های سیستم</CardTitle>
          <CardText className='font-small-3 text-muted mb-0 mt-25'>
            مجموع {formatNumber(total)} درخواست در {formatNumber(data.length)} روز اخیر
          </CardText>
        </div>
        <Link to='/request-logs' className='font-small-3'>
          گزارش کامل
        </Link>
      </CardHeader>
      <CardBody>
        <CardBodyState loading={loading} error={error} onRetry={reload} empty={!data.length}>
          <Chart options={options} series={[{ name: 'درخواست‌ها', data: data.map(r => Number(r.totalCount) || 0) }]} type='area' height={300} />
        </CardBodyState>
      </CardBody>
    </Card>
  )
}
