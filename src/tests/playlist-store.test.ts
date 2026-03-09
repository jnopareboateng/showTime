import { describe, it, expect, beforeEach } from 'vitest'
import { usePlaylistStore } from '../renderer/stores/playlist-store'
import type { Playlist, Slide } from '@shared/types'

function makeSlide(id: string): Slide {
  return {
    id,
    background: { type: 'color', color: '#000' },
    textBlocks: [],
    notes: '',
    transition: 'none',
    transitionMs: 0,
  }
}

function makePlaylist(itemCount = 3): Playlist {
  return {
    schemaVersion: 1,
    id: 'test-playlist',
    name: 'Test Service',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    globalTheme: null,
    notes: '',
    items: Array.from({ length: itemCount }, (_, i) => ({
      id: `item-${i}`,
      type: 'bible' as const,
      label: `Item ${i}`,
      themeOverride: null,
      slides: [makeSlide(`slide-${i}-0`), makeSlide(`slide-${i}-1`)],
      passage: {} as any,
      translation: 'KJV',
    })),
  }
}

describe('playlist-store', () => {
  beforeEach(() => {
    usePlaylistStore.setState({
      playlist: null,
      filePath: null,
      isDirty: false,
      activeItemIndex: 0,
      activeSlideIndex: 0,
      undoStack: [],
    })
  })

  it('setPlaylist resets active position and dirty flag', () => {
    const pl = makePlaylist(2)
    usePlaylistStore.getState().setPlaylist(pl)
    const s = usePlaylistStore.getState()
    expect(s.playlist).toBe(pl)
    expect(s.activeItemIndex).toBe(0)
    expect(s.activeSlideIndex).toBe(0)
    expect(s.isDirty).toBe(false)
  })

  it('advance moves to next slide within item', () => {
    usePlaylistStore.getState().setPlaylist(makePlaylist(2))
    usePlaylistStore.getState().advance()
    expect(usePlaylistStore.getState().activeSlideIndex).toBe(1)
  })

  it('advance moves to first slide of next item at end of item', () => {
    usePlaylistStore.getState().setPlaylist(makePlaylist(3))
    usePlaylistStore.setState({ activeItemIndex: 0, activeSlideIndex: 1 })
    usePlaylistStore.getState().advance()
    expect(usePlaylistStore.getState().activeItemIndex).toBe(1)
    expect(usePlaylistStore.getState().activeSlideIndex).toBe(0)
  })

  it('advance does nothing at end of playlist', () => {
    const pl = makePlaylist(2)
    usePlaylistStore.getState().setPlaylist(pl)
    usePlaylistStore.setState({ activeItemIndex: 1, activeSlideIndex: 1 })
    usePlaylistStore.getState().advance()
    expect(usePlaylistStore.getState().activeItemIndex).toBe(1)
    expect(usePlaylistStore.getState().activeSlideIndex).toBe(1)
  })

  it('previous moves to prior slide within item', () => {
    usePlaylistStore.getState().setPlaylist(makePlaylist(2))
    usePlaylistStore.setState({ activeItemIndex: 0, activeSlideIndex: 1 })
    usePlaylistStore.getState().previous()
    expect(usePlaylistStore.getState().activeSlideIndex).toBe(0)
  })

  it('previous moves to last slide of prior item', () => {
    usePlaylistStore.getState().setPlaylist(makePlaylist(3))
    usePlaylistStore.setState({ activeItemIndex: 1, activeSlideIndex: 0 })
    usePlaylistStore.getState().previous()
    expect(usePlaylistStore.getState().activeItemIndex).toBe(0)
    expect(usePlaylistStore.getState().activeSlideIndex).toBe(1) // last slide of item-0
  })

  it('jumpToItem sets item and resets slide to 0', () => {
    usePlaylistStore.getState().setPlaylist(makePlaylist(3))
    usePlaylistStore.getState().jumpToItem(2)
    expect(usePlaylistStore.getState().activeItemIndex).toBe(2)
    expect(usePlaylistStore.getState().activeSlideIndex).toBe(0)
  })

  it('reorderItems moves item and tracks active index', () => {
    usePlaylistStore.getState().setPlaylist(makePlaylist(3))
    usePlaylistStore.setState({ activeItemIndex: 0 })
    usePlaylistStore.getState().reorderItems(0, 2)
    const { playlist, activeItemIndex } = usePlaylistStore.getState()
    expect(playlist!.items[2]!.id).toBe('item-0')
    expect(activeItemIndex).toBe(2) // active item moved with it
  })

  it('moveActiveItem up', () => {
    usePlaylistStore.getState().setPlaylist(makePlaylist(3))
    usePlaylistStore.setState({ activeItemIndex: 1 })
    usePlaylistStore.getState().moveActiveItem('up')
    expect(usePlaylistStore.getState().activeItemIndex).toBe(0)
    expect(usePlaylistStore.getState().playlist!.items[0]!.id).toBe('item-1')
  })

  it('moveActiveItem down', () => {
    usePlaylistStore.getState().setPlaylist(makePlaylist(3))
    usePlaylistStore.setState({ activeItemIndex: 1 })
    usePlaylistStore.getState().moveActiveItem('down')
    expect(usePlaylistStore.getState().activeItemIndex).toBe(2)
    expect(usePlaylistStore.getState().playlist!.items[2]!.id).toBe('item-1')
  })

  it('updatePlaylist marks dirty', () => {
    usePlaylistStore.getState().setPlaylist(makePlaylist(2))
    usePlaylistStore.getState().updatePlaylist({ name: 'Renamed' })
    expect(usePlaylistStore.getState().isDirty).toBe(true)
    expect(usePlaylistStore.getState().playlist!.name).toBe('Renamed')
  })

  it('undo/pushUndo round-trip', () => {
    usePlaylistStore.getState().setPlaylist(makePlaylist(2))
    const entry = { activeItemIndex: 1, activeSlideIndex: 0, slideSnapshot: makeSlide('s') }
    usePlaylistStore.getState().pushUndo(entry)
    const popped = usePlaylistStore.getState().undo()
    expect(popped).toEqual(entry)
    expect(usePlaylistStore.getState().undoStack).toHaveLength(0)
  })

  it('activeSlide() returns correct slide', () => {
    usePlaylistStore.getState().setPlaylist(makePlaylist(2))
    usePlaylistStore.setState({ activeItemIndex: 0, activeSlideIndex: 1 })
    const slide = usePlaylistStore.getState().activeSlide()
    expect(slide?.id).toBe('slide-0-1')
  })

  it('nextSlide() returns next slide in item', () => {
    usePlaylistStore.getState().setPlaylist(makePlaylist(2))
    usePlaylistStore.setState({ activeItemIndex: 0, activeSlideIndex: 0 })
    const next = usePlaylistStore.getState().nextSlide()
    expect(next?.id).toBe('slide-0-1')
  })

  it('nextSlide() returns first slide of next item at boundary', () => {
    usePlaylistStore.getState().setPlaylist(makePlaylist(2))
    usePlaylistStore.setState({ activeItemIndex: 0, activeSlideIndex: 1 })
    const next = usePlaylistStore.getState().nextSlide()
    expect(next?.id).toBe('slide-1-0')
  })
})
