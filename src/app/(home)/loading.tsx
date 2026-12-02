// Instant skeleton while a directory page renders on the server.
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="progress-bar" aria-hidden="true" />
      <section className="border-b border-line/60 bg-white">
        <div className="mx-auto max-w-6xl px-4 pt-14 pb-10 sm:px-6">
          <div className="shimmer h-6 w-56 rounded-full" />
          <div className="shimmer mt-6 h-12 w-full max-w-xl rounded-xl" />
          <div className="shimmer mt-3 h-12 w-2/3 max-w-md rounded-xl" />
          <div className="shimmer mt-8 h-14 w-full max-w-3xl rounded-2xl" />
        </div>
      </section>
      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="card p-5">
            <div className="flex items-center gap-3.5">
              <div className="shimmer h-14 w-14 rounded-2xl" />
              <div className="flex-1 space-y-2">
                <div className="shimmer h-4 w-2/3 rounded" />
                <div className="shimmer h-3 w-1/2 rounded" />
              </div>
            </div>
            <div className="shimmer mt-5 h-3 w-full rounded" />
            <div className="shimmer mt-2 h-3 w-4/5 rounded" />
            <div className="mt-4 flex gap-1.5">
              <div className="shimmer h-6 w-16 rounded-full" />
              <div className="shimmer h-6 w-20 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
