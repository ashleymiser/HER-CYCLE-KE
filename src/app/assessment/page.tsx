'use client'

import Guard from '@/components/Guard'
import Assessment from '@/views/Assessment'

export default function Page() {
  return <Guard auth><Assessment /></Guard>
}
