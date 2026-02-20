import * as React from 'react'
import { cn } from '../../lib/utils'

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type = 'text', ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          'flex h-9 w-full rounded border border-[#2a2a3e] bg-[#0f0f1a] px-3 py-2 text-sm text-[#d0d0e8] outline-none transition-colors',
          'placeholder:text-[#4a4a62] focus:border-[#2563EB]',
          className,
        )}
        {...props}
      />
    )
  },
)

Input.displayName = 'Input'

export { Input }
