import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <div className="p-4">
      <div className="flex flex-col md:flex-row mb-4 items-center">
        <Skeleton className="h-10 w-full md:w-56 mr-0 md:mr-4 mb-2 md:mb-0" />
        <Skeleton className="h-10 w-full md:w-56 mb-2 md:mb-0" />
        <div className="flex-1 hidden md:block"></div>
        <div className="flex flex-wrap justify-between items-center w-full md:w-[600px] mb-2 mt-2 gap-2">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-8 w-full md:w-40" />
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <Skeleton className="w-full md:w-[600px] h-[700px] mb-4 md:mb-0 rounded-xl" />
        <Skeleton className="w-full md:w-[600px] h-[700px] rounded-xl" />
      </div>

      <div className="flex flex-col md:flex-row gap-4 mt-4">
        <Skeleton className="w-full md:w-[600px] h-[300px] mb-4 md:mb-0 rounded-xl" />
        <Skeleton className="w-full md:w-[600px] h-[300px] rounded-xl" />
      </div>
    </div>
  )
}
