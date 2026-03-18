import * as React from 'react'
import { cn } from '../../lib/utils'

const Select = React.forwardRef<HTMLSelectElement, React.ComponentProps<'select'>>(
  ({ className, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={cn(
          'h-8 rounded border px-2 text-[10px] outline-none',
          'border-[var(--ui-input-border)] bg-[var(--ui-input-bg)] text-[var(--ui-input-text)]',
          'focus:border-[var(--ui-input-focus)]',
          className,
        )}
        {...props}
      />
    )
  },
)

Select.displayName = 'Select'

export { Select }
