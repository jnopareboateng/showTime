import * as React from 'react'
import { cn } from '../../lib/utils'

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type = 'text', ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          'flex h-9 w-full rounded border px-3 py-2 text-sm outline-none transition-colors',
          'border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] text-[var(--ui-input-text)]',
          'placeholder:text-[var(--ui-input-placeholder)] focus:border-[var(--ui-input-focus)]',
          className,
        )}
        {...props}
      />
    )
  },
)

Input.displayName = 'Input'

export { Input }
