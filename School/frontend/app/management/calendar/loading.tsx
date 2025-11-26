export default function Loading() {
  return (
    <div className="h-[calc(100vh-5rem)] p-4 bg-gray-950 flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
    </div>
  )
}
