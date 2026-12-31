'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useLanguage } from '../context/LanguageContext'
import { useAuth } from '../context/AuthContext'
import { useAssessment } from '../context/AssessmentContext'
import { isValidName, normalizePhone } from '../utils/phone'
import { isPinFormat, isWeakPin } from '../utils/pin'
import { api } from '../services/api'
import { authErrorKey } from '../utils/authErrors'
import styles from '../styles/scrapbook.module.css'

export default function Signup() {
  const { t, language } = useLanguage()
  const { saveAuth } = useAuth()
  const { resetAnswers } = useAssessment()
  const router = useRouter()

  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [taken, setTaken] = useState(false)
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    const cleanName = name.trim()
    const cleanContact = contact.trim()

    if (!cleanName || !cleanContact) {
      setError(t('signup.validationError'))
      return
    }

    // Read the fields from the form so this does not depend on state names.
    const form = e.currentTarget
    if (!isValidName(form.querySelector<HTMLInputElement>('#name')!.value)) {
      setError(t('signup.invalidName'))
      return
    }
    if (!normalizePhone(form.querySelector<HTMLInputElement>('#contact')!.value)) {
      setError(t('signup.invalidPhone'))
      return
    }
    if (!isPinFormat(pin) || isWeakPin(pin)) {
      setError(t('signup.weakPin'))
      return
    }
    if (pin !== confirm) {
      setError(t('signup.pinMismatch'))
      return
    }

    setTaken(false)
    setLoading(true)

    try {
      const data = await api.register({
        fullName: cleanName,
        phoneNumber: cleanContact,
        pin,
        preferredLanguage: language || 'en',
      })

      if (typeof resetAnswers === 'function') {
        resetAnswers()
      }

      saveAuth(data.user)
      router.push('/home')
    } catch (err) {
      setTaken(err.status === 409)
      setError(t(authErrorKey(err, 'register')))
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
          ← {t('signup.back')}
        </Link>
      </header>

      <section className={styles.signupSection}>
        <form className={styles.journalPage} onSubmit={handleSubmit} autoComplete="on">
          <div className={styles.journalTape}></div>
          <p className={styles.journalEyebrow}>{t('signup.eyebrow')}</p>
          <h1 className={styles.journalTitle}>{t('signup.title')}</h1>
          <p className={styles.journalSub}>{t('signup.sub')}</p>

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

          <div className={styles.field}>
            <label htmlFor="name">{t('signup.nameLabel')}</label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder={t('signup.namePlaceholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="contact">{t('signup.contactLabel')}</label>
            <input
              id="contact"
              name="tel"
              type="tel"
              autoComplete="tel"
              placeholder={t('signup.contactPlaceholder')}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="new-pin">{t('signup.pinLabel')}</label>
            <input
              id="new-pin"
              type="password"
              inputMode="numeric"
              autoComplete="new-password"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              disabled={loading}
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="confirm-pin">{t('signup.confirmPinLabel')}</label>
            <input
              id="confirm-pin"
              type="password"
              inputMode="numeric"
              autoComplete="new-password"
              maxLength={6}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value.replace(/\D/g, ''))}
              disabled={loading}
              required
            />
          </div>

          {taken && (
            <Link href="/login" className={`${styles.journalLink} mb-3 block text-sm`}>
              {t('signup.goToLogin')}
            </Link>
          )}

          <button type="submit" className={styles.journalSubmit} disabled={loading}>
            {t('signup.submit')}
          </button>
        </form>
      </section>
    </main>
  )
}
