import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { BooleanControl, FormControl } from './FormControl'

describe('form controls', () => {
  it('passes text changes to its consumer', async () => {
    const onChange = vi.fn()
    render(<FormControl label="Site" name="site" onChange={onChange} value="" />)

    await userEvent.setup().type(screen.getByRole('textbox', { name: 'Site' }), 'North')
    expect(onChange).toHaveBeenLastCalledWith('h')
  })

  it('converts boolean options into booleans', async () => {
    const onChange = vi.fn()
    render(
      <BooleanControl
        label="Authorization required"
        name="authorization-required"
        onChange={onChange}
        value={false}
      />,
    )

    await userEvent.setup().selectOptions(
      screen.getByRole('combobox', { name: /Authorization required/ }),
      'true',
    )
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it('renders immutable values as read-only inputs', () => {
    render(
      <FormControl
        label="Referral ID"
        name="referral-id"
        readOnly
        value="REF-1001"
      />,
    )

    expect(screen.getByRole('textbox', { name: 'Referral ID' })).toHaveAttribute(
      'readonly',
    )
  })
})
