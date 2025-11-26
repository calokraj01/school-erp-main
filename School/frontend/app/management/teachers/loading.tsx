import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <div className="p-4 md:p-6 bg-gray-900 text-white h-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 space-y-4 md:space-y-0">
        <Skeleton className="h-6 w-32 bg-gray-800" />
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-10 w-64 bg-gray-800" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-10 w-16 bg-gray-800" />
            <Skeleton className="h-10 w-20 bg-gray-800" />
            <Skeleton className="h-10 w-10 bg-gray-800" />
            <Skeleton className="h-10 w-32 bg-gray-800" />
          </div>
        </div>
      </div>

      <div className="border border-gray-700 rounded-md">
        <div className="bg-gray-800 p-3">
          <div className="grid grid-cols-9 gap-4">
            <Skeleton className="h-6 w-4 bg-gray-700" />
            <Skeleton className="h-6 w-full bg-gray-700" />
            <Skeleton className="h-6 w-full bg-gray-700" />
            <Skeleton className="h-6 w-full bg-gray-700" />
            <Skeleton className="h-6 w-full bg-gray-700" />
            <Skeleton className="h-6 w-full bg-gray-700" />
            <Skeleton className="h-6 w-full bg-gray-700" />
            <Skeleton className="h-6 w-full bg-gray-700" />
            <Skeleton className="h-6 w-full bg-gray-700" />
          </div>
        </div>

        {Array(8)
          .fill(0)
          .map((_, i) => (
            <div key={i} className={`p-3 border-t border-gray-700 ${i % 2 === 0 ? "bg-gray-900" : "bg-gray-800"}`}>
              <div className="grid grid-cols-9 gap-4">
                <Skeleton className="h-6 w-4 bg-gray-700" />
                <Skeleton className="h-6 w-full bg-gray-700" />
                <Skeleton className="h-6 w-full bg-gray-700" />
                <Skeleton className="h-6 w-full bg-gray-700" />
                <Skeleton className="h-6 w-full bg-gray-700" />
                <Skeleton className="h-6 w-full bg-gray-700" />
                <Skeleton className="h-6 w-full bg-gray-700" />
                <Skeleton className="h-6 w-full bg-gray-700" />
                <Skeleton className="h-6 w-full bg-gray-700" />
              </div>
            </div>
          ))}
      </div>
    </div>
  )
}
