import { useContext } from 'react'
import { useSelector } from 'react-redux'

import { ThemeColors } from '@src/utility/context/ThemeColors'

const FALLBACK = {
  primary: '#7367f0',
  secondary: '#82868b',
  success: '#28c76f',
  danger: '#ea5455',
  warning: '#ff9f43',
  info: '#00cfe8'
}

export const useChartTheme = () => {
  const { colors = {} } = useContext(ThemeColors) || {}
  const skin = useSelector(state => state.layout?.skin)
  const isRtl = useSelector(state => state.layout?.isRTL) ?? true
  const dark = skin === 'dark'

  const c = key => colors?.[key]?.main || FALLBACK[key]

  const palette = {
    primary: c('primary'),
    secondary: c('secondary'),
    success: c('success'),
    danger: c('danger'),
    warning: c('warning'),
    info: c('info')
  }

  const labelColor = dark ? '#b4b7bd' : '#6e6b7b'
  const gridColor = dark ? '#3b4253' : '#ebe9f1'
  const trackColor = dark ? '#3b4253' : '#ebe9f1'
  const headingColor = dark ? '#d0d2d6' : '#5e5873'

  const base = {
    chart: {
      fontFamily: 'inherit',
      parentHeightOffset: 0,
      toolbar: { show: false },
      foreColor: labelColor
    },
    grid: { borderColor: gridColor, padding: { top: -10 } },
    tooltip: { theme: dark ? 'dark' : 'light' },
    legend: { labels: { colors: labelColor }, fontFamily: 'inherit' },
    yaxis: { opposite: isRtl, labels: { style: { colors: labelColor } } }
  }

  return { palette, labelColor, gridColor, trackColor, headingColor, dark, isRtl, base }
}

export default useChartTheme
