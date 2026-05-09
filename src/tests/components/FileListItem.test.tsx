import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FileListItem } from '@/components/explorer/FileListItem'
import { useExplorerStore } from '@/stores/explorerStore'
import type { FileEntry } from '@/types/fs'

function resetStore() {
  useExplorerStore.setState({
    currentPath: 'C:\\',
    history: ['C:\\'],
    historyIndex: 0,
    selectedPaths: new Set(),
    lastSelectedPath: null,
    sortField: 'name',
    sortDirection: 'asc',
    showHidden: false,
  })
}

const FILE_ENTRY: FileEntry = {
  name: 'documento.txt',
  path: 'C:\\documento.txt',
  is_dir: false,
  size_bytes: 5000,
  cached_size_bytes: null,
  modified_at: 1700000000,
  created_at: 1700000000,
  extension: 'txt',
  is_hidden: false,
  is_readonly: false,
}

const DIR_ENTRY: FileEntry = {
  name: 'MiCarpeta',
  path: 'C:\\MiCarpeta',
  is_dir: true,
  size_bytes: null,
  cached_size_bytes: 100000,
  modified_at: 1700000000,
  created_at: 1700000000,
  extension: null,
  is_hidden: false,
  is_readonly: false,
}

function renderItem(entry: FileEntry, totalDirSize = 10000) {
  return render(
    <FileListItem
      entry={entry}
      maxSize={10000}
      totalDirSize={totalDirSize}
      onShiftSelect={() => {}}
      onPreview={() => {}}
    />
  )
}

describe('FileListItem', () => {
  beforeEach(resetStore)

  it('renderiza el nombre del archivo', () => {
    renderItem(FILE_ENTRY)
    expect(screen.getByText('documento.txt')).toBeTruthy()
  })

  it('renderiza el nombre de la carpeta', () => {
    renderItem(DIR_ENTRY)
    expect(screen.getByText('MiCarpeta')).toBeTruthy()
  })

  it('muestra extensión para archivos', () => {
    renderItem(FILE_ENTRY)
    expect(screen.getByText('txt')).toBeTruthy()
  })

  it('muestra "Carpeta" para directorios', () => {
    renderItem(DIR_ENTRY)
    expect(screen.getByText('Carpeta')).toBeTruthy()
  })

  it('clic simple selecciona el item', async () => {
    const user = userEvent.setup()
    renderItem(FILE_ENTRY)
    const row = screen.getByText('documento.txt').closest('div[class*="flex"]')!
    await user.click(row)
    expect(useExplorerStore.getState().selectedPaths.has('C:\\documento.txt')).toBe(true)
  })

  it('checkbox visible cuando el item está seleccionado', async () => {
    useExplorerStore.setState({ selectedPaths: new Set(['C:\\documento.txt']) })
    renderItem(FILE_ENTRY)
    const checkbox = screen.getByRole('checkbox') as HTMLInputElement
    expect(checkbox.checked).toBe(true)
  })

  it('checkbox no está marcado cuando el item no está seleccionado', () => {
    renderItem(FILE_ENTRY)
    const checkbox = screen.getByRole('checkbox') as HTMLInputElement
    expect(checkbox.checked).toBe(false)
  })

  describe('cálculo de porcentaje', () => {
    it('archivo de 5000 en total 10000 muestra 50%', () => {
      renderItem(FILE_ENTRY, 10000)
      expect(screen.getByText('50%')).toBeTruthy()
    })

    it('carpeta con cached_size_bytes calcula pct correctamente', () => {
      renderItem(DIR_ENTRY, 200000)
      expect(screen.getByText('50%')).toBeTruthy()
    })

    it('sin totalDirSize no muestra porcentaje', () => {
      renderItem(FILE_ENTRY, 0)
      expect(screen.queryByText(/%/)).toBeNull()
    })

    it('pct menor a 1% muestra <1', () => {
      const tinyFile: FileEntry = { ...FILE_ENTRY, size_bytes: 1, path: 'C:\\tiny.txt', name: 'tiny.txt' }
      renderItem(tinyFile, 100000)
      expect(screen.getByText('<1%')).toBeTruthy()
    })
  })
})
