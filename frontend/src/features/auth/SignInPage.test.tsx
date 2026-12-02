import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { SignInPage } from './SignInPage'
import { roleLabels } from './authApi'

it('shows test role shortcuts and prepares the selected account for sign-in', async () => {
  const user = userEvent.setup()
  const onSignedIn = vi.fn()
  render(<SignInPage onSignedIn={onSignedIn} />)

  for (const [role, label] of Object.entries(roleLabels)) {
    await user.click(screen.getByRole('button', { name: label }))
    expect(screen.getByLabelText('Username')).toHaveValue(`test_${role}`)
    expect(screen.getByLabelText('Password')).toHaveFocus()
  }
  expect(onSignedIn).not.toHaveBeenCalled()
})
