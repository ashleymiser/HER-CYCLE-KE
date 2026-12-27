export default function Spinner() {
  return (
    <div className="min-h-screen bg-sand flex items-center justify-center" role="status" aria-label="Loading">
      <span className="w-6 h-6 rounded-full border-2 border-plum-light border-t-transparent animate-spin" />
    </div>
  )
}
