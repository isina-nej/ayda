// ** React Imports
import { Link } from 'react-router-dom'
import { Fragment } from 'react'

// ** Third Party Components
import classnames from 'classnames'

// ** Reactstrap Imports
import { Breadcrumb, BreadcrumbItem } from 'reactstrap'

const BreadCrumbs = ({ data = [], title, actions }) => {
  const renderBreadCrumbs = () =>
    data.map((item, index) => {
      const Wrapper = item.link ? Link : Fragment
      const isLastItem = data.length - 1 === index
      return (
        <BreadcrumbItem tag='li' key={index} active={isLastItem} className={classnames({ 'text-primary': !isLastItem })}>
          <Wrapper {...(item.link ? { to: item.link } : {})}>{item.title}</Wrapper>
        </BreadcrumbItem>
      )
    })

  return (
    <div className='content-header row'>
      <div className={classnames('content-header-left col-12 mb-2', { 'col-md-7': actions })}>
        <div className='row breadcrumbs-top'>
          <div className='col-12'>
            {title ? <h2 className='content-header-title float-start mb-0'>{title}</h2> : ''}
            <div className='breadcrumb-wrapper vs-breadcrumbs d-sm-block d-none col-12'>
              <Breadcrumb>
                <BreadcrumbItem tag='li'>
                  <Link to='/dashboard'>داشبورد</Link>
                </BreadcrumbItem>
                {renderBreadCrumbs()}
              </Breadcrumb>
            </div>
          </div>
        </div>
      </div>
      {actions ? (
        <div className='content-header-right text-md-end col-md-5 col-12 mb-2 d-flex justify-content-md-end align-items-center gap-1 flex-wrap'>
          {actions}
        </div>
      ) : null}
    </div>
  )
}

export default BreadCrumbs
