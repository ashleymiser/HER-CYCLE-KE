'use client'

import { useEffect } from 'react'
import ErrorPage from '@/components/ErrorPage'
import { useLanguage } from '@/context/LanguageContext'

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  const { t } = useLanguage()

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <ErrorPage
      title={t('errors.title')}
      body={t('errors.body')}
      homeLabel={t('errors.home')}
      retryLabel={t('errors.retry')}
      onRetry={reset}
    />
  )
}
