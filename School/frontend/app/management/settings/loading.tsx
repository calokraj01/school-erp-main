import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <div className="h-full bg-[#1a1a1a] overflow-hidden">
      <div className="h-full flex flex-col">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 h-full overflow-auto">
          {/* Settings Navigation */}
          <div className="md:col-span-1 bg-[#252525] rounded-lg overflow-hidden h-full">
            <div className="p-4 flex flex-col items-center border-b border-[#333]">
              <Skeleton className="h-24 w-24 rounded-full bg-gray-800 mb-4" />
              <Skeleton className="h-6 w-32 bg-gray-800 mb-2" />
              <Skeleton className="h-4 w-20 bg-gray-800 mb-4" />
              <Skeleton className="h-10 w-full bg-gray-800" />
            </div>
            <div className="p-2 space-y-2">
              <Skeleton className="h-12 w-full bg-gray-800" />
              <Skeleton className="h-12 w-full bg-gray-800" />
              <Skeleton className="h-12 w-full bg-gray-800" />
              <Skeleton className="h-12 w-full bg-gray-800" />
            </div>
          </div>

          {/* Settings Content */}
          <div className="md:col-span-3 bg-[#252525] rounded-lg overflow-hidden h-full overflow-y-auto">
            <div className="p-6">
              <Skeleton className="h-8 w-64 bg-gray-800 mb-6" />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  {Array(4)
                    .fill(0)
                    .map((_, i) => (
                      <div key={i} className="space-y-2">
                        <Skeleton className="h-5 w-32 bg-gray-800" />
                        <Skeleton className="h-10 w-full bg-gray-800" />
                      </div>
                    ))}
                </div>

                <div className="space-y-4">
                  {Array(3)
                    .fill(0)
                    .map((_, i) => (
                      <div key={i} className="space-y-2">
                        <Skeleton className="h-5 w-32 bg-gray-800" />
                        <Skeleton className="h-10 w-full bg-gray-800" />
                      </div>
                    ))}
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-32 bg-gray-800" />
                    <Skeleton className="h-32 w-full bg-gray-800" />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <Skeleton className="h-10 w-32 bg-gray-800" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
