import * as React from 'react'
import { ToggleGroup as ToggleGroupPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

export function ToggleGroup({ className, ...props }: React.ComponentProps<typeof ToggleGroupPrimitive.Root>) {
  return <ToggleGroupPrimitive.Root data-slot="toggle-group" className={cn('flex flex-wrap gap-2', className)} {...props} />
}

export function ToggleGroupItem({ className, ...props }: React.ComponentProps<typeof ToggleGroupPrimitive.Item>) {
  return <ToggleGroupPrimitive.Item data-slot="toggle-group-item" className={cn('min-h-11 min-w-11 cursor-pointer rounded-[10px] border border-line wrap-anywhere bg-(--chip,var(--card)) px-3.5 text-base text-foreground transition-colors outline-none hover:border-soft focus-visible:ring-[3px] focus-visible:ring-ring data-[state=on]:bg-secondary data-[state=on]:font-bold data-[state=on]:text-secondary-foreground', className)} {...props} />
}
