import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <div className="flex flex-col h-full">
      {/* Filters */}
      <div className="flex gap-4 mb-4">
        <Skeleton className="h-10 w-40 bg-gray-700" />
        <Skeleton className="h-10 w-40 bg-gray-700" />
        <Skeleton className="h-10 w-[150px] bg-gray-700" />
      </div>

      <div className="flex gap-6 h-full">
        {/* Left Column */}
        <div className="flex flex-col flex-1">
          <Skeleton className="h-[650px] w-full bg-gray-700 mb-4" />
          <div className="flex gap-4 mb-4">
            <Skeleton className="h-10 w-40 bg-gray-700" />
            <Skeleton className="h-10 flex-1 bg-gray-700" />
          </div>
        </div>

        {/* Right Column */}
        <div className="flex flex-col w-[400px]">
          <Skeleton className="h-24 w-full bg-gray-700 mb-4" />
          <Skeleton className="h-24 w-full bg-gray-700 mb-4" />
          <Skeleton className="h-[400px] w-full bg-gray-700" />
        </div>
      </div>
    </div>
  )
}
