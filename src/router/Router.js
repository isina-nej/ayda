// ** Router imports
import { lazy } from 'react'
import { useRoutes, Navigate } from 'react-router-dom'

// ** Layouts
import BlankLayout from '@layouts/BlankLayout'

// ** Hooks Imports
import { useLayout } from '@hooks/useLayout'

// ** Utils
import { getHomeRouteForLoggedInUser, isUserLoggedIn } from '../utility/Utils'

// ** GetRoutes
import { getRoutes } from './routes'

// ** Components
const Error = lazy(() => import('../views/misc/Error'))
const Login = lazy(() => import('../views/auth/Login'))
const ForgotPassword = lazy(() => import('../views/auth/ForgotPassword'))
const ResetPassword = lazy(() => import('../views/auth/ResetPassword'))
const NotAuthorized = lazy(() => import('../views/misc/NotAuthorized'))

const Router = () => {
  const { layout } = useLayout()

  const allRoutes = getRoutes(layout)
  const getHomeRoute = () => (isUserLoggedIn() ? getHomeRouteForLoggedInUser() : '/login')

  const guest = element => (isUserLoggedIn() ? <Navigate replace to={getHomeRouteForLoggedInUser()} /> : element)

  const routes = useRoutes([
    { path: '/', index: true, element: <Navigate replace to={getHomeRoute()} /> },
    { path: '/login', element: <BlankLayout />, children: [{ path: '/login', element: guest(<Login />) }] },
    {
      path: '/forgot-password',
      element: <BlankLayout />,
      children: [{ path: '/forgot-password', element: guest(<ForgotPassword />) }]
    },
    {
      path: '/reset-password',
      element: <BlankLayout />,
      children: [
        { path: '/reset-password', element: <ResetPassword /> },
        { path: '/reset-password/:token', element: <ResetPassword /> }
      ]
    },
    { path: '/misc/not-authorized', element: <BlankLayout />, children: [{ path: '/misc/not-authorized', element: <NotAuthorized /> }] },
    ...allRoutes,
    { path: '*', element: <BlankLayout />, children: [{ path: '*', element: <Error /> }] }
  ])

  return routes
}

export default Router
