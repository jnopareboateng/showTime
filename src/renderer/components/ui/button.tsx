import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center rounded text-xs font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-blue-600 border border-blue-500 text-white shadow-[0_0_12px_-2px_rgba(37,99,235,0.4)] hover:bg-blue-500 hover:border-blue-400',
        secondary: 'bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 hover:text-white',
        ghost: 'bg-transparent border border-transparent text-slate-400 hover:bg-slate-800 hover:text-slate-200',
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
  VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  ),
)
Button.displayName = 'Button'

export { Button, buttonVariants }
