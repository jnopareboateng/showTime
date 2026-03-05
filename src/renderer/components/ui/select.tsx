import * as React from 'react'
import { cn } from '../../lib/utils'

const Select = React.forwardRef<HTMLSelectElement, React.ComponentProps<'select'>>(
  ({ className, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={cn(
          'h-8 rounded border border-[#2a2a3e] bg-[#0f0f18] px-2 text-[10px] text-[#7090b0] outline-none focus:border-[#2563EB]',
          className,
        )}
        {...props}
      />
    )
  },
)

Select.displayName = 'Select'

export { Select }
