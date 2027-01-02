// shadcn/ui (new-york). Changed: larger text, a tighter and low layout for small displays, and the icon stands in a scalloped opening.
import * as React from 'react'
import { opening } from '@/components/Ornament'
import { cn } from '@/lib/utils'

function Empty({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className="[container-type:size] flex min-h-0 min-w-0 flex-1 flex-col"><div data-slot="empty" className={cn('flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center gap-5 p-2 text-center text-balance [@container(max-height:22rem)]:gap-3 [@container(max-height:22rem)]:p-0 short:wide:flex-row short:wide:gap-8', className)} {...props} /></div>
}
function EmptyHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="empty-header" className={cn('flex max-w-[32rem] min-w-0 flex-col items-center gap-2 [@container(max-height:22rem)]:gap-1', className)} {...props} />
}
const SHAPE = opening(32, 32, 0, 26, 72, 22)
function EmptyMedia({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div data-slot="empty-icon" aria-hidden="true" className={cn('relative mb-1 grid [@container(max-height:19.5rem)]:hidden h-[4.5rem] w-16 shrink-0 place-content-center pt-2.5 [@container(max-height:22rem)]:mb-0 [@container(max-height:22rem)]:h-9 [@container(max-height:22rem)]:w-8 [@container(max-height:22rem)]:pt-1 [&>svg:last-child]:relative [&>svg:last-child]:size-7 [@container(max-height:22rem)]:[&>svg:last-child]:size-4', className)} {...props}>
      <svg viewBox="0 0 64 72" className="absolute inset-0 size-full fill-foreground/10"><path d={SHAPE} /></svg>{children}
    </div>
  )
}
function EmptyTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="empty-title" className={cn('font-title text-xl/tight font-bold [@container(max-height:19.5rem)]:text-base/tight wrap-anywhere wide:text-2xl/tight', className)} {...props} />
}
function EmptyDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="empty-description" className={cn('leading-relaxed text-muted-foreground [@container(max-height:22rem)]:leading-snug [@container(max-height:19.5rem)]:text-xs/snug', className)} {...props} />
}
function EmptyContent({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="empty-content" className={cn('flex w-full max-w-sm min-w-0 flex-col gap-2', className)} {...props} />
}

export { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyContent, EmptyMedia }
