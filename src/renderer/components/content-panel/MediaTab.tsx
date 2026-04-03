import { useEffect, useState } from 'react'
import { useAppStore } from '../../stores/app-store'
import { useDisplayStore } from '../../stores/display-store'
import { usePlaylistStore } from '../../stores/playlist-store'
import { createImageSlide } from '../../utils/slide-factory'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card'
import { Input } from '../ui/input'
import type { MediaAsset } from '@shared/types'

export default function MediaTab(): JSX.Element {
  const appMode = useAppStore(s => s.mode)
  const playlist = usePlaylistStore(s => s.playlist)
  const setPlaylist = usePlaylistStore(s => s.setPlaylist)
  const updatePlaylist = usePlaylistStore(s => s.updatePlaylist)
  const setActiveItem = usePlaylistStore(s => s.setActiveItem)
  const setLiveSlide = useDisplayStore(s => s.setLiveSlide)
  const setOutputState = useDisplayStore(s => s.setOutputState)

  const [query, setQuery] = useState('')
  const [assets, setAssets] = useState<MediaAsset[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isImporting, setIsImporting] = useState(false)

  const refreshAssets = async (nextQuery = query): Promise<void> => {
    setIsLoading(true)
    try {
      setAssets(await window.api.media.list(nextQuery))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void refreshAssets(query)
  }, [query])

  const importImages = async (): Promise<void> => {
    setIsImporting(true)
    try {
      await window.api.media.importImages()
      await refreshAssets()
    } finally {
      setIsImporting(false)
    }
  }

  const sendAsset = async (asset: MediaAsset, addToService: boolean): Promise<void> => {
    const source = await window.api.media.getSource(asset.id)
    if (!source) return

    const slide = createImageSlide(asset, source)
    setLiveSlide(slide)

    if (appMode === 'LIVE') {
      setOutputState('live')
      await window.api.output.showSlide({
        slideJson: JSON.stringify(slide),
        transitionMs: slide.transitionMs,
        role: 'live',
      })
    }

    if (!addToService) return

    const mediaItem = {
      id: `media-${asset.id}-${Date.now()}`,
      type: 'media' as const,
      assetId: asset.id,
      label: asset.name,
      slides: [slide],
    }

    if (!playlist) {
      const next = await window.api.playlist.new()
      next.items = [mediaItem]
      setPlaylist(next)
      setActiveItem(0)
      return
    }

    const items = [...playlist.items, mediaItem]
    updatePlaylist({ items })
    setActiveItem(items.length - 1)
  }

  const removeAsset = async (assetId: string): Promise<void> => {
    await window.api.media.remove(assetId)
    await refreshAssets()
  }

  return (
    <div className="h-full overflow-hidden bg-[#050a12] p-4">
      <div className="grid h-full min-h-0 gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
        <Card className="min-h-0">
          <CardHeader>
            <Badge variant="warning" className="w-fit">Media</Badge>
            <CardTitle>Images on this machine</CardTitle>
            <CardDescription>Import stills once, then preview them, send them live, or add them to a service.</CardDescription>
          </CardHeader>
          <CardContent className="flex min-h-0 flex-col gap-3">
            <Input
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Search media library..."
              className="h-10 rounded-xl border-[#1e293b] bg-[#010307]"
            />
            <Button onClick={() => void importImages()} disabled={isImporting} className="h-10 rounded-xl text-[12px] uppercase tracking-[0.2em]">
              {isImporting ? 'Importing...' : 'Import Images'}
            </Button>
            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              <div className="flex flex-col gap-3">
                {assets.map(asset => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => void sendAsset(asset, false)}
                    className="rounded-2xl border border-[#1f2937] bg-[#070b13] p-3 text-left transition-colors hover:border-blue-500/40 hover:bg-[#0a1020]"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-bold text-white">{asset.name}</p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {asset.width ?? '?'} x {asset.height ?? '?'} • {(asset.sizeBytes / 1024 / 1024).toFixed(1)} MB
                        </p>
                      </div>
                      <Badge variant="info">Image</Badge>
                    </div>
                  </button>
                ))}
                {!isLoading && assets.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-[#1f2937] bg-[#04060b] px-4 py-10 text-center text-[12px] text-slate-500">
                    Import PNG or JPG assets to start building the media library.
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="min-h-0">
          <CardHeader>
            <Badge variant="info" className="w-fit">Projection</Badge>
            <CardTitle>Selected image actions</CardTitle>
            <CardDescription>Preview any image by clicking its card. Use the quick actions below to send it live or add it to the current service.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {assets.slice(0, 6).map(asset => (
              <div key={asset.id} className="rounded-2xl border border-[#1f2937] bg-[#070b13] p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-bold text-white">{asset.name}</p>
                    <p className="text-[11px] text-slate-400">{asset.width ?? '?'} x {asset.height ?? '?'}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button type="button" variant="secondary" className="flex-1 rounded-xl" onClick={() => void sendAsset(asset, false)}>
                    Preview
                  </Button>
                  <Button type="button" className="flex-1 rounded-xl" onClick={() => void sendAsset(asset, true)}>
                    Add to Service
                  </Button>
                  <Button type="button" variant="ghost" className="rounded-xl px-3 text-red-300 hover:text-red-200" onClick={() => void removeAsset(asset.id)}>
                    Delete
                  </Button>
                </div>
              </div>
            ))}
            {!isLoading && assets.length === 0 && (
              <div className="rounded-2xl border border-dashed border-[#1f2937] bg-[#04060b] px-4 py-10 text-center text-[12px] text-slate-500 md:col-span-2">
                Media projection is ready for images in this pass. Video and audio can now layer onto the same asset flow later.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
