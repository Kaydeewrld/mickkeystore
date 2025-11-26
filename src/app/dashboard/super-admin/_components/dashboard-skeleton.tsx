import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";

export function DashboardSkeleton() {
  return (
    <div className="space-y-8 font-nunito-sans">
      {/* Welcome Card Skeleton */}
      <Card className="relative overflow-hidden rounded-[32px] border-0 bg-gradient-to-br from-[#E866B7] via-[#D840A3] to-[#C72D8F] dark:from-[#C72D8F] dark:via-[#D840A3] dark:to-[#E866B7] px-8 py-10 sm:px-12 sm:py-12">
        <div className="relative z-10 flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div className="space-y-3">
            <Skeleton className="h-10 w-64 bg-white/20" />
            <Skeleton className="h-6 w-48 bg-white/20" />
            <Skeleton className="h-6 w-80 bg-white/20" />
          </div>
        </div>
      </Card>

      {/* Stats Cards Skeleton */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card
            key={index}
            className="rounded-2xl border-0 px-6 py-6 shadow-[0_6px_6px_rgba(0,0,0,0.10)] bg-card"
          >
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <Skeleton className="h-4 w-32 mb-3" />
                <Skeleton className="h-10 w-24" />
              </div>
              <Skeleton className="h-12 w-12 rounded-2xl" />
            </div>
          </Card>
        ))}
      </div>

      {/* Chart and Recent Activity Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart Skeleton */}
        <div className="lg:col-span-2 bg-card rounded-lg p-6 shadow-sm border border-border">
          <div className="flex items-center justify-between mb-6">
            <Skeleton className="h-6 w-32" />
            <div className="flex items-center space-x-2">
              <Skeleton className="h-9 w-20" />
              <Skeleton className="h-9 w-20" />
            </div>
          </div>
          <Skeleton className="h-64 w-full mb-4" />
          <div className="flex items-center justify-center space-x-6">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>

        {/* Recent Activities Skeleton */}
        <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
          <Skeleton className="h-6 w-32 mb-6" />
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="flex flex-col space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-3 w-24" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Most Used Apps Skeleton */}
      <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
        <Skeleton className="h-6 w-32 mb-6" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="text-center">
              <Skeleton className="h-[84px] w-[82px] rounded-full mx-auto mb-3" />
              <Skeleton className="h-4 w-20 mx-auto" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
