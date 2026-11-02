import { invoke } from '@tauri-apps/api/core'
import type {
  Bookmark,
  DiskInfo,
  DriveInfo,
  FileEntry,
  FolderSizeCache,
  FolderSizeResult,
} from '@/types/fs'

export const tauriApi = {
  listDirectory: (path: string) =>
    invoke<FileEntry[]>('list_directory', { path }),

  getFileInfo: (path: string) =>
    invoke<FileEntry>('get_file_info', { path }),

  listDrives: () =>
    invoke<DriveInfo[]>('list_drives'),

  getDiskInfo: (drive: string) =>
    invoke<DiskInfo>('get_disk_info', { drive }),

  scanFolderSize: (path: string) =>
    invoke<FolderSizeResult>('scan_folder_size', { path }),

  getCachedSize: (path: string) =>
    invoke<FolderSizeCache | null>('get_cached_size', { path }),

  invalidateCache: (path: string) =>
    invoke<void>('invalidate_cache', { path }),

  invalidatePathCache: (path: string) =>
    invoke<void>('invalidate_path_cache', { path }),

  clearAllCache: () =>
    invoke<void>('clear_all_cache'),

  watchDirectory: (path: string) =>
    invoke<void>('watch_directory', { path }),

  unwatchDirectory: () =>
    invoke<void>('unwatch_directory'),

  listBookmarks: () =>
    invoke<Bookmark[]>('list_bookmarks'),

  addBookmark: (path: string, label?: string) =>
    invoke<void>('add_bookmark', { path, label: label ?? null }),

  removeBookmark: (path: string) =>
    invoke<void>('remove_bookmark', { path }),

  isBookmarked: (path: string) =>
    invoke<boolean>('is_bookmarked', { path }),

  readTextFile: (path: string) =>
    invoke<string>('read_text_file', { path }),

  /** Copia un archivo del celular a la carpeta temporal y devuelve la ruta local. */
  mtpFetch: (path: string) =>
    invoke<string>('mtp_fetch', { path }),

  openFile: (path: string) =>
    invoke<void>('open_file', { path }),

  revealInExplorer: (path: string) =>
    invoke<void>('reveal_in_explorer', { path }),

  deleteEntries: (paths: string[]) =>
    invoke<void>('delete_entries', { paths }),

  renameEntry: (oldPath: string, newName: string) =>
    invoke<string>('rename_entry', { oldPath, newName }),

  createDirectory: (path: string) =>
    invoke<void>('create_directory', { path }),

  openRecycleBin: () =>
    invoke<void>('open_recycle_bin'),
}
