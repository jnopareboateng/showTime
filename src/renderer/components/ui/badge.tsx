import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em]',
  {
    variants: {
      variant: {
        default: 'border-slate-700 bg-slate-800/80 text-slate-200',
        info: 'border-blue-500/30 bg-blue-500/10 text-blue-200',
        success: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
        warning: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps): JSX.Element {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}
