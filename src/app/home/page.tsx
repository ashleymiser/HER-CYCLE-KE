'use client'

import Guard from '@/components/Guard'
import Home from '@/views/Home'

export default function Page() {
  return <Guard auth><Home /></Guard>
}
