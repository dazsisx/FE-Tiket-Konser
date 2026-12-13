interface LoadingSkeletonProps {
  type?: "card" | "table" | "text" | "stat";
  count?: number;
}

export default function LoadingSkeleton({ type = "text", count = 1 }: LoadingSkeletonProps) {
  if (type === "stat") {
    return (
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="animate-pulse rounded-xl border border-gray-200 bg-white p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="h-4 w-24 rounded bg-gray-200"></div>
                <div className="mt-2 h-8 w-32 rounded bg-gray-200"></div>
                <div className="mt-2 h-3 w-20 rounded bg-gray-200"></div>
              </div>
              <div className="h-12 w-12 rounded-xl bg-gray-200"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (type === "table") {
    return (
      <div className="animate-pulse rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-200 bg-gray-50 p-4">
          <div className="flex gap-4">
            <div className="h-4 w-32 rounded bg-gray-200"></div>
            <div className="h-4 w-32 rounded bg-gray-200"></div>
            <div className="h-4 w-32 rounded bg-gray-200"></div>
          </div>
        </div>
        <div className="divide-y divide-gray-200">
          {Array.from({ length: count }).map((_, i) => (
            <div key={i} className="p-4">
              <div className="flex gap-4">
                <div className="h-4 w-full rounded bg-gray-200"></div>
                <div className="h-4 w-full rounded bg-gray-200"></div>
                <div className="h-4 w-full rounded bg-gray-200"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === "card") {
    return (
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="animate-pulse rounded-xl border border-gray-200 bg-white p-6">
            <div className="h-32 w-full rounded-lg bg-gray-200"></div>
            <div className="mt-4 h-4 w-3/4 rounded bg-gray-200"></div>
            <div className="mt-2 h-3 w-1/2 rounded bg-gray-200"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-4 animate-pulse rounded bg-gray-200"></div>
      ))}
    </div>
  );
}
