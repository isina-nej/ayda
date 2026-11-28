import { Button, Form, Modal, ModalBody, ModalHeader, Row, Spinner } from 'reactstrap'

const FormModal = ({
  isOpen,
  toggle,
  title,
  subtitle,
  onSubmit,
  loading = false,
  submitText = 'ذخیره',
  size,
  children,
  hideFooter = false,
  onClosed
}) => (
  <Modal isOpen={isOpen} toggle={toggle} className='modal-dialog-centered' size={size} onClosed={onClosed}>
    <ModalHeader className='bg-transparent' toggle={toggle}></ModalHeader>
    <ModalBody className='px-sm-5 mx-50 pb-5'>
      <div className='text-center mb-2'>
        <h1 className='mb-1'>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      <Form onSubmit={onSubmit}>
        <Row className='gy-1 pt-75'>{children}</Row>
        {!hideFooter && (
          <div className='text-center mt-2 pt-50'>
            <Button type='submit' color='primary' className='me-1' disabled={loading}>
              {loading && <Spinner size='sm' className='me-50' />}
              {submitText}
            </Button>
            <Button type='button' color='secondary' outline onClick={toggle} disabled={loading}>
              انصراف
            </Button>
          </div>
        )}
      </Form>
    </ModalBody>
  </Modal>
)

export default FormModal
