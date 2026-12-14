// Skeleton matching the loaded page's shape: heading, three stat cards,
// two chart cards, two detail cards.
const StatisticsLoading = () => (
  <div className="max-w-7xl mx-auto">
    <div className="h-9 w-44 rounded bg-muted animate-pulse" />
    <div className="grid gap-4 mt-4 md:grid-cols-3">
      {[0, 1, 2].map((index) => (
        <div key={index} className="rounded-lg border bg-card p-6">
          <div className="h-4 w-24 rounded bg-muted animate-pulse" />
          <div className="mt-4 h-8 w-16 rounded bg-muted animate-pulse" />
        </div>
      ))}
    </div>
    <div className="grid gap-4 mt-4 md:grid-cols-2">
      {[0, 1].map((index) => (
        <div key={index} className="rounded-lg border bg-card p-6">
          <div className="h-5 w-40 rounded bg-muted animate-pulse" />
          <div className="mt-6 h-40 rounded bg-muted animate-pulse" />
        </div>
      ))}
    </div>
    <div className="grid gap-4 mt-4 md:grid-cols-2">
      {[0, 1].map((index) => (
        <div key={index} className="rounded-lg border bg-card p-6">
          <div className="h-5 w-40 rounded bg-muted animate-pulse" />
          <div className="mt-6 h-24 rounded bg-muted animate-pulse" />
        </div>
      ))}
    </div>
  </div>
);

export default StatisticsLoading;
