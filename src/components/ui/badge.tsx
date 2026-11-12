import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 label-chip whitespace-nowrap [&_svg]:size-3 [&_svg]:[stroke-width:1.75]',
  {
    variants: {
      variant: {
        default: 'bg-ink text-paper',
        secondary: 'bg-cream text-ink',
        outline: 'border border-line-strong text-ink',
        glass:
          'border border-paper/50 bg-paper/75 text-ink shadow-sm backdrop-blur-md',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }