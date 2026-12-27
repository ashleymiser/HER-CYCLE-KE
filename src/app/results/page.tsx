'use client'

import Guard from '@/components/Guard'
import Results from '@/views/Results'

export default function Page() {
  return <Guard auth><Results /></Guard>
}
