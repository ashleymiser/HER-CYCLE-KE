'use client'

import { useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { useLanguage } from '@/context/LanguageContext'
import { useAuth } from '@/context/AuthContext'
import Spinner from './Spinner'

export default function Guard({ auth = false, children }: { auth?: boolean; children: ReactNode }) {
  const { language } = useLanguage()
  const { isAuthenticated, loading } = useAuth()
  const router = useRouter()
  const target = !language ? '/' : auth && !loading && !isAuthenticated ? '/login' : null

  useEffect(() => {
    if (target) router.replace(target)
  }, [target, router])

  if (target || (auth && loading)) return <Spinner />
  return <>{children}</>
}
