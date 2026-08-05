const SkeletonCard = () => (
  <div className="mb-3 animate-pulse rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
    <div className="mb-2 h-4 w-16 rounded-full bg-slate-200 dark:bg-slate-700" />
    <div className="mb-2 h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
    <div className="mb-3 h-3 w-1/2 rounded bg-slate-100 dark:bg-slate-700" />
    <div className="flex items-center justify-between">
      <div className="h-3 w-20 rounded bg-slate-100 dark:bg-slate-700" />
      <div className="h-6 w-24 rounded bg-slate-100 dark:bg-slate-700" />
    </div>
  </div>
);

const SkeletonColumn = () => (
  <div className="rounded-2xl bg-slate-100 p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800/50 dark:ring-slate-700">
    <div className="mb-4 flex items-center justify-between">
      <div className="h-3 w-20 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
      <div className="h-5 w-6 animate-pulse rounded-full bg-slate-200 dark:bg-slate-700" />
    </div>
    <SkeletonCard />
    <SkeletonCard />
  </div>
);

const DashboardSkeleton = () => (
  <div className="min-h-screen bg-sky-700 p-4 dark:bg-slate-900 sm:p-6">
    <div className="mx-auto max-w-7xl">
      <div className="mb-6 animate-pulse rounded-3xl bg-white/12 p-5 shadow-lg backdrop-blur-sm">
        <div className="h-3 w-12 rounded bg-white/20" />
        <div className="mt-3 h-8 w-40 rounded bg-white/20" />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SkeletonColumn />
        <SkeletonColumn />
        <SkeletonColumn />
      </div>
    </div>
  </div>
);

export default DashboardSkeleton;
