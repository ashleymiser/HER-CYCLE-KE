'use client'

import { useLanguage } from '../context/LanguageContext'

export default function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  const { t } = useLanguage()

  return (
    <div role="alert" className="fixed bottom-4 left-4 right-4 z-50 mx-auto flex max-w-md items-start gap-3 rounded-xl bg-[#9b1c1c] px-4 py-3 text-sm text-white shadow-lg">
      <p className="flex-1">{message}</p>
      <button type="button" onClick={onClose} aria-label={t('common.close')} className="text-lg leading-none">×</button>
    </div>
  )
}
