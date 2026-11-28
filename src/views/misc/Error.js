import { Link } from 'react-router-dom'
import { Button } from 'reactstrap'

import { useSkin } from '@hooks/useSkin'
import themeConfig from '@configs/themeConfig'

import illustrationsLight from '@src/assets/images/pages/error.svg'
import illustrationsDark from '@src/assets/images/pages/error-dark.svg'

import '@styles/base/pages/page-misc.scss'

const Error = () => {
  const { skin } = useSkin()
  const source = skin === 'dark' ? illustrationsDark : illustrationsLight

  return (
    <div className='misc-wrapper'>
      <Link className='brand-logo' to='/'>
        <img src={themeConfig.app.appLogoImage} alt='logo' height='28' />
        <h2 className='brand-text text-primary ms-1'>{themeConfig.app.appName}</h2>
      </Link>
      <div className='misc-inner p-2 p-sm-3'>
        <div className='w-100 text-center'>
          <h2 className='mb-1'>صفحه مورد نظر پیدا نشد 🕵🏻‍♀️</h2>
          <p className='mb-2'>متاسفانه آدرس درخواستی در این پنل وجود ندارد.</p>
          <Button tag={Link} to='/' color='primary' className='btn-sm-block mb-2'>
            بازگشت به داشبورد
          </Button>
          <img className='img-fluid' src={source} alt='Not found' />
        </div>
      </div>
    </div>
  )
}

export default Error
