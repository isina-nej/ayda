// ** React Imports
import { Navigate } from 'react-router-dom'
import { useContext, Suspense } from 'react'

// ** Context Imports
import { AbilityContext } from '@src/utility/context/Can'

import { isUserLoggedIn } from '@utils'

// ** Spinner Import
import Spinner from '../spinner/Loading-spinner'

const PrivateRoute = ({ children, route }) => {
  const ability = useContext(AbilityContext)

  if (route) {
    const action = route.meta?.action
    const resource = route.meta?.resource

    if (!isUserLoggedIn()) {
      return <Navigate to='/login' replace />
    }
    if (resource && !ability.can(action || 'read', resource)) {
      return <Navigate to='/misc/not-authorized' replace />
    }
  }

  return <Suspense fallback={<Spinner className='content-loader' />}>{children}</Suspense>
}

export default PrivateRoute
