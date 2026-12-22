import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material'
import type { ReactNode } from 'react'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'

type Request = {
  title: ReactNode
  body?: ReactNode
  confirmLabel: ReactNode
  danger?: boolean
  onConfirm: () => void
}

/** `const [confirm, confirmDialog] = useConfirm()`; render the dialog once. */
export function useConfirm() {
  const { t } = useTranslation('shell')
  const [open, setOpen] = useState(false)
  const [request, setRequest] = useState<Request | undefined>()
  const confirm = useCallback((request: Request) => {
    setRequest(request)
    setOpen(true)
  }, [])
  const close = () => setOpen(false)
  const dialog = (
    <Dialog open={open} onClose={close} maxWidth="xs" fullWidth>
      <DialogTitle>{request?.title}</DialogTitle>
      {request?.body && (
        <DialogContent>
          <DialogContentText component="div">{request.body}</DialogContentText>
        </DialogContent>
      )}
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={close} autoFocus>
          {t('common.cancel')}
        </Button>
        <Button
          color={request?.danger ? 'error' : 'accent'}
          onClick={() => {
            close()
            request?.onConfirm()
          }}
        >
          {request?.confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  )
  return [confirm, dialog] as const
}
