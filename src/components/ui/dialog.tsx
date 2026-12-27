import * as React from 'react'
import { XIcon } from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { Skyline } from '@/components/Hall'
import { TODAY } from '@/lib/sky'
import { cn } from '@/lib/utils'

/** The browser's Back button closes an open dialog instead of leaving the page behind it. */
export function Dialog(props: React.ComponentProps<typeof DialogPrimitive.Root>) {
  const close = React.useRef(props.onOpenChange); close.current = props.onOpenChange
  React.useEffect(() => {
    let mine = false
    const id = setTimeout(() => { history.pushState({ ...history.state, dialog: true }, ''); mine = true })
    const back = () => { if (mine && !history.state?.dialog) { mine = false; close.current?.(false) } }
    addEventListener('popstate', back)
    return () => { clearTimeout(id); removeEventListener('popstate', back); if (mine) history.back() }
  }, [])
  return <DialogPrimitive.Root {...props} />
}

export function DialogContent({ className, children, closeLabel, ...props }: React.ComponentProps<typeof DialogPrimitive.Content> & { closeLabel: string }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay data-slot="dialog-overlay" className="fixed inset-0 z-50 isolate data-[state=open]:animate-in data-[state=open]:fade-in-0">
        <Skyline masjid={TODAY} size="left-1/2 w-[max(480px,70vw)] -translate-x-1/2" /><div className="absolute inset-0 bg-[#060a18]/70" />
      </DialogPrimitive.Overlay>
      <DialogPrimitive.Content data-slot="dialog-content" aria-describedby={undefined} className={cn('fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-24px)] w-[calc(100vw-24px)] max-w-[680px] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-auto rounded-[20px] border border-line bg-popover p-5 sm:p-7 text-popover-foreground outline-none', className)} {...props}>
        {children}
        <DialogPrimitive.Close data-slot="dialog-close" aria-label={closeLabel} className="absolute end-3 top-3 sm:end-5 sm:top-5 grid size-11 cursor-pointer place-content-center rounded-md outline-none hover:bg-foreground/15 focus-visible:ring-[3px] focus-visible:ring-ring"><XIcon className="size-6" /></DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

export function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title data-slot="dialog-title" className={cn('pe-12 font-title text-3xl leading-tight font-bold', className)} {...props} />
}
