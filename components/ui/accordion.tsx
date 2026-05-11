'use client'

/**
 * Lightweight accessible accordion — no Radix dependency.
 * WCAG 2.1 AA: aria-expanded, aria-controls, keyboard support.
 */

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AccordionItem {
  id: string
  question: string
  answer: string
}

export function Accordion({ items }: { items: AccordionItem[] }) {
  const [openId, setOpenId] = useState<string | null>(null)

  function toggle(id: string) {
    setOpenId((prev) => (prev === id ? null : id))
  }

  return (
    <div className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white">
      {items.map((item) => {
        const isOpen = openId === item.id
        return (
          <div key={item.id}>
            <button
              id={`accordion-trigger-${item.id}`}
              aria-expanded={isOpen}
              aria-controls={`accordion-panel-${item.id}`}
              onClick={() => toggle(item.id)}
              className="flex w-full items-start justify-between gap-4 px-6 py-5 text-left"
            >
              <span className="text-base font-medium text-gray-900">{item.question}</span>
              <ChevronDown
                className={cn(
                  'mt-0.5 h-5 w-5 flex-shrink-0 text-gray-400 transition-transform duration-200',
                  isOpen && 'rotate-180',
                )}
                aria-hidden="true"
              />
            </button>

            <div
              id={`accordion-panel-${item.id}`}
              role="region"
              aria-labelledby={`accordion-trigger-${item.id}`}
              hidden={!isOpen}
              className="px-6 pb-5 text-sm leading-relaxed text-gray-600"
            >
              {item.answer}
            </div>
          </div>
        )
      })}
    </div>
  )
}