import * as React from 'react'
import { cn } from '@/lib/utils'

export function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return <input type={type} data-slot="input" className={cn('min-h-12 w-full min-w-0 rounded-md border-2 border-input bg-black/40 px-3 text-base outline-none placeholder:text-white/60 focus-visible:ring-[3px] focus-visible:ring-ring', className)} {...props} />
}
