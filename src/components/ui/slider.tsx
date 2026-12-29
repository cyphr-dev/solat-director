import * as React from 'react'
import { Slider as SliderPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

export function Slider({ className, 'aria-label': label, ...props }: React.ComponentProps<typeof SliderPrimitive.Root>) {
  return (
    <SliderPrimitive.Root data-slot="slider" className={cn('relative flex h-11 w-full touch-none items-center select-none', className)} {...props}>
      <SliderPrimitive.Track data-slot="slider-track" className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-foreground/30"><SliderPrimitive.Range data-slot="slider-range" className="absolute h-full bg-primary" /></SliderPrimitive.Track>
      <SliderPrimitive.Thumb data-slot="slider-thumb" aria-label={label} className="relative block size-6 shrink-0 before:absolute before:-inset-3 cursor-pointer rounded-full border-2 border-foreground bg-primary outline-none focus-visible:ring-[3px] focus-visible:ring-ring" />
    </SliderPrimitive.Root>
  )
}
