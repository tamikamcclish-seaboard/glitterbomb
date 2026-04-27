import { ComponentProps } from 'react'
import { Snackbar, Alert, AlertTitle, Slide } from '@mui/material'
import { useNotification } from '../context/NotificationContext'

function SlideTransition(props: ComponentProps<typeof Slide>) {
  return <Slide {...props} direction="left" />
}

export function NotificationStack() {
  const { notifications, dismissNotification } = useNotification()
  return (
    <>
      {notifications.map((n, index) => (
        <Snackbar
          key={n.id}
          open={true}
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
          TransitionComponent={SlideTransition}
          sx={{ top: `${80 + index * 90}px !important`, right: '24px !important' }}
        >
          <Alert
            severity={n.severity}
            onClose={() => dismissNotification(n.id)}
            sx={{ minWidth: 300, boxShadow: 3 }}
          >
            <AlertTitle sx={{ fontWeight: 700 }}>{n.title}</AlertTitle>
            {n.message}
          </Alert>
        </Snackbar>
      ))}
    </>
  )
}

export default NotificationStack
