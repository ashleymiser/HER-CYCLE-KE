'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useLanguage } from '../context/LanguageContext'
import { useAuth } from '../context/AuthContext'
import { useAssessment } from '../context/AssessmentContext'
import Toast from '../components/Toast'
import { SUPPORT_CONTACT } from '../config/support'
import { normalizePhone } from '../utils/phone'
import { api } from '../services/api'
import { authErrorKey } from '../utils/authErrors'
import styles from '../styles/scrapbook.module.css'

export default function Login() {
  const { t } = useLanguage()
  const { saveAuth, logout } = useAuth()
  const { loadHistoricalAnswers } = useAssessment()
  const router = useRouter()

  const [contact, setContact] = useState('')
  const [pin, setPin] = useState('')
  const [help, setHelp] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    const cleanContact = contact.trim()

    if (!cleanContact || pin.length !== 6) {
      setError(t('login.validationError'))
      return
    }

    if (!normalizePhone(cleanContact)) {
      setError(t('login.invalidPhone'))
      return
    }

    setLoading(true)

    try {
      const data = await api.login({
        phoneNumber: cleanContact,
        pin,
      })

      if (!data?.user) {
        logout()
        setError(t('authErrors.invalidCredentials'))
        return
      }

      if (
        data.latestAssessment?.raw_questionnaire_data &&
        typeof loadHistoricalAnswers === 'function'
      ) {
        loadHistoricalAnswers(data.latestAssessment.raw_questionnaire_data)
      }

      saveAuth(data.user, data.latestAssessment)
      router.push('/home')
    } catch (err) {
      if (err.code === 'pin_not_set') {
        setHelp(t('login.pinNotSet', { contact: SUPPORT_CONTACT }))
        return
      }
      const key = authErrorKey(err, 'login')
      // Only drop an existing session when the credentials were rejected,
      // not when the network or server failed.
      if (key === 'authErrors.invalidCredentials') logout()
      setError(t(key))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main>
      <header className={styles.landingHeader}>
        <Link href="/landing" className={styles.logo}>
          Her<span>Cycle</span> Kenya
        </Link>
        <Link href="/landing" className={styles.backLink}>
          ← {t('login.back')}
        </Link>
      </header>

      <section className={styles.signupSection}>
        <form className={styles.journalPage} onSubmit={handleSubmit} autoComplete="off">
          <div className={styles.journalTape}></div>
          <p className={styles.journalEyebrow}>{t('login.eyebrow')}</p>
          <h1 className={styles.journalTitle}>{t('login.title')}</h1>
          <p className={styles.journalSub}>{t('login.sub')}</p>

          {error && (
            <div
              role="alert"
              style={{
                backgroundColor: '#fde8e8',
                color: '#9b1c1c',
                padding: '12px 16px',
                borderRadius: '8px',
                fontSize: '13px',
                marginBottom: '16px',
                border: '1px solid #f8b4b4',
                lineHeight: '1.4',
                fontWeight: '500',
              }}
            >
             {error}
            </div>
          )}

          {/* CONTACT FIELD */}
          <div className={styles.field}>
            <label htmlFor="hc-login-patient-contact">{t('login.contactLabel')}</label>
            <input
              id="hc-login-patient-contact"
              name="hc_custom_auth_field_tel"
              type="tel"
              autoComplete="tel"
              placeholder={t('login.contactPlaceholder')}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="pin">{t('login.pinLabel')}</label>
            <input
              id="pin"
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              disabled={loading}
              required
            />
          </div>

          <button
            type="button"
            className={`${styles.journalLink} mb-3 text-sm`}
            onClick={() => setHelp(t('login.forgotPinHelp', { contact: SUPPORT_CONTACT }))}
          >
            {t('login.forgotPin')}
          </button>

          <button type="submit" className={styles.journalSubmit} disabled={loading}>
            {loading ? (t('login.loading') || 'Please wait...') : t('login.submit')}
          </button>

          <p className={styles.journalNote}>
            {t('login.switchPrompt')}{' '}
            <Link href="/signup" className={styles.journalLink}>
              {t('login.switchAction')}
            </Link>
          </p>
        </form>
      </section>
      {help && <Toast message={help} onClose={() => setHelp(null)} />}
    </main>
  )
}
