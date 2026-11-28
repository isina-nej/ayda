import Flatpickr from 'react-flatpickr'
import classnames from 'classnames'
import { Persian } from 'flatpickr/dist/l10n/fa'

import { formatShortDate, formatTime } from '@src/utility/format'

import '@styles/react/libs/flatpickr/flatpickr.scss'

const DateInput = ({ value, onChange, enableTime = false, noCalendar = false, placeholder = 'انتخاب تاریخ', invalid, options = {}, className, id }) => (
  <Flatpickr
    id={id}
    className={classnames('form-control', className, { 'is-invalid': invalid })}
    value={value ? new Date(value) : ''}
    placeholder={placeholder}
    options={{
      locale: Persian,
      enableTime,
      noCalendar,
      time_24hr: true,
      dateFormat: noCalendar ? 'H:i' : enableTime ? 'Y-m-d H:i' : 'Y-m-d',
      disableMobile: true,
      formatDate: date => {
        if (noCalendar) return formatTime(date, '')
        return enableTime ? `${formatShortDate(date, '')} ${formatTime(date, '')}` : formatShortDate(date, '')
      },
      ...options
    }}
    onChange={dates => onChange(dates && dates[0] ? dates[0].toISOString() : '')}
  />
)

export default DateInput
