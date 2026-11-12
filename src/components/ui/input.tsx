import * as React from 'react'
import { cn } from '@/lib/utils'

function Input({ className, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      data-slot="input"
      className={cn(
        'h-12 w-full rounded-md border border-line-strong bg-paper px-3.5',
        'font-mono text-[13px] text-ink placeholder:font-sans placeholder:text-ink-muted',
        'transition-colors duration-[var(--dur-fast)] hover:border-ink/40',
        'disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export { Input }