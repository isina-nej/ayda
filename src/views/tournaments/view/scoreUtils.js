import { Fragment } from 'react'
import { Modal, ModalBody, ModalHeader, Table } from 'reactstrap'

import { EmptyState, ErrorState, Loader } from '@src/components'
import api, { unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'
import { formatDateTime, formatNumber } from '@src/utility/format'

import { createdAtOf, entityId, firstArray, nameOf } from '../shared'

export const toNum = v => {
  if (v === null || v === undefined || v === '' || typeof v === 'object') return null
  const n = Number(v)
  return isNaN(n) ? null : n
}

export const refereeIdOf = o => o?.refreeId ?? o?.refereeId ?? o?.referee?.id ?? o?.refree?.id ?? o?.judgeId ?? o?.judge?.id

export const refereeNameOf = o => o?.refreeName || o?.refereeName || o?.judgeName || nameOf(o?.referee || o?.refree || o?.judge) || ''

export const teamIdOf = o => o?.teamId ?? o?.team?.id ?? o?.team?._id

export const teamNameOf = o => o?.teamName || nameOf(o?.team) || ''

export const fieldIdOf = o => o?.fieldId ?? o?.scoreFieldId ?? o?.criterionId ?? o?.scoreCriterionId ?? o?.field?.id ?? o?.scoreCriterion?.id

export const fieldNameOf = o => o?.fieldName || o?.criterionName || nameOf(o?.field || o?.scoreField || o?.criterion || o?.scoreCriterion) || o?.name || ''

export const totalOf = o => toNum(o?.total ?? o?.totalScore ?? o?.sum ?? o?.sumScore ?? o?.score ?? o?.avg ?? o?.average)

const NESTED_KEYS = ['referees', 'refrees', 'refereeScores', 'judges', 'details', 'scores', 'scoreList', 'listOfScore']

export const flattenScoreboard = payload => {
  const rows = []
  unwrapList(payload).forEach((r, i) => {
    const teamId = teamIdOf(r) ?? entityId(r)
    const teamName = teamNameOf(r) || nameOf(r)
    const nested = firstArray(r, NESTED_KEYS).filter(n => n && typeof n === 'object' && refereeIdOf(n) !== undefined)
    if (nested.length) {
      const map = new Map()
      nested.forEach(n => {
        const rid = refereeIdOf(n)
        const cur = map.get(rid) || { refereeId: rid, refereeName: refereeNameOf(n), total: null, count: 0 }
        const t = totalOf(n)
        if (t !== null) cur.total = (cur.total || 0) + t
        cur.count += 1
        map.set(rid, cur)
      })
      map.forEach(v => rows.push({ key: `${teamId}-${v.refereeId}`, teamId, teamName, ...v }))
    } else {
      rows.push({ key: `${teamId ?? i}-${refereeIdOf(r) ?? i}`, teamId, teamName, refereeId: refereeIdOf(r), refereeName: refereeNameOf(r), total: totalOf(r) })
    }
  })
  return rows
}

export const teamRanking = rows => {
  const map = new Map()
  rows.forEach(r => {
    const key = r.teamId ?? r.teamName
    const cur = map.get(key) || { teamId: r.teamId, teamName: r.teamName, total: 0, referees: 0 }
    cur.total += r.total || 0
    cur.referees += r.refereeId !== undefined ? 1 : 0
    map.set(key, cur)
  })
  return Array.from(map.values()).sort((a, b) => b.total - a.total)
}

export const flattenScoreRecords = payload => {
  const out = []
  unwrapList(payload).forEach(r => {
    const nested = firstArray(r, ['scores', 'scoreList', 'listOfScore', 'details', 'items'])
    if (nested.length) {
      nested.forEach(n => out.push({ ...n, teamId: teamIdOf(n) ?? teamIdOf(r) ?? entityId(r), teamName: teamNameOf(n) || teamNameOf(r) || nameOf(r) }))
    } else {
      out.push({ ...r, teamId: teamIdOf(r), teamName: teamNameOf(r) })
    }
  })
  return out
}

export const ScoreDetailModal = ({ open, toggle, title, subtitle, url }) => {
  const { data, loading, error, reload } = useApi(() => (open && url ? api.get(url) : Promise.resolve({ data: null, status: 200 })), [open, url], {
    initialData: [],
    select: d => {
      if (!d) return []
      const list = flattenScoreRecords(d)
      if (list.length) return list
      return d && typeof d === 'object' && !Array.isArray(d) && (d.score !== undefined || d.fieldId) ? [d] : []
    }
  })

  const showReferee = new Set(data.map(s => refereeNameOf(s)).filter(Boolean)).size > 1

  return (
    <Modal isOpen={open} toggle={toggle} className='modal-dialog-centered' size='lg'>
      <ModalHeader className='bg-transparent' toggle={toggle}></ModalHeader>
      <ModalBody className='px-sm-5 mx-50 pb-4'>
        <div className='text-center mb-2'>
          <h1 className='mb-1'>{title}</h1>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        {loading ? (
          <Loader />
        ) : error ? (
          <ErrorState text={error} onRetry={reload} />
        ) : !data.length ? (
          <EmptyState text='برای این تیم هنوز نمره‌ای ثبت نشده است' />
        ) : (
          <Fragment>
            <Table responsive className='mb-0 border rounded'>
              <thead>
                <tr>
                  <th>معیار</th>
                  {showReferee ? <th>داور</th> : null}
                  <th className='text-nowrap'>نمره</th>
                  <th className='text-nowrap'>تاریخ ثبت</th>
                </tr>
              </thead>
              <tbody>
                {data.map((s, i) => {
                  const max = toNum(s.max ?? s.field?.max ?? s.scoreCriterion?.max)
                  return (
                    <tr key={entityId(s) ?? i}>
                      <td>{fieldNameOf(s) || '—'}</td>
                      {showReferee ? <td>{refereeNameOf(s) || '—'}</td> : null}
                      <td className='fw-bolder text-nowrap'>
                        {formatNumber(totalOf(s), '—')}
                        {max !== null ? <small className='text-muted fw-normal'> از {formatNumber(max)}</small> : null}
                      </td>
                      <td className='text-nowrap'>{formatDateTime(createdAtOf(s))}</td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
            <div className='d-flex justify-content-between align-items-center mt-1 px-1'>
              <span className='text-muted'>{formatNumber(data.length)} معیار</span>
              <span className='fw-bolder'>جمع نمرات: {formatNumber(data.reduce((sum, s) => sum + (totalOf(s) || 0), 0))}</span>
            </div>
          </Fragment>
        )}
      </ModalBody>
    </Modal>
  )
}
