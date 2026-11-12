import * as React from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

function Select({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <span className="relative block">
      <select
        data-slot="select"
        className={cn(
          'h-9 w-full appearance-none rounded-full border border-line-strong bg-paper pr-8 pl-3.5',
          'text-[12.5px] text-ink',
          'transition-colors duration-[var(--dur-fast)] hover:border-ink/40 hover:bg-cream',
          'disabled:pointer-events-none disabled:opacity-50',
          className,
        )}
        {...props}
      />
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-ink-muted [stroke-width:1.75]"
      />
    </span>
  )
}

export { Select }