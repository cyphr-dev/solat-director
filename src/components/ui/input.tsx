import * as React from 'react'
import { cn } from '@/lib/utils'

export function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return <input type={type} data-slot="input" className={cn('min-h-12 w-full min-w-0 rounded-xl border border-input bg-background px-4 text-base outline-none placeholder:text-soft focus-visible:ring-[3px] focus-visible:ring-ring', className)} {...props} />
}
