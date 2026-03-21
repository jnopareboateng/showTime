import { create } from 'zustand'
import type { MediaAsset, MediaType } from '@shared/types'

interface MediaState {
  assets: MediaAsset[]
  filter: MediaType | 'all'
  query: string
  loading: boolean
  importMsg: string
  importMsgLevel: 'info' | 'warn'

  // Actions
  setFilter: (filter: MediaType | 'all') => void
  setQuery: (q: string) => void
  load: () => Promise<void>
  importFiles: () => Promise<void>
  deleteAsset: (id: string) => Promise<void>
  setImportMsg: (msg: string, level?: 'info' | 'warn') => void
}

export const useMediaStore = create<MediaState>((set, get) => ({
  assets: [],
  filter: 'all',
  query: '',
  loading: false,
  importMsg: '',
  importMsgLevel: 'info',

  setFilter: (filter) => { set({ filter }); void get().load() },

  setQuery: (query) => set({ query }),

  load: async () => {
    set({ loading: true })
    try {
      const type = get().filter === 'all' ? undefined : get().filter
      const assets = await window.api.media.list(type)
      set({ assets })
    } finally {
      set({ loading: false })
    }
  },

  importFiles: async () => {
    set({ importMsg: '', importMsgLevel: 'info' })
    const result = await window.api.media.import()

    // Validate newly imported videos by probing decode/playability in renderer.
    // Unsupported videos are removed immediately to prevent noisy runtime failures.
    const importedVideos = result.assets.filter(a => a.type === 'video')
    let invalidVideos = 0
    const invalidVideoNames: string[] = []
    for (const asset of importedVideos) {
      const ok = await validateVideoAsset(asset)
      if (!ok) {
        await window.api.media.delete(asset.id)
        invalidVideos += 1
        invalidVideoNames.push(asset.name)
      }
    }

    const validImported = Math.max(0, result.imported - invalidVideos)
    const totalSkipped = result.skipped + invalidVideos

    if (validImported > 0 && totalSkipped > 0) {
      const reason = invalidVideos > 0
        ? ' (unsupported video codec/pixel format)'
        : ''
      set({
        importMsg: `Imported ${validImported} file${validImported > 1 ? 's' : ''}, ${totalSkipped} skipped${reason}`,
        importMsgLevel: 'warn',
      })
    } else if (validImported > 0) {
      set({ importMsg: `Imported ${validImported} file${validImported > 1 ? 's' : ''}`, importMsgLevel: 'info' })
    } else if (totalSkipped > 0) {
      const reason = invalidVideos > 0
        ? `: unsupported video codec/pixel format (${invalidVideoNames.slice(0, 2).join(', ')}${invalidVideoNames.length > 2 ? ', ...' : ''})`
        : ''
      set({ importMsg: `${totalSkipped} skipped${reason}`, importMsgLevel: 'warn' })
    }

    void get().load()
    setTimeout(() => set({ importMsg: '', importMsgLevel: 'info' }), 4000)
  },

  deleteAsset: async (id: string) => {
    await window.api.media.delete(id)
    set(s => ({ assets: s.assets.filter(a => a.id !== id) }))
  },

  setImportMsg: (msg, level = 'info') => set({ importMsg: msg, importMsgLevel: level }),
}))

async function validateVideoAsset(asset: MediaAsset): Promise<boolean> {
  const url = await window.api.media.resolvePath(asset.id)
  if (!url) return false

  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  video.src = url

  const ok = await new Promise<boolean>((resolve) => {
    let settled = false
    const finish = (value: boolean): void => {
      if (settled) return
      settled = true
      video.removeEventListener('canplay', onCanPlay)
      video.removeEventListener('error', onError)
      clearTimeout(timeout)
      resolve(value)
    }
    const onCanPlay = (): void => finish(true)
    const onError = (): void => finish(false)
    const timeout = setTimeout(() => finish(false), 5000)
    video.addEventListener('canplay', onCanPlay, { once: true })
    video.addEventListener('error', onError, { once: true })
    video.load()
  })

  video.pause()
  video.removeAttribute('src')
  video.load()
  return ok
}
