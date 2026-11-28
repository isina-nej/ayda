import Select from 'react-select'
import classnames from 'classnames'

import { selectThemeColors } from '@utils'

import '@styles/react/libs/react-select/_react-select.scss'

const SelectInput = ({ options = [], value, onChange, isMulti = false, invalid, placeholder = 'انتخاب کنید...', className, ...rest }) => {
  const selected = isMulti ? options.filter(o => (value || []).map(String).includes(String(o.value))) : options.find(o => String(o.value) === String(value)) || null

  return (
    <Select
      theme={selectThemeColors}
      className={classnames('react-select', className, { 'is-invalid': invalid })}
      classNamePrefix='select'
      placeholder={placeholder}
      noOptionsMessage={() => 'موردی یافت نشد'}
      loadingMessage={() => 'در حال بارگذاری...'}
      options={options}
      value={selected}
      isMulti={isMulti}
      menuPortalTarget={typeof document !== 'undefined' ? document.body : null}
      styles={{ menuPortal: base => ({ ...base, zIndex: 1060 }) }}
      onChange={opt => {
        if (isMulti) onChange((opt || []).map(o => o.value), opt)
        else onChange(opt ? opt.value : null, opt)
      }}
      {...rest}
    />
  )
}

export default SelectInput
