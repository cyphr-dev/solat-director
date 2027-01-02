import * as React from 'react'
import { XIcon } from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { useBackCloses } from '@/lib/back'
import { cn } from '@/lib/utils'

const Staying = React.createContext(true)
/** Keeps a dialog that has just been taken away on the page until its closing animation is over: `<Leave>{show && <SomeDialog />}</Leave>` */
export function Leave({ children }: { children: React.ReactNode }) {
  const on = !!children, last = React.useRef<React.ReactNode>(null), round = React.useRef(0), was = React.useRef(false)
  const [gone, setGone] = React.useState(true)
  if (on) { if (!was.current) round.current++; last.current = children }
  was.current = on
  React.useEffect(() => { if (on) { setGone(false); return } const id = setTimeout(() => { last.current = null; setGone(true) }, 260); return () => clearTimeout(id) }, [on])
  return <Staying.Provider value={on}><React.Fragment key={round.current}>{on ? children : gone ? null : last.current}</React.Fragment></Staying.Provider>
}

/** The browser's Back button closes an open dialog instead of leaving the page behind it. */
export function Dialog({ open: asked = true, ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  const open = React.useContext(Staying) && asked
  useBackCloses(open, () => props.onOpenChange?.(false))
  return <DialogPrimitive.Root open={open} {...props} />
}

/** Where dialogs are put: on the page, or inside the solat screen, so that they turn with it. */
export const DialogPlace = React.createContext<{ in: HTMLElement | null; turned: boolean }>({ in: null, turned: false })

const MOVE = 'duration-200 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0'
/** The look of every dialog, also used by the menu of the solat screen, which is placed inside its turned screen. */
export const dialogBox = cn('rounded-lg border bg-popover text-popover-foreground shadow-lg outline-none data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95', MOVE)

export function DialogOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return <DialogPrimitive.Overlay data-slot="dialog-overlay" className={cn('fixed inset-0 z-50 bg-black/50', MOVE, className)} {...props} />
}
export function DialogClose({ className, label }: { className?: string; label: string }) {
  return <DialogPrimitive.Close data-slot="dialog-close" aria-label={label} title={label} className={cn('absolute end-2.5 top-2.5 grid size-11 cursor-pointer place-content-center rounded-md opacity-80 transition-opacity outline-none hover:bg-foreground/10 hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-[3px] focus-visible:ring-ring', className)}><XIcon className="size-5" /></DialogPrimitive.Close>
}

/** `described`: it holds a DialogDescription, which screen readers read out as it opens. */
export function DialogContent({ className, children, closeLabel, described, ...props }: React.ComponentProps<typeof DialogPrimitive.Content> & { closeLabel: string; described?: boolean }) {
  const place = React.useContext(DialogPlace), opener = React.useRef(document.activeElement as HTMLElement | null)
  return (
    <DialogPrimitive.Portal container={place.in}>
      <DialogOverlay />
      <DialogPrimitive.Content data-slot="dialog-content" {...(described ? {} : { 'aria-describedby': undefined })} onCloseAutoFocus={() => { if (opener.current?.isConnected) opener.current.focus({ preventScroll: true }) }}
        className={cn(dialogBox, 'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(var(--dh)-24px)] w-[calc(var(--dw)-24px)] max-w-[42rem] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-auto p-4 max-wide:max-tall:max-h-[calc(var(--dh)-12px)] max-wide:max-tall:gap-2 max-wide:max-tall:p-3 short:gap-2 tall:max-h-[calc(var(--dh)*.84)] tall:p-6 wide:tall:max-h-[calc(var(--dh)*.78)]', className)} {...props}>
        {children}
        <DialogClose label={closeLabel} />
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

export function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="dialog-header" className={cn('flex shrink-0 flex-col gap-2 text-start', className)} {...props} />
}
export function DialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="dialog-footer" className={cn('flex shrink-0 flex-col-reverse gap-2 wide:flex-row wide:justify-end short:flex-row short:justify-end', className)} {...props} />
}
export function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title data-slot="dialog-title" className={cn('hyphens-auto pe-10 wrap-anywhere text-lg leading-tight font-semibold max-wide:max-tall:text-base', className)} {...props} />
}
export function DialogDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description data-slot="dialog-description" className={cn('text-sm leading-normal text-muted-foreground', className)} {...props} />
}
