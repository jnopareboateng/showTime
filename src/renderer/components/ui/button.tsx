import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center rounded text-xs font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'border border-[#2563EB] bg-[rgba(37,99,235,0.2)] text-blue-800 hover:bg-[rgba(37,99,235,0.3)]',
        secondary: 'border border-[rgba(245,158,11,0.35)] bg-[rgba(245,158,11,0.1)] text-yellow-800 hover:bg-[rgba(245,158,11,0.2)]',
        ghost: 'border border-[var(--ui-btn-border)] bg-[var(--ui-btn-bg)] text-[var(--ui-btn-text)] hover:bg-[var(--ui-btn-hover-bg)] hover:text-[var(--ui-btn-hover-text)]',
      },
      size: {
        default: 'h-9 px-3',
        sm: 'h-8 px-2.5 text-[10px]',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
  VariantProps<typeof buttonVariants> { }

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  ),
)
Button.displayName = 'Button'

export { Button, buttonVariants }
