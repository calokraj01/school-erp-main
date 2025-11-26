import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <main className="flex-1 flex h-[calc(100vh-60px)]">
        <div className="flex h-full w-full">
          {/* Left panel - contacts */}
          <div className="w-1/3 border-r border-[#333] flex flex-col h-full bg-[#252525]">
            <div className="border-b border-[#333] p-3">
              <Skeleton className="h-10 w-full mb-3 bg-gray-800" />
              <Skeleton className="h-10 w-full bg-gray-800" />
            </div>
            <div className="p-2">
              <Skeleton className="h-10 w-full bg-gray-800" />
            </div>
            <div className="flex-1 p-2 space-y-2">
              {Array(7)
                .fill(0)
                .map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full bg-gray-800" />
                ))}
            </div>
            <div className="p-3 border-t border-[#333] flex justify-between">
              <Skeleton className="h-10 w-10 rounded-full bg-gray-800" />
              <Skeleton className="h-10 w-10 rounded-full bg-gray-800" />
            </div>
          </div>

          {/* Right panel - chat area */}
          <div className="w-2/3 flex flex-col h-full bg-[#1a1a1a]">
            <div className="p-3 border-b border-[#333] flex justify-between items-center bg-[#252525]">
              <div className="flex items-center">
                <Skeleton className="h-10 w-10 rounded-full bg-gray-800 mr-3" />
                <div>
                  <Skeleton className="h-5 w-32 bg-gray-800 mb-1" />
                  <Skeleton className="h-4 w-20 bg-gray-800" />
                </div>
              </div>
              <div className="flex gap-2">
                <Skeleton className="h-10 w-10 rounded-full bg-gray-800" />
                <Skeleton className="h-10 w-10 rounded-full bg-gray-800" />
                <Skeleton className="h-10 w-10 rounded-full bg-gray-800" />
              </div>
            </div>

            <div className="flex-1 p-4 space-y-4">
              {Array(5)
                .fill(0)
                .map((_, i) => (
                  <div key={i} className={`flex ${i % 2 === 0 ? "justify-start" : "justify-end"}`}>
                    {i % 2 === 0 && <Skeleton className="h-8 w-8 rounded-full bg-gray-800 mr-2 mt-1" />}
                    <Skeleton className={`h-20 ${i % 2 === 0 ? "w-[60%]" : "w-[40%]"} rounded-lg bg-gray-800`} />
                  </div>
                ))}
            </div>

            <div className="p-3 border-t border-[#333] bg-[#252525]">
              <div className="flex items-center gap-2">
                <Skeleton className="h-10 w-10 rounded-full bg-gray-800" />
                <Skeleton className="h-10 w-10 rounded-full bg-gray-800" />
                <Skeleton className="h-10 flex-1 bg-gray-800" />
                <Skeleton className="h-10 w-10 rounded-full bg-gray-800" />
                <Skeleton className="h-10 w-10 rounded-full bg-gray-800" />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
