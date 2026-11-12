import * as React from 'react'
import { Switch as SwitchPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        'group/switch relative inline-flex h-6 w-11 shrink-0 items-center rounded-full',
        'transition-colors duration-[var(--dur-fast)] ease-[var(--ease-snap)]',
        'data-[state=checked]:bg-ink data-[state=unchecked]:bg-line-strong',
        'data-disabled:cursor-not-allowed data-disabled:opacity-50',
        'after:absolute after:-inset-x-2 after:-inset-y-3 after:content-[""]',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          'pointer-events-none block size-5 translate-x-0.5 rounded-full bg-paper shadow-sm',
          'transition-transform duration-[var(--dur-fast)] ease-[var(--ease-snap)]',
          'group-data-[state=checked]/switch:translate-x-[1.375rem]',
        )}
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }