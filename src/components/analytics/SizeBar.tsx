interface SizeBarProps {
  value: number | null
  max: number
}

export function SizeBar({ value, max }: SizeBarProps) {
  if (value === null || value === 0 || max === 0) {
    return <div className="h-1.5 w-full rounded-full bg-explorer-border" />
  }

  const percent = Math.min((value / max) * 100, 100)

  const color =
    percent > 70
      ? 'bg-red-500'
      : percent > 40
        ? 'bg-amber-500'
        : 'bg-blue-500'

  return (
    <div className="h-1.5 w-full rounded-full bg-explorer-border overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-300 ${color}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}
