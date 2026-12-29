import * as React from 'react'
import { ChevronDownIcon } from 'lucide-react'
import { Accordion as AccordionPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

export function Accordion(props: React.ComponentProps<typeof AccordionPrimitive.Root>) {
  return <AccordionPrimitive.Root data-slot="accordion" {...props} />
}
export function AccordionItem({ className, ...props }: React.ComponentProps<typeof AccordionPrimitive.Item>) {
  return <AccordionPrimitive.Item data-slot="accordion-item" className={cn('overflow-hidden rounded-2xl border border-line bg-card', className)} {...props} />
}
export function AccordionTrigger({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Trigger>) {
  return (
    <AccordionPrimitive.Header asChild><h2 className="m-0 flex tracking-normal">
      <AccordionPrimitive.Trigger data-slot="accordion-trigger" className={cn('flex min-w-0 flex-1 cursor-pointer items-center gap-3 px-3.5 text-start outline-none hover:bg-foreground/6 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset [&[data-state=open]>svg:last-child]:rotate-180', className)} {...props}>
        {children}<ChevronDownIcon aria-hidden="true" className="size-5 shrink-0 text-soft transition-transform" />
      </AccordionPrimitive.Trigger>
    </h2></AccordionPrimitive.Header>
  )
}
export function AccordionContent({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Content>) {
  return <AccordionPrimitive.Content data-slot="accordion-content" className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down" {...props}><div className={className}>{children}</div></AccordionPrimitive.Content>
}
