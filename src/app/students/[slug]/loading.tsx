// Instant skeleton while a profile page renders on the server.
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading profile">
      <div className="progress-bar" aria-hidden="true" />
      <div className="h-44 bg-gradient-to-br from-deep via-spark to-lilac opacity-80 sm:h-52" />
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="relative -mt-20 rounded-3xl border border-line bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row">
            <div className="shimmer -mt-14 h-24 w-24 rounded-[22px] sm:-mt-16" />
            <div className="flex-1 space-y-3">
              <div className="shimmer h-5 w-40 rounded-full" />
              <div className="shimmer h-9 w-2/3 rounded-lg" />
              <div className="shimmer h-4 w-full rounded" />
              <div className="shimmer h-4 w-3/4 rounded" />
            </div>
          </div>
          <div className="shimmer mt-7 h-16 rounded-2xl" />
        </div>
        <div className="mt-10 space-y-4">
          <div className="shimmer h-5 w-24 rounded" />
          <div className="shimmer h-24 rounded-2xl" />
          <div className="shimmer h-40 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
