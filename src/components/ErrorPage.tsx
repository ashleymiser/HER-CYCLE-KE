import Link from 'next/link'

type Props = { title: string; body: string; homeLabel: string; retryLabel?: string; onRetry?: () => void }

export default function ErrorPage({ title, body, homeLabel, retryLabel, onRetry }: Props) {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="font-display text-3xl text-plum">{title}</h1>
      <p className="max-w-sm text-plum-light">{body}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="rounded-full bg-rust px-6 py-3 font-medium text-cream">
          {retryLabel}
        </button>
      )}
      <Link href="/" className="text-rust underline">{homeLabel}</Link>
    </main>
  )
}
