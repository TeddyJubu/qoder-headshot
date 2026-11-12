import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from 'lucide-react'
import { Toaster as Sonner, type ToasterProps } from 'sonner'

const icon = 'size-4 shrink-0 [stroke-width:1.75]'

function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      position="bottom-center"
      icons={{
        success: <CircleCheckIcon className={icon} />,
        info: <InfoIcon className={`${icon} text-blue-ink`} />,
        warning: <TriangleAlertIcon className={icon} />,
        error: <OctagonXIcon className={`${icon} text-danger`} />,
        loading: <Loader2Icon className={`${icon} animate-spin`} />,
      }}
      style={
        {
          '--normal-bg': 'var(--paper)',
          '--normal-text': 'var(--ink)',
          '--normal-border': 'var(--line)',
          '--border-radius': '14px',
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: 'font-sans shadow-paper',
          title: 'text-[13px] font-medium',
          description: 'text-[12px] text-ink-muted',
          actionButton: 'bg-ink text-paper font-sans text-[12px] rounded-full',
          cancelButton: 'bg-cream text-ink font-sans text-[12px] rounded-full',
        },
      }}
      {...props}
    />
  )
}

export { Toaster }