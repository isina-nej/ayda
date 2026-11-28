import { useContext } from 'react'
import { useSelector } from 'react-redux'
import Chart from 'react-apexcharts'
import { Badge, Card, CardBody, CardHeader, CardTitle, Col, Progress, Row, Spinner } from 'reactstrap'
import { Globe, Monitor, Shield, Slash, TrendingUp, User, Wifi } from 'react-feather'

import StatsHorizontal from '@components/widgets/stats/StatsHorizontal'
import { EmptyState, Loader } from '@src/components'
import { ThemeColors } from '@src/utility/context/ThemeColors'
import { formatDate, formatNumber } from '@src/utility/format'

import '@styles/react/libs/charts/apex-charts.scss'

const num = v => (v === null || v === undefined || v === '' || typeof v === 'object' || isNaN(Number(v)) ? null : Number(v))
const arr = v => (Array.isArray(v) ? v : [])

const pairsFrom = (value, nameKeys) => {
  if (Array.isArray(value)) {
    return value
      .map(x => {
        if (!x || typeof x !== 'object') return null
        const name = nameKeys.map(k => x[k]).find(v => v !== undefined && v !== null && v !== '') ?? x._id ?? x.name ?? x.key
        return { name: name ?? '—', count: num(x.count ?? x.total ?? x.value ?? x.cnt) ?? 0 }
      })
      .filter(Boolean)
  }
  if (value && typeof value === 'object') return Object.entries(value).map(([name, count]) => ({ name, count: num(count) ?? 0 }))
  return []
}

export const normalizeStats = d => {
  const s = d?.data && typeof d.data === 'object' && !Array.isArray(d.data) ? d.data : d || {}
  const totals = [s.totals, s.summary, s.activeTotals, typeof s.active === 'object' ? s.active : null].find(x => x && typeof x === 'object' && !Array.isArray(x)) || {}
  const byTypeRaw = s.byType ?? s.breakdown ?? s.types ?? s.activeByType ?? totals.byType
  const byType = Object.fromEntries(pairsFrom(byTypeRaw, ['type']).map(p => [String(p.name).toLowerCase(), p.count]))

  const activeIps = num(byType.ip ?? s.activeIps ?? s.ips ?? totals.ips ?? totals.ip)
  const activeUsers = num(byType.user ?? s.activeUsers ?? s.users ?? totals.users ?? totals.user)
  const activeTotal =
    num(s.activeTotal ?? s.totalActive ?? s.activeIdentities ?? totals.total ?? totals.identities ?? s.active ?? s.total) ??
    (activeIps !== null || activeUsers !== null ? (activeIps || 0) + (activeUsers || 0) : null)
  const activeCases = num(s.activeCases ?? s.casesActive ?? totals.cases ?? totals.activeCases ?? s.cases)

  const overTime = arr(s.overTime ?? s.bansOverTime ?? s.timeline ?? s.daily ?? s.history ?? s.last90Days ?? s.series)
    .map(x => ({ date: x?.date ?? x?.day ?? x?._id ?? x?.x, count: num(x?.count ?? x?.total ?? x?.value ?? x?.y) ?? 0 }))
    .filter(x => x.date)

  return {
    activeTotal,
    activeIps,
    activeUsers,
    activeCases,
    overTime,
    topCountries: pairsFrom(s.topCountries ?? s.countries ?? s.byCountry, ['country', 'countryName', 'code']),
    topIsps: pairsFrom(s.topIsps ?? s.topISPs ?? s.isps ?? s.byIsp, ['isp', 'org', 'asn']),
    bySource: pairsFrom(s.bySource ?? s.sources, ['source'])
  }
}

const dayFmt = new Intl.DateTimeFormat('fa-IR', { day: 'numeric', month: 'short' })
const shortDay = value => {
  const d = new Date(value)
  return isNaN(d.getTime()) ? String(value) : dayFmt.format(d)
}

const TopList = ({ title, subtitle, icon: Icon, items, loading }) => {
  const max = Math.max(1, ...items.map(i => i.count))
  return (
    <Card>
      <CardHeader className='border-bottom'>
        <div>
          <CardTitle tag='h4'>{title}</CardTitle>
          <p className='font-small-3 text-muted mb-0 mt-25'>{subtitle}</p>
        </div>
        <Icon size={18} className='text-muted' />
      </CardHeader>
      <CardBody className='pt-2'>
        {loading && !items.length ? (
          <Loader className='p-2' />
        ) : !items.length ? (
          <EmptyState icon={Icon} text='هنوز داده‌ای ثبت نشده است' />
        ) : (
          items.slice(0, 6).map((it, i) => (
            <div key={`${it.name}-${i}`} className={i === Math.min(items.length, 6) - 1 ? '' : 'mb-1'}>
              <div className='d-flex justify-content-between align-items-center gap-1 mb-25'>
                <span className='text-truncate' dir='auto' title={String(it.name)}>
                  {it.name}
                </span>
                <small className='fw-bolder text-nowrap'>{formatNumber(it.count)}</small>
              </div>
              <Progress value={(it.count / max) * 100} style={{ height: 6 }} />
            </div>
          ))
        )}
      </CardBody>
    </Card>
  )
}

