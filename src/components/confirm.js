import Swal from 'sweetalert2'
import withReactContent from 'sweetalert2-react-content'

import '@styles/base/plugins/extensions/ext-component-sweet-alerts.scss'

const MySwal = withReactContent(Swal)

export const confirmAction = async ({
  title = 'آیا مطمئن هستید؟',
  text = '',
  confirmText = 'بله، انجام شود',
  cancelText = 'انصراف',
  icon = 'warning',
  danger = false
} = {}) => {
  const result = await MySwal.fire({
    title,
    text,
    icon,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    customClass: {
      confirmButton: `btn btn-${danger ? 'danger' : 'primary'}`,
      cancelButton: 'btn btn-outline-secondary ms-1'
    },
    buttonsStyling: false
  })
  return result.isConfirmed
}

export const confirmDelete = (what = 'این مورد') => confirmAction({
    title: 'حذف شود؟',
    text: `${what} حذف خواهد شد. این عملیات قابل بازگشت نیست.`,
    confirmText: 'بله، حذف شود',
    danger: true
  })

export const promptText = async ({ title, inputLabel, placeholder = '', confirmText = 'ثبت', inputValue = '', textarea = false }) => {
  const result = await MySwal.fire({
    title,
    input: textarea ? 'textarea' : 'text',
    inputLabel,
    inputValue,
    inputPlaceholder: placeholder,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: 'انصراف',
    customClass: { confirmButton: 'btn btn-primary', cancelButton: 'btn btn-outline-secondary ms-1', input: 'form-control' },
    buttonsStyling: false,
    inputValidator: v => (!v ? 'این فیلد الزامی است' : undefined)
  })
  return result.isConfirmed ? result.value : null
}
