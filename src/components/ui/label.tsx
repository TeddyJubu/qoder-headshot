import * as React from 'react'
import { cn } from '@/lib/utils'

function Label({ className, ...props }: React.ComponentProps<'label'>) {
  const classes = cn(
    'block text-[13px] font-medium text-ink select-none',
    className,
  )

  // A <label> with no control to point at is an accessibility error, so captions
  // for composite widgets (radiogroup, slider) render as a span and are wired
  // up with aria-labelledby instead.
  if (!props.htmlFor)
    return <span data-slot="label" className={classes} {...props} />

  return <label data-slot="label" className={classes} {...props} />
}

export { Label }