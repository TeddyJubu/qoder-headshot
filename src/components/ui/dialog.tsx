import * as React from 'react'
import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

/**
 * A native <dialog> so focus trapping, Escape and the top layer come from the
 * platform rather than from a portal.
 */
function Dialog({
  open,
  onOpenChange,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<'dialog'>, 'open'> & {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) {
      el.showModal()
      el.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    } else if (!open && el.open) {
      el.close()
    }
  }, [open])

  return (
    <dialog
      ref={ref}
      data-slot="dialog"
      className={cn(
        'm-auto w-[min(30rem,calc(100vw-2rem))] rounded-xl border-0 bg-paper p-0 text-ink shadow-paper',
        className,
      )}
      onCancel={(e) => {
        e.preventDefault()
        onOpenChange(false)
      }}
      onClose={() => onOpenChange(false)}
      onClick={(e) => {
        if (e.target !== ref.current) return
        const r = ref.current.getBoundingClientRect()
        const outside =
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        if (outside) onOpenChange(false)
      }}
      {...props}
    >
      {children}
    </dialog>
  )
}

function DialogTitle({ className, ...props }: React.ComponentProps<'h2'>) {
  return (
    <h2
      className={cn('font-display text-[28px] leading-tight', className)}
      {...props}
    />
  )
}

export { Dialog, DialogTitle }