import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect } from 'vitest'
import { NotificationProvider, useNotification, NotificationSeverity } from '../context/NotificationContext'
import { NotificationStack } from '../components/Notification'

function renderWithNotifications(children?: React.ReactNode) {
  return render(
    <NotificationProvider>
      {children}
      <NotificationStack />
    </NotificationProvider>
  )
}

interface TriggerProps {
  severity: NotificationSeverity
  title: string
  message?: string
  label?: string
}

function TriggerButton({ severity, title, message, label = 'Trigger' }: TriggerProps) {
  const { showNotification } = useNotification()
  return (
    <button onClick={() => showNotification(severity, title, message)}>{label}</button>
  )
}

describe('NotificationStack', () => {
  it('Notification_noNotifications_rendersNothing', () => {
    renderWithNotifications()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('Notification_showNotification_rendersAlert', async () => {
    const user = userEvent.setup()
    renderWithNotifications(
      <TriggerButton severity="success" title="Test Title" message="Test message" />
    )
    await user.click(screen.getByRole('button', { name: 'Trigger' }))
    expect(screen.getByText('Test Title')).toBeVisible()
    expect(screen.getByText('Test message')).toBeVisible()
  })

  it('Notification_dismiss_removesAlert', async () => {
    const user = userEvent.setup()
    renderWithNotifications(
      <TriggerButton severity="error" title="Error" message="Something failed" />
    )
    await user.click(screen.getByRole('button', { name: 'Trigger' }))
    expect(screen.getByText('Error')).toBeVisible()
    await user.click(screen.getByRole('button', { name: /close/i }))
    expect(screen.queryByText('Error')).toBeNull()
  })

  it('Notification_multipleNotifications_rendersAll', async () => {
    const user = userEvent.setup()
    renderWithNotifications(
      <>
        <TriggerButton severity="success" title="First Notification" message="First message" label="Trigger 1" />
        <TriggerButton severity="info" title="Second Notification" message="Second message" label="Trigger 2" />
      </>
    )
    await user.click(screen.getByRole('button', { name: 'Trigger 1' }))
    await user.click(screen.getByRole('button', { name: 'Trigger 2' }))
    expect(screen.getByText('First Notification')).toBeVisible()
    expect(screen.getByText('Second Notification')).toBeVisible()
  })
})
