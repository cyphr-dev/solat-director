import * as React from 'react'
import { Switch as SwitchPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

export function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root data-slot="switch" className={cn('inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border border-soft bg-foreground/10 p-[3px] transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring data-[state=checked]:border-primary-edge data-[state=checked]:bg-primary', className)} {...props}>
      <SwitchPrimitive.Thumb data-slot="switch-thumb" className="block aspect-square h-full rounded-full bg-soft transition-transform data-[state=checked]:translate-x-5 data-[state=checked]:bg-primary-foreground rtl:data-[state=checked]:-translate-x-5" />
    </SwitchPrimitive.Root>
  )
}
