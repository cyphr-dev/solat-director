import * as React from 'react'
import { Command as CommandPrimitive } from 'cmdk'
import { SearchIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Command({ className, ...props }: React.ComponentProps<typeof CommandPrimitive>) {
  return <CommandPrimitive data-slot="command" className={cn('flex w-full flex-col overflow-hidden rounded-md', className)} {...props} />
}

export function CommandInput({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <div data-slot="command-input-wrapper" className="flex min-h-12 items-center gap-2 border-b border-input px-3">
      <SearchIcon className="size-5 shrink-0 opacity-70" />
      <CommandPrimitive.Input data-slot="command-input" className={cn('min-h-12 w-full bg-transparent text-base outline-none placeholder:text-soft', className)} {...props} />
    </div>
  )
}

export function CommandList({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.List>) {
  return <CommandPrimitive.List data-slot="command-list" className={cn('max-h-[min(20rem,calc(var(--radix-popover-content-available-height,100vh)-3.25rem))] scroll-py-1 overflow-x-hidden overflow-y-auto p-1', className)} {...props} />
}

export function CommandEmpty(props: React.ComponentProps<typeof CommandPrimitive.Empty>) {
  return <CommandPrimitive.Empty data-slot="command-empty" className="px-3 py-6 text-base" {...props} />
}

export function CommandItem({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Item>) {
  return <CommandPrimitive.Item data-slot="command-item" className={cn('flex min-h-11 cursor-pointer items-center gap-3 rounded-sm px-3 text-base outline-none data-[selected=true]:bg-foreground/15', className)} {...props} />
}
