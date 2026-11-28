import { useContext, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'

import toast from 'react-hot-toast'
import { useDispatch } from 'react-redux'
import { useForm, Controller } from 'react-hook-form'

import { Row, Col, Form, Input, Label, Alert, Button, CardText, CardTitle, FormFeedback, Spinner } from 'reactstrap'

import { useSkin } from '@hooks/useSkin'
import InputPasswordToggle from '@components/input-password-toggle'
import { AbilityContext } from '@src/utility/context/Can'
import { handleLogin } from '@store/authentication'
import { clearSession } from '@src/services/authStorage'
import api, { getErrorMessage } from '@src/services/api'
import { buildSession, extractToken, hasPanelAccess } from '@src/services/session'
import themeConfig from '@configs/themeConfig'

import illustrationsLight from '@src/assets/images/pages/login-v2.svg'
import illustrationsDark from '@src/assets/images/pages/login-v2-dark.svg'

import '@styles/react/pages/page-authentication.scss'

export const BrandLogo = () => (
  <Link className='brand-logo' to='/'>
    <img src={themeConfig.app.appLogoImage} alt='logo' height='28' />
    <h2 className='brand-text text-primary ms-1'>{themeConfig.app.appName}</h2>
  </Link>
)

const Login = () => {
  const { skin } = useSkin()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const ability = useContext(AbilityContext)
  const [loading, setLoading] = useState(false)
  const [twoStep, setTwoStep] = useState(null)
  const [code, setCode] = useState('')

  const {
    control,
    handleSubmit,
    formState: { errors }
  } = useForm({ defaultValues: { phoneOrGmail: '', password: '', rememberMe: true } })

  const source = skin === 'dark' ? illustrationsDark : illustrationsLight

  const finishLogin = async data => {
    const session = await buildSession(data)
    if (!hasPanelAccess(session.roles)) {
      clearSession()
      toast.error('حساب شما دسترسی به پنل مدیریت ندارد')
      return
    }
    dispatch(handleLogin(session))
    ability.update(session.ability)
    toast.success(`${session.fullName || 'کاربر'} عزیز، خوش آمدید`)
    navigate('/dashboard', { replace: true })
  }

  const onSubmit = async values => {
    setLoading(true)
    try {
      const res = await api.post('/Sign/Login', values)
      const data = res.data || {}
      if (extractToken(data)) {
        await finishLogin(data)
      } else if (data.success === false) {
        toast.error(data.message || 'ورود ناموفق بود')
      } else {
        setTwoStep(values.phoneOrGmail)
        toast(data.message || 'کد تایید برای شما ارسال شد', { icon: '🔐' })
      }
    } catch (e) {
      toast.error(getErrorMessage(e, 'نام کاربری یا رمز عبور اشتباه است'))
    } finally {
      setLoading(false)
    }
  }

  const onVerify = async e => {
    e.preventDefault()
    if (!code) return
    setLoading(true)
    try {
      const res = await api.post(`/Sign/LoginTelegram/${encodeURIComponent(code)}/${encodeURIComponent(twoStep)}`)
      if (extractToken(res.data)) await finishLogin(res.data)
      else toast.error(res.data?.message || 'کد وارد شده صحیح نیست')
    } catch (err) {
      toast.error(getErrorMessage(err, 'کد وارد شده صحیح نیست'))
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
            <img className='img-fluid' src={source} alt='Login' />
          </div>
        </Col>
        <Col className='d-flex align-items-center auth-bg px-2 p-lg-5' lg='4' sm='12'>
          <Col className='px-xl-2 mx-auto' sm='8' md='6' lg='12'>
            {!twoStep ? (
              <>
                <CardTitle tag='h2' className='fw-bold mb-1'>
                  به پنل مدیریت خوش آمدید 👋
                </CardTitle>
                <CardText className='mb-2'>برای ادامه، وارد حساب کاربری خود شوید</CardText>
                {params.get('expired') ? (
                  <Alert color='warning'>
                    <div className='alert-body font-small-2'>نشست شما منقضی شده است، لطفا دوباره وارد شوید.</div>
                  </Alert>
                ) : null}
                <Form className='auth-login-form mt-2' onSubmit={handleSubmit(onSubmit)}>
                  <div className='mb-1'>
                    <Label className='form-label' for='login-user'>
                      ایمیل یا شماره موبایل
                    </Label>
                    <Controller
                      name='phoneOrGmail'
                      control={control}
                      rules={{ required: 'ایمیل یا شماره موبایل را وارد کنید' }}
                      render={({ field }) => (
                        <Input autoFocus id='login-user' dir='ltr' placeholder='example@gmail.com' invalid={!!errors.phoneOrGmail} {...field} />
                      )}
                    />
                    {errors.phoneOrGmail && <FormFeedback>{errors.phoneOrGmail.message}</FormFeedback>}
                  </div>
                  <div className='mb-1'>
                    <div className='d-flex justify-content-between'>
                      <Label className='form-label' for='login-password'>
                        رمز عبور
                      </Label>
                      <Link to='/forgot-password'>
                        <small>رمز عبور را فراموش کرده‌اید؟</small>
                      </Link>
                    </div>
                    <Controller
                      name='password'
                      control={control}
                      rules={{ required: 'رمز عبور را وارد کنید' }}
                      render={({ field }) => (
                        <InputPasswordToggle className='input-group-merge' invalid={!!errors.password} id='login-password' {...field} />
                      )}
                    />
                    {errors.password && <div className='invalid-feedback d-block'>{errors.password.message}</div>}
                  </div>
                  <div className='form-check mb-1'>
                    <Controller
                      name='rememberMe'
                      control={control}
                      render={({ field }) => <Input type='checkbox' id='remember-me' checked={field.value} onChange={e => field.onChange(e.target.checked)} />}
                    />
                    <Label className='form-check-label' for='remember-me'>
                      مرا به خاطر بسپار
                    </Label>
                  </div>
                  <Button type='submit' color='primary' block disabled={loading}>
                    {loading && <Spinner size='sm' className='me-50' />}
                    ورود
                  </Button>
                </Form>
              </>
            ) : (
              <>
                <CardTitle tag='h2' className='fw-bold mb-1'>
                  تایید دو مرحله‌ای 💬
                </CardTitle>
                <CardText className='mb-75'>کد تایید ارسال شده را وارد کنید</CardText>
                <CardText className='fw-bolder mb-2' dir='ltr'>
                  {twoStep}
                </CardText>
                <Form className='mt-2' onSubmit={onVerify}>
                  <div className='mb-1'>
                    <Input autoFocus dir='ltr' className='text-center' value={code} onChange={e => setCode(e.target.value)} placeholder='------' />
                  </div>
                  <Button type='submit' color='primary' block disabled={loading || !code}>
                    {loading && <Spinner size='sm' className='me-50' />}
                    تایید و ورود
                  </Button>
                </Form>
                <p className='text-center mt-2'>
                  <a href='/' onClick={e => { e.preventDefault(); setTwoStep(null); setCode('') }}>
                    بازگشت به صفحه ورود
                  </a>
                </p>
              </>
            )}
          </Col>
        </Col>
      </Row>
    </div>
  )
}

export default Login
