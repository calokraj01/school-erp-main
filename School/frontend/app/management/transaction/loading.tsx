import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <div className="p-4 h-full">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-full">
        {/* Expenditure Section */}
        <div className="bg-[#0f2a28] border border-gray-700 rounded-md h-full overflow-auto">
          <div className="w-full grid grid-cols-2 bg-[#0f2a28] rounded-none sticky top-0 z-10">
            <Skeleton className="h-10 w-full bg-gray-800" />
            <Skeleton className="h-10 w-full bg-gray-800" />
          </div>

          <div className="p-3 flex justify-between items-center">
            <Skeleton className="h-7 w-32 bg-gray-800" />
            <Skeleton className="h-7 w-32 bg-gray-800" />
          </div>

          <div className="bg-[#a8d8f0] p-3">
            <div className="mb-3">
              <Skeleton className="h-4 w-32 bg-gray-800 mb-1" />
              <div className="flex gap-2 mb-2">
                <Skeleton className="h-7 flex-1 bg-gray-800" />
                <Skeleton className="h-7 w-24 bg-gray-800" />
              </div>
              <div className="flex gap-2">
                <Skeleton className="h-7 flex-1 bg-gray-800" />
                <Skeleton className="h-7 w-24 bg-gray-800" />
                <Skeleton className="h-6 w-6 rounded-full bg-gray-800" />
              </div>
            </div>

            <div className="flex justify-center gap-3">
              <Skeleton className="h-7 w-20 bg-gray-800" />
              <Skeleton className="h-7 w-20 bg-gray-800" />
            </div>
          </div>

          <div className="p-3">
            <Skeleton className="h-4 w-40 bg-gray-800 mb-1" />
            <div className="space-y-1">
              {[1, 2, 3].map((item) => (
                <Skeleton key={item} className="h-8 w-full bg-gray-800" />
              ))}
            </div>
          </div>

          <div className="px-3 pb-3">
            <div className="flex gap-3 mb-3">
              <Skeleton className="h-7 w-28 bg-gray-800 mb-2" />
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <Skeleton className="h-20 w-full bg-gray-800" />
              <Skeleton className="h-20 w-full bg-gray-800" />
            </div>

            <div className="grid grid-cols-3 gap-2">
              {Array(9)
                .fill(0)
                .map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full bg-gray-800" />
                ))}
            </div>
          </div>
        </div>

        {/* History Section */}
        <div className="bg-[#0f2a28] border border-gray-700 rounded-md h-full overflow-hidden flex flex-col">
          <Skeleton className="h-10 w-full bg-gray-800" />

          <div className="p-3 flex flex-col flex-1">
            <div className="flex justify-between items-center mb-3">
              <Skeleton className="h-7 w-28 bg-gray-800" />
              <Skeleton className="h-7 w-32 bg-gray-800" />
            </div>

            <div className="flex items-center gap-3 mb-3">
              <Skeleton className="h-5 w-16 bg-gray-800" />
              <Skeleton className="h-5 w-24 bg-gray-800" />
              <Skeleton className="h-5 w-20 bg-gray-800" />
            </div>

            <Skeleton className="flex-1 w-full bg-gray-800" />
          </div>
        </div>
      </div>
    </div>
  )
}
