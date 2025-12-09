import { Skeleton } from "@/components/ui/skeleton";

export function CustomerProfileSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header Skeleton */}
      <div className="mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-4">
          <Skeleton className="h-8 w-64 mb-2" />
          <Skeleton className="h-4 w-48 mt-4 lg:mt-0" />
        </div>
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
          <Skeleton className="h-10 w-full sm:flex-1 sm:max-w-md" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="xl:col-span-2 space-y-6">
          {/* Stats Cards Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>

          {/* Customer Details and Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Customer Profile */}
            <div className="bg-white p-6 rounded-lg shadow-sm">
              <Skeleton className="h-6 w-32 mb-4" />
              <Skeleton className="h-6 w-24 mb-4" />
              <div className="grid grid-cols-2 gap-4 mb-6">
                <Skeleton className="h-20" />
                <Skeleton className="h-20" />
              </div>
              <div className="border-t pt-4">
                <Skeleton className="h-5 w-16 mb-3" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </div>
              <div className="mt-6">
                <Skeleton className="h-5 w-20 mb-3" />
                <div className="flex flex-wrap gap-2">
                  <Skeleton className="h-6 w-24" />
                  <Skeleton className="h-6 w-16" />
                  <Skeleton className="h-6 w-20" />
                </div>
              </div>
              <div className="mt-6 flex gap-3">
                <Skeleton className="h-10 flex-1" />
                <Skeleton className="h-10 flex-1" />
              </div>
            </div>

            {/* Purchase Chart */}
            <div className="space-y-2">
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <Skeleton className="h-8 w-32 mb-4" />
                <Skeleton className="h-48 mb-4" />
                <Skeleton className="h-4 w-full mb-4" />
                <Skeleton className="h-4 w-48 mx-auto" />
              </div>
              <div className="bg-yellow-100 p-6 rounded-lg shadow-sm">
                <Skeleton className="h-6 w-40 mb-4" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-full mb-4" />
                <Skeleton className="h-2 w-full" />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Activity Timeline */}
        <div className="bg-white p-6 rounded-lg shadow-sm">
          <Skeleton className="h-6 w-48 mb-4" />
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="w-2 h-2 rounded-full mt-2" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-32 mb-2" />
                  <Skeleton className="h-3 w-full mb-2" />
                  <Skeleton className="h-4 w-24" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