const StatsSection = ({ stats, loading }) => {
  const { colors } = useContext(ThemeColors) || {}
  const dark = useSelector(state => state.layout?.skin) === 'dark'
  const s = stats || {}
  const labelColor = dark ? '#b4b7bd' : '#6e6b7b'
  const gridColor = dark ? '#3b4253' : '#ebe9f1'
  const series = s.overTime || []
  const periodTotal = series.reduce((sum, p) => sum + (p.count || 0), 0)

  const stat = (value, title, icon, color) => (
    <StatsHorizontal
      icon={icon}
      color={color}
      statTitle={title}
      className='text-nowrap'
      renderStats={
        <h2 className='fw-bolder mb-0'>{loading && !stats ? <Spinner size='sm' color={color} /> : value === null || value === undefined ? '—' : formatNumber(value)}</h2>
      }
    />
  )

  const chartOptions = {
    chart: { toolbar: { show: false }, zoom: { enabled: false }, fontFamily: 'inherit', parentHeightOffset: 0, foreColor: labelColor },
    dataLabels: { enabled: false },
    stroke: { curve: 'smooth', width: 2.5 },
    colors: [colors?.danger?.main || '#ea5455'],
    fill: { type: 'gradient', gradient: { shadeIntensity: 0.8, opacityFrom: 0.45, opacityTo: 0.05, stops: [0, 90, 100] } },
    grid: { borderColor: gridColor, padding: { top: -10, left: 24, right: 12 } },
    xaxis: {
      categories: series.map(p => shortDay(p.date)),
      tickAmount: 6,
      labels: { style: { colors: labelColor }, rotate: 0, hideOverlappingLabels: true },
      axisBorder: { show: false },
      axisTicks: { show: false },
      tooltip: { enabled: false }
    },
    responsive: [{ breakpoint: 576, options: { xaxis: { tickAmount: 3 } } }],
    yaxis: { opposite: true, labels: { style: { colors: labelColor }, formatter: v => formatNumber(Math.round(v)) } },
    tooltip: {
      theme: dark ? 'dark' : 'light',
      x: { formatter: (v, { dataPointIndex }) => formatDate(series[dataPointIndex]?.date, String(v)) },
      y: { formatter: v => `${formatNumber(v)} مسدودسازی` }
    }
  }

  return (
    <>
      <Row className='match-height'>
        <Col xl={3} sm={6} xs={12}>
          {stat(s.activeTotal, 'هویت‌های مسدود', <Shield size={21} />, 'danger')}
        </Col>
        <Col xl={3} sm={6} xs={12}>
          {stat(s.activeIps, 'IPهای مسدود', <Wifi size={21} />, 'info')}
        </Col>
        <Col xl={3} sm={6} xs={12}>
          {stat(s.activeUsers, 'کاربران مسدود', <User size={21} />, 'primary')}
        </Col>
        <Col xl={3} sm={6} xs={12}>
          {stat(s.activeCases, 'پرونده‌های فعال', <Slash size={21} />, 'warning')}
        </Col>
      </Row>
      <Row className='match-height'>
        <Col xl={6} xs={12}>
          <Card>
            <CardHeader className='border-bottom'>
              <div>
                <CardTitle tag='h4'>روند مسدودسازی</CardTitle>
                <p className='font-small-3 text-muted mb-0 mt-25'>۹۰ روز اخیر</p>
              </div>
              {series.length ? (
                <Badge color='light-danger' pill className='text-nowrap'>
                  {formatNumber(periodTotal)} مورد
                </Badge>
              ) : null}
            </CardHeader>
            <CardBody className='pt-1'>
              {loading && !series.length ? (
                <Loader />
              ) : series.length ? (
                <Chart options={chartOptions} series={[{ name: 'مسدودسازی', data: series.map(p => p.count) }]} type='area' height={270} />
              ) : (
                <EmptyState icon={TrendingUp} text='در ۹۰ روز اخیر مسدودسازی ثبت نشده است' />
              )}
            </CardBody>
          </Card>
        </Col>
        <Col xl={3} md={6} xs={12}>
          <TopList title='کشورهای برتر' subtitle='بر اساس IPهای مسدود' icon={Globe} items={s.topCountries || []} loading={loading} />
        </Col>
        <Col xl={3} md={6} xs={12}>
          <TopList title='ISPهای برتر' subtitle='بر اساس IPهای مسدود' icon={Monitor} items={s.topIsps || []} loading={loading} />
        </Col>
      </Row>
    </>
  )
}

export default StatsSection
