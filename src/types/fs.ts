export interface FileEntry {
  name: string
  path: string
  is_dir: boolean
  size_bytes: number | null
  cached_size_bytes: number | null
  modified_at: number
  created_at: number
  extension: string | null
  is_hidden: boolean
  is_readonly: boolean
}

export interface FolderSizeResult {
  path: string
  total_bytes: number
  file_count: number
  dir_count: number
  duration_ms: number
  from_cache: boolean
}

export interface FolderSizeCache {
  path: string
  size_bytes: number
  file_count: number
  dir_count: number
  scanned_at: number
  is_complete: boolean
}

export interface DriveInfo {
  name: string
  mount_point: string
  total_bytes: number
  available_bytes: number
  used_bytes: number
  drive_type: string
}

export interface DiskInfo {
  total_bytes: number
  available_bytes: number
  used_bytes: number
  used_percent: number
}

export type SortField = 'name' | 'size' | 'modified' | 'type' | 'cached_size' | 'pct_dir'
export type SortDirection = 'asc' | 'desc'
export type ViewMode = 'details' | 'grid'

export interface Bookmark {
  id: number
  path: string
  label: string | null
  created_at: number
}
