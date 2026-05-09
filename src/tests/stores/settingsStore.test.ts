import { describe, it, expect, beforeEach } from 'vitest'
import { useSettingsStore } from '@/stores/settingsStore'

function reset() {
  useSettingsStore.setState({
    sidebarWidth: 220,
    showExtensions: true,
    confirmDelete: true,
    viewMode: 'details',
    thumbnailSize: 96,
  })
}

describe('settingsStore', () => {
  beforeEach(reset)

  it('viewMode inicial es details', () => {
    expect(useSettingsStore.getState().viewMode).toBe('details')
  })

  it('setViewMode cambia a grid', () => {
    useSettingsStore.getState().setViewMode('grid')
    expect(useSettingsStore.getState().viewMode).toBe('grid')
  })

  it('setViewMode vuelve a details', () => {
    useSettingsStore.getState().setViewMode('grid')
    useSettingsStore.getState().setViewMode('details')
    expect(useSettingsStore.getState().viewMode).toBe('details')
  })

  it('thumbnailSize inicial es 96', () => {
    expect(useSettingsStore.getState().thumbnailSize).toBe(96)
  })

  it('setThumbnailSize actualiza el valor', () => {
    useSettingsStore.getState().setThumbnailSize(128)
    expect(useSettingsStore.getState().thumbnailSize).toBe(128)
  })

  it('setThumbnailSize acepta todos los tamaños válidos', () => {
    const sizes = [48, 72, 96, 128, 192]
    for (const size of sizes) {
      useSettingsStore.getState().setThumbnailSize(size)
      expect(useSettingsStore.getState().thumbnailSize).toBe(size)
    }
  })
})
