import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'

/** What stands where a list has nothing in it yet, or a search finds nothing. Without a `title`, the first sentence of the text is the title. */
export function Nothing({ icon: I, title, text, children }: { icon: LucideIcon; title?: string; text: string; children?: ReactNode }) {
  const [, first, rest] = title ? [] : text.match(/^(.+?[.。۔।])\s*(.*)$/su) ?? [, text]
  return (
    <Empty role={title ? undefined : 'status'}>
      <EmptyHeader>
        <EmptyMedia><I /></EmptyMedia>
        <EmptyTitle>{title ?? first!.replace(/[.。۔।]$/u, '')}</EmptyTitle>{(title ? text : rest) && <EmptyDescription>{title ? text : rest}</EmptyDescription>}
      </EmptyHeader>
      {children && <EmptyContent>{children}</EmptyContent>}
    </Empty>
  )
}
