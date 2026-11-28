import { useMemo, useState } from 'react'
import { Badge, Button, Card, CardBody, CardHeader, CardTitle, Col, Progress, Row } from 'reactstrap'
import { Award, Eye, RefreshCw } from 'react-feather'

import { DataTableCard, EmptyState, ErrorState, Loader } from '@src/components'
import api from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatNumber } from '@src/utility/format'

import { ScoreDetailModal, flattenScoreboard, teamRanking } from './scoreUtils'

const MEDALS = ['light-warning', 'light-primary', 'light-info']
const medal = i => MEDALS[i] || 'light-secondary'

const ScoreboardTab = ({ tournamentId }) => {
  const { data, loading, error, reload } = useApi(() => api.get(`/v2/tournament/admin/fullScore/${tournamentId}`), [tournamentId], {
    initialData: [],
    select: d => flattenScoreboard(d)
  })
  const [detail, setDetail] = useState(null)

  const ranking = useMemo(() => teamRanking(data), [data])
  const best = ranking[0]?.total || 0

  const columns = [
    { name: 'تیم', minWidth: '180px', sortable: true, selector: r => r.teamName, cell: r => <span className='fw-bolder'>{r.teamName || '—'}</span> },
    { name: 'داور', minWidth: '160px', sortable: true, selector: r => r.refereeName, cell: r => r.refereeName || '—' },
    { name: 'نمره کل', width: '110px', sortable: true, selector: r => r.total ?? 0, cell: r => <span className='fw-bolder'>{formatNumber(r.total, '—')}</span> },
    {
      name: 'جزئیات',
      width: '90px',
      center: true,
      cell: r => (
        <Button
          size='sm'
          color='flat-primary'
          className='btn-icon'
          title='مشاهده جزئیات'
          aria-label='مشاهده جزئیات'
          disabled={r.teamId === undefined || r.refereeId === undefined}
          onClick={() => setDetail(r)}
        >
          <Eye size={16} />
        </Button>
      )
    }
  ]

  return (
    <Row>
      <Col lg={4} xs={12}>
        <Card>
          <CardHeader className='border-bottom'>
            <div>
              <CardTitle tag='h4'>رتبه‌بندی تیم‌ها</CardTitle>
              <p className='font-small-3 text-muted mb-0 mt-25'>مجموع نمرات همه داوران</p>
            </div>
            <Button size='sm' color='flat-secondary' className='btn-icon' onClick={reload} title='به‌روزرسانی' aria-label='به‌روزرسانی'>
              <RefreshCw size={14} />
            </Button>
          </CardHeader>
          <CardBody className='pt-2'>
            {loading && !ranking.length ? (
              <Loader className='p-2' />
            ) : error ? (
              <ErrorState text={error} onRetry={reload} />
            ) : !ranking.length ? (
              <EmptyState icon={Award} text='هنوز داوری برای تیم‌ها نمره ثبت نکرده است' />
            ) : (
              ranking.map((t, i) => (
                <div key={t.teamId ?? t.teamName ?? i} className={i === ranking.length - 1 ? '' : 'mb-2'}>
                  <div className='d-flex justify-content-between align-items-center gap-1 mb-50'>
                    <div className='d-flex align-items-center' style={{ minWidth: 0 }}>
                      <Badge color={medal(i)} pill className='me-75 flex-shrink-0'>
                        {formatNumber(i + 1)}
                      </Badge>
                      <span className='fw-bolder text-truncate' title={t.teamName}>
                        {t.teamName || '—'}
                      </span>
                    </div>
                    <div className='text-nowrap'>
                      <span className='fw-bolder'>{formatNumber(t.total)}</span>
                      <small className='text-muted ms-25'>از {formatNumber(t.referees)} داور</small>
                    </div>
                  </div>
                  <Progress value={best ? (t.total / best) * 100 : 0} color={i === 0 ? 'success' : 'primary'} style={{ height: 6 }} />
                </div>
              ))
            )}
          </CardBody>
        </Card>
      </Col>
      <Col lg={8} xs={12}>
        <DataTableCard
          title='نمرات به تفکیک داور'
          columns={columns}
          data={data}
          loading={loading}
          searchKeys={['teamName', 'refereeName']}
          exportName='scoreboard'
          noDataText='هنوز نمره‌ای توسط داوران ثبت نشده است'
          keyField='key'
        />
      </Col>
      <ScoreDetailModal
        open={!!detail}
        toggle={() => setDetail(null)}
        title='جزئیات نمره'
        subtitle={detail ? `${detail.teamName || 'تیم'} — ${detail.refereeName || 'داور'}` : ''}
        url={detail ? `/v2/tournament/admin/ScoreDetail/${detail.teamId}/${detail.refereeId}` : null}
      />
    </Row>
  )
}

export default ScoreboardTab
