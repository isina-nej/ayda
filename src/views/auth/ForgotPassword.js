import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft } from 'react-feather'
import toast from 'react-hot-toast'
import { Row, Col, CardTitle, CardText, Form, Label, Input, Button, Spinner } from 'reactstrap'

import { useSkin } from '@hooks/useSkin'
import api, { getErrorMessage } from '@src/services/api'
import { BrandLogo } from './Login'

import illustrationsLight from '@src/assets/images/pages/forgot-password-v2.svg'
import illustrationsDark from '@src/assets/images/pages/forgot-password-v2-dark.svg'

import '@styles/react/pages/page-authentication.scss'

const ForgotPassword = () => {
  const { skin } = useSkin()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const source = skin === 'dark' ? illustrationsDark : illustrationsLight

  const onSubmit = async e => {
    e.preventDefault()
    if (!email) return toast.error('ایمیل را وارد کنید')
    setLoading(true)
    try {
      const res = await api.post('/Sign/ForgetPassword', { email, baseUrl: `${window.location.origin}/reset-password` })
      if (res.data?.success === false) toast.error(res.data.message || 'ارسال ناموفق بود')
      else toast.success(res.data?.message || 'لینک بازیابی به ایمیل شما ارسال شد')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='auth-wrapper auth-cover'>
      <Row className='auth-inner m-0'>
        <BrandLogo />
        <Col className='d-none d-lg-flex align-items-center p-5' lg='8' sm='12'>
          <div className='w-100 d-lg-flex align-items-center justify-content-center px-5'>
            <img className='img-fluid' src={source} alt='Forgot password' />
          </div>
        </Col>
        <Col className='d-flex align-items-center auth-bg px-2 p-lg-5' lg='4' sm='12'>
          <Col className='px-xl-2 mx-auto' sm='8' md='6' lg='12'>
            <CardTitle tag='h2' className='fw-bold mb-1'>
              فراموشی رمز عبور 🔒
            </CardTitle>
            <CardText className='mb-2'>ایمیل خود را وارد کنید تا لینک بازیابی رمز عبور برایتان ارسال شود</CardText>
            <Form className='auth-forgot-password-form mt-2' onSubmit={onSubmit}>
              <div className='mb-1'>
                <Label className='form-label' for='forgot-email'>
                  ایمیل
                </Label>
                <Input type='email' id='forgot-email' dir='ltr' value={email} onChange={e => setEmail(e.target.value)} placeholder='example@gmail.com' autoFocus />
              </div>
              <Button color='primary' block disabled={loading}>
                {loading && <Spinner size='sm' className='me-50' />}
                ارسال لینک بازیابی
              </Button>
            </Form>
            <p className='text-center mt-2'>
              <Link to='/login'>
                <ChevronLeft className='rotate-rtl me-25' size={14} />
                <span className='align-middle'>بازگشت به صفحه ورود</span>
              </Link>
            </p>
          </Col>
        </Col>
      </Row>
    </div>
  )
}

export default ForgotPassword
