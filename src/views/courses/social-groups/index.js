import { Fragment, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Col, Label, Modal, ModalBody, ModalHeader, Row } from 'reactstrap'
import { Edit, ExternalLink, Eye, Plus, Share2 } from 'react-feather'

import Breadcrumbs from '@components/breadcrumbs'
import { CourseSelect, DataTableCard, DetailItem, ErrorState, Loader, RowActions } from '@src/components'
import api, { unwrapList } from '@src/services/api'
import { useApi } from '@hooks/useApi'

import SocialGroupFormModal from '../common/SocialGroupFormModal'
import { CourseLink, ErrorCard, GroupLink, IconTitleCell, isUrl } from '../common/parts'

const SocialGroupDetailModal = ({ id, toggle }) => {
  const { data, loading, error, reload } = useApi(() => (id ? api.get(`/CourseSocialGroup/${id}`) : Promise.resolve({ data: null, status: 200 })), [id])
  const g = data && typeof data === 'object' ? (data.data && typeof data.data === 'object' ? data.data : data) : null
  return (
    <Modal isOpen={!!id} toggle={toggle} className='modal-dialog-centered'>
      <ModalHeader className='bg-transparent' toggle={toggle}></ModalHeader>
      <ModalBody className='px-sm-5 mx-50 pb-5'>
        <div className='text-center mb-2'>
          <h1 className='mb-1'>جزئیات گروه اجتماعی</h1>
        </div>
        {loading ? (
          <Loader />
        ) : error ? (
          <ErrorState text={error} onRetry={reload} />
        ) : g ? (
          <ul className='list-unstyled'>
            <DetailItem label='نام گروه'>{g.groupName}</DetailItem>
            <DetailItem label='لینک'>
              {g.groupLink ? <GroupLink href={g.groupLink} /> : null}
            </DetailItem>
            <DetailItem label='دوره'>{g.courseId ? <Link to={`/courses/${g.courseId}`}>{g.course?.title || g.courseName || 'مشاهده دوره'}</Link> : null}</DetailItem>
            <DetailItem label='شناسه'>
              <span className='ltr-text font-small-2 text-muted'>{g.id || id}</span>
            </DetailItem>
          </ul>
        ) : null}
      </ModalBody>
    </Modal>
  )
}

const CourseSocialGroups = () => {
  const { data, loading, error, reload } = useApi(() => api.get('/CourseSocialGroup'), [], { initialData: [], select: d => unwrapList(d) })
  const [modal, setModal] = useState({ open: false, editing: null })
  const [detailId, setDetailId] = useState(null)
  const [course, setCourse] = useState(null)

  const rows = useMemo(() => (course ? data.filter(g => String(g.courseId) === String(course.value)) : data), [data, course])

  const columns = [
    {
      name: 'نام گروه',
      sortable: true,
      minWidth: '200px',
      grow: 2,
maxWidth: '380px',
      selector: r => r.groupName,
      cell: r => <IconTitleCell icon={Share2} text={r.groupName} />
    },
    { name: 'لینک', minWidth: '180px', grow: 2, maxWidth: '380px', selector: r => r.groupLink, cell: r => <GroupLink href={r.groupLink} /> },
    {
      name: 'دوره',
      sortable: true,
      minWidth: '180px',
      grow: 2,
maxWidth: '380px',
      selector: r => r.course?.title || '',
      cell: r => <CourseLink id={r.courseId} title={r.course?.title?.trim() || r.courseName} />
    },
    {
      name: 'عملیات',
      width: '90px',
      center: true,
      cell: r => (
        <RowActions
          items={[
            { label: 'مشاهده جزئیات', icon: Eye, onClick: () => setDetailId(r.id) },
            { label: 'باز کردن لینک', icon: ExternalLink, onClick: () => window.open(r.groupLink, '_blank', 'noopener'), hidden: !isUrl(r.groupLink) },
            { label: 'ویرایش', icon: Edit, onClick: () => setModal({ open: true, editing: r }) }
          ]}
        />
      )
    }
  ]

  return (
    <Fragment>
      <Breadcrumbs title='گروه‌های اجتماعی' data={[{ title: 'مدیریت دوره‌ها' }, { title: 'گروه‌های اجتماعی' }]} />
      {error ? (
        <ErrorCard text={error} onRetry={reload} />
      ) : (
        <DataTableCard
          columns={columns}
          data={rows}
          loading={loading}
          searchKeys={['groupName', 'groupLink', r => r.course?.title]}
          exportName='course-social-groups'
          noDataText={course ? 'برای این دوره گروه اجتماعی ثبت نشده است' : 'گروه اجتماعی یافت نشد'}
          filters={
            <Row>
              <Col md={6} xs={12}>
                <Label className='form-label'>دوره</Label>
                <CourseSelect value={course} onChange={setCourse} placeholder='همه دوره‌ها' />
              </Col>
            </Row>
          }
          actions={
            <Button color='primary' onClick={() => setModal({ open: true, editing: null })}>
              <Plus size={14} className='me-50' />
              افزودن گروه
            </Button>
          }
        />
      )}
      <SocialGroupFormModal open={modal.open} toggle={() => setModal(m => ({ ...m, open: false }))} editing={modal.editing} onSaved={reload} />
      <SocialGroupDetailModal id={detailId} toggle={() => setDetailId(null)} />
    </Fragment>
  )
}

export default CourseSocialGroups
