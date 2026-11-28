import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft } from 'react-feather'
import toast from 'react-hot-toast'
import { Row, Col, CardTitle, CardText, Form, Label, Input, Button, Spinner } from 'reactstrap'

import { useSkin } from '@hooks/useSkin'
import InputPasswordToggle from '@components/input-password-toggle'
import api, { getErrorMessage } from '@src/services/api'
import { BrandLogo } from './Login'

import illustrationsLight from '@src/assets/images/pages/reset-password-v2.svg'
import illustrationsDark from '@src/assets/images/pages/reset-password-v2-dark.svg'

import '@styles/react/pages/page-authentication.scss'

const ResetPassword = () => {
  const { skin } = useSkin()
  const navigate = useNavigate()
  const { token } = useParams()
  const [params] = useSearchParams()
  const [gmail, setGmail] = useState(params.get('email') || params.get('gmail') || '')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const resetValue = token || params.get('token') || params.get('resetValue') || params.get('code') || ''
  const source = skin === 'dark' ? illustrationsDark : illustrationsLight

  const onSubmit = async e => {
    e.preventDefault()
    if (password.length < 6) return toast.error('رمز عبور باید حداقل ۶ کاراکتر باشد')
    if (password !== confirm) return toast.error('تکرار رمز عبور مطابقت ندارد')
    setLoading(true)
    try {
      const res = await api.post('/Sign/Reset', { gmail, newPassword: password, resetValue })
      if (res.data?.success === false) return toast.error(res.data.message || 'تغییر رمز ناموفق بود')
      toast.success(res.data?.message || 'رمز عبور با موفقیت تغییر کرد')
      navigate('/login')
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
            <img className='img-fluid' src={source} alt='Reset password' />
          </div>
        </Col>
        <Col className='d-flex align-items-center auth-bg px-2 p-lg-5' lg='4' sm='12'>
          <Col className='px-xl-2 mx-auto' sm='8' md='6' lg='12'>
            <CardTitle tag='h2' className='fw-bold mb-1'>
              تعیین رمز عبور جدید 🔒
            </CardTitle>
            <CardText className='mb-2'>رمز عبور جدید باید با رمزهای قبلی متفاوت باشد</CardText>
            <Form className='auth-reset-password-form mt-2' onSubmit={onSubmit}>
              <div className='mb-1'>
                <Label className='form-label' for='reset-email'>
                  ایمیل
                </Label>
                <Input id='reset-email' type='email' dir='ltr' value={gmail} onChange={e => setGmail(e.target.value)} required />
              </div>
              <div className='mb-1'>
                <Label className='form-label' for='new-password'>
                  رمز عبور جدید
                </Label>
                <InputPasswordToggle className='input-group-merge' id='new-password' value={password} onChange={e => setPassword(e.target.value)} autoFocus />
              </div>
              <div className='mb-1'>
                <Label className='form-label' for='confirm-password'>
                  تکرار رمز عبور
                </Label>
                <InputPasswordToggle className='input-group-merge' id='confirm-password' value={confirm} onChange={e => setConfirm(e.target.value)} />
              </div>
              <Button color='primary' block disabled={loading || !resetValue}>
                {loading && <Spinner size='sm' className='me-50' />}
                ثبت رمز عبور جدید
              </Button>
              {!resetValue ? <small className='text-danger d-block mt-50'>لینک بازیابی نامعتبر است.</small> : null}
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

export default ResetPassword
