'use client'

import ErrorPage from '@/components/ErrorPage'
import { useLanguage } from '@/context/LanguageContext'

export default function NotFound() {
  const { t } = useLanguage()
  return <ErrorPage title={t('errors.notFoundTitle')} body={t('errors.notFoundBody')} homeLabel={t('errors.home')} />
}
