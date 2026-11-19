import type { ReactNode } from 'react'
import './FormControl.css'

type FormControlProps = {
  children?: ReactNode
  label: string
  name: string
  onChange?: (value: string) => void
  optional?: boolean
  readOnly?: boolean
  required?: boolean
  type?: string
  value?: string
}

export function FormControl({
  children,
  label,
  name,
  onChange,
  optional = false,
  readOnly = false,
  required = false,
  type = 'text',
  value = '',
}: FormControlProps) {
  return (
    <div className="field">
      <label htmlFor={name}>
        {label}{' '}
        {required && <span aria-hidden="true">*</span>}
        {optional && <span className="optional">Optional</span>}
      </label>
      {children ?? (
        <input
          id={name}
          name={name}
          onChange={(event) => onChange?.(event.target.value)}
          readOnly={readOnly}
          required={required}
          type={type}
          value={value}
        />
      )}
    </div>
  )
}

type BooleanControlProps = {
  label: string
  name: string
  onChange: (value: boolean) => void
  value: boolean
}

export function BooleanControl({
  label,
  name,
  onChange,
  value,
}: BooleanControlProps) {
  return (
    <div className="field">
      <label htmlFor={name}>
        {label} <span aria-hidden="true">*</span>
      </label>
      <select
        id={name}
        name={name}
        onChange={(event) => onChange(event.target.value === 'true')}
        value={String(value)}
      >
        <option value="true">Yes</option>
        <option value="false">No</option>
      </select>
    </div>
  )
}
