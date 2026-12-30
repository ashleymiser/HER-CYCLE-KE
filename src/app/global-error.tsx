'use client'

// Replaces the whole layout, so it cannot use the language context or app styles.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'sans-serif', textAlign: 'center', padding: '4rem 1.5rem', color: '#3D2645' }}>
        <main>
          <h1>Something went wrong</h1>
          <p lang="sw">Hitilafu imetokea</p>
          <button type="button" onClick={reset} style={{ padding: '0.75rem 1.5rem' }}>
            Try again / <span lang="sw">Jaribu tena</span>
          </button>
        </main>
      </body>
    </html>
  )
}
