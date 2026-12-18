export default function DashboardLoading() {
  return (
    <div className="space-y-4 animate-pulse">
      {/* Compact Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="h-7 w-48 max-w-full bg-ink/10 rounded-full" />
            <div className="h-5 w-16 bg-ink/[0.07] rounded-full" />
          </div>
          <div className="h-3.5 w-64 max-w-full bg-ink/[0.07] rounded-full" />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="h-9 w-24 bg-ink/[0.07] rounded-full" />
          <div className="h-9 w-28 bg-ink/10 rounded-full" />
        </div>
      </div>

      {/* KPI Strip Skeleton */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="liquid-card p-4 h-20 flex flex-col justify-between">
          <div className="h-3 w-16 bg-ink/[0.08] rounded-full" />
          <div className="h-6 w-12 bg-ink/12 rounded-full" />
        </div>
        <div className="liquid-card p-4 h-20 flex flex-col justify-between">
          <div className="h-3 w-16 bg-ink/[0.08] rounded-full" />
          <div className="h-6 w-12 bg-ink/12 rounded-full" />
        </div>
        <div className="liquid-card p-4 h-20 flex flex-col justify-between">
          <div className="h-3 w-16 bg-ink/[0.08] rounded-full" />
          <div className="h-6 w-12 bg-ink/12 rounded-full" />
        </div>
      </div>

      {/* 12-Col Bento Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 liquid-card p-4 sm:p-5 space-y-3">
          <div className="h-4 w-36 bg-ink/10 rounded-full" />
          <div className="h-14 bg-ink/[0.05] rounded-2xl" />
          <div className="h-14 bg-ink/[0.05] rounded-2xl" />
          <div className="h-14 bg-ink/[0.05] rounded-2xl" />
        </div>
        <div className="lg:col-span-4 liquid-card p-4 sm:p-5 space-y-3">
          <div className="h-4 w-28 bg-ink/10 rounded-full" />
          <div className="h-24 bg-ink/[0.05] rounded-2xl" />
          <div className="h-12 bg-ink/[0.05] rounded-2xl" />
        </div>
      </div>
    </div>
  );
}