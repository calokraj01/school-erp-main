"use client"

interface BarChartProps {
  data: {
    label: string
    value: number
    total: number
  }
}

export function BarChart({ data }: BarChartProps) {
  const percentage = Math.round((data.value / data.total) * 100)

  return (
    <div className="flex flex-col items-center">
      <div className="w-full text-center">
        <span className="text-[8px] text-white">{percentage}%</span>
      </div>
      <div className="relative w-full h-24 bg-gray-800 flex flex-col items-center justify-end">
        <div className="w-full bg-gray-300" style={{ height: `${percentage}%` }}></div>
      </div>
      <div className="text-[8px] text-white mt-1 text-center">{data.label}</div>
    </div>
  )
}
