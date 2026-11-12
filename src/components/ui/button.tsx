import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  [
    'group/btn relative inline-flex shrink-0 items-center justify-center gap-2 rounded-full',
    'whitespace-nowrap select-none',
    'transition-[transform,box-shadow,background-color,color,border-color]',
    'duration-[var(--dur-fast)] ease-[var(--ease-snap)]',
    'hover:-translate-y-0.5 hover:shadow-lift active:translate-y-0 active:shadow-none',
    'disabled:pointer-events-none disabled:opacity-40',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-4 [&_svg]:[stroke-width:1.75]',
    '[&_[data-arrow]]:transition-transform [&_[data-arrow]]:duration-[var(--dur-fast)]',
    'hover:[&_[data-arrow=right]]:translate-x-[3px] hover:[&_[data-arrow=down]]:translate-y-[3px]',
  ],
  {
    variants: {
      variant: {
        default: 'label-button bg-ink text-paper',
        outline:
          'label-button border border-line-strong bg-transparent text-ink hover:bg-cream',
        ghost: 'label-button text-ink hover:bg-cream hover:shadow-none',
        link: 'h-auto rounded-none p-0 font-sans text-[13px] text-blue-ink underline-offset-4 hover:translate-y-0 hover:bg-transparent hover:shadow-none hover:underline',
        danger:
          'label-button border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] text-danger hover:bg-[color-mix(in_srgb,var(--danger)_8%,transparent)]',
      },
      size: {
        sm: 'h-11 px-5',
        default: 'h-12 px-6',
        lg: 'h-14 px-7',
        icon: 'size-11 p-0',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  type = 'button',
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'button'
  return (
    <Comp
      data-slot="button"
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { Button, buttonVariants }