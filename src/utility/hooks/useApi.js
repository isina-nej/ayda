import { useCallback, useEffect, useRef, useState } from 'react'

import { getErrorMessage } from '@src/services/api'

export const useApi = (fetcher, deps = [], { immediate = true, initialData = null, select } = {}) => {
  const [data, setData] = useState(initialData)
  const [loading, setLoading] = useState(immediate)
  const [error, setError] = useState(null)
  const callId = useRef(0)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const reload = useCallback(async () => {
    const id = ++callId.current
    setLoading(true)
    setError(null)
    try {
      const res = await fetcher()
      const payload = res && res.data !== undefined && res.status !== undefined ? res.data : res
      if (mounted.current && id === callId.current) setData(select ? select(payload) : payload)
      return payload
    } catch (e) {
      if (mounted.current && id === callId.current) setError(getErrorMessage(e))
      return null
    } finally {
      if (mounted.current && id === callId.current) setLoading(false)
    }
  }, deps)

  useEffect(() => {
    if (immediate) reload()
  }, [reload])

  return { data, setData, loading, error, reload }
}

export default useApi
