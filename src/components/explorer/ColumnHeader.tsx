import { ChevronDown, ChevronUp } from 'lucide-react'
import { useExplorerStore } from '@/stores/explorerStore'
import type { SortField } from '@/types/fs'

interface ColumnHeaderProps {
  field: SortField
  label: string
  className?: string
}

export function ColumnHeader({ field, label, className = '' }: ColumnHeaderProps) {
  const { sortField, sortDirection, setSortField, toggleSortDirection } = useExplorerStore()
  const active = sortField === field

  function handleClick() {
    if (active) {
      toggleSortDirection()
    } else {
      setSortField(field)
    }
  }

  return (
    <button
      onClick={handleClick}
      className={`flex items-center gap-1 text-xs font-medium uppercase tracking-wide select-none
        ${active ? 'text-explorer-accent' : 'text-explorer-muted hover:text-explorer-text'}
        transition-colors ${className}`}
    >
      {label}
      {active && (
        sortDirection === 'asc' ? (
          <ChevronUp size={12} />
        ) : (
          <ChevronDown size={12} />
        )
      )}
    </button>
  )
}
