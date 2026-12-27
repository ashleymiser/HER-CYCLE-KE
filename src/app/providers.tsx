'use client'

import { useSyncExternalStore, type ReactNode } from 'react'
import { LanguageProvider } from '@/context/LanguageContext'
import { AuthProvider } from '@/context/AuthContext'
import { AssessmentProvider } from '@/context/AssessmentContext'
import Spinner from '@/components/Spinner'

const subscribe = () => () => {}

// The contexts read localStorage, so render them in the browser only.
export default function Providers({ children }: { children: ReactNode }) {
  const isClient = useSyncExternalStore(subscribe, () => true, () => false)
  if (!isClient) return <Spinner />

  return (
    <LanguageProvider>
      <AuthProvider>
        <AssessmentProvider>{children}</AssessmentProvider>
      </AuthProvider>
    </LanguageProvider>
  )
}
