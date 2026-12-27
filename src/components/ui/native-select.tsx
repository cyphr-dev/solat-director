import * as React from 'react'
import { ChevronDownIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <div data-slot="native-select-wrapper" className="relative w-full">
      <select data-slot="native-select" className={cn('min-h-12 w-full cursor-pointer appearance-none rounded-xl border border-input bg-background ps-3 pe-10 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-ring [&>option]:bg-background [&>option]:text-foreground', className)} {...props} />
      <ChevronDownIcon className="pointer-events-none absolute end-3 top-1/2 size-5 -translate-y-1/2" aria-hidden="true" />
    </div>
  )
}
