import * as React from 'react'
import { ChevronDownIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <div data-slot="native-select-wrapper" className="relative w-full">
      <select data-slot="native-select" className={cn('min-h-11 w-full cursor-pointer appearance-none rounded-md border border-input bg-transparent ps-3 pe-10 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-ring [&>option]:bg-black [&>option]:text-white', className)} {...props} />
      <ChevronDownIcon className="pointer-events-none absolute end-3 top-1/2 size-5 -translate-y-1/2" aria-hidden="true" />
    </div>
  )
}
