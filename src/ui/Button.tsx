import type { ButtonHTMLAttributes } from 'react'
import { buttonClass, type ButtonVariant } from './styles.ts'

export function Button({
  variant = 'secondary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button type="button" className={`${buttonClass[variant]} ${className}`} {...props} />
  )
}
