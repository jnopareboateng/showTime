import { useEffect, useCallback } from 'react'
import { useAppStore, normaliseKey } from '../stores/app-store'
import { usePlaylistStore } from '../stores/playlist-store'
import { useBibleStore } from '../stores/bible-store'
import { useDisplayStore } from '../stores/display-store'
import type { KeyAction } from '@shared/types'
import type { Slide } from '@shared/types'

/**
 * Global keyboard handler — mounted once at the app root.
 *
 * Design: intercepts all keydown events at window level.
 * Only active in LIVE mode — in PREP mode, normal input focus applies.
 * The shortcutMap is an O(1) lookup built from Settings.
 */
export function useKeyboard(): void {
  const mode        = useAppStore(s => s.mode)
  const shortcutMap = useAppStore(s => s.shortcutMap)
  const toggleMode  = useAppStore(s => s.toggleMode)

  const advance    = usePlaylistStore(s => s.advance)
  const previous   = usePlaylistStore(s => s.previous)
  const jumpToItem = usePlaylistStore(s => s.jumpToItem)
  const moveActiveItem = usePlaylistStore(s => s.moveActiveItem)
  const undo       = usePlaylistStore(s => s.undo)
  const activeSlide = usePlaylistStore(s => s.activeSlide)
  const activeItemIndex = usePlaylistStore(s => s.activeItemIndex)
  const activeSlideIndex = usePlaylistStore(s => s.activeSlideIndex)
  const pushUndo   = usePlaylistStore(s => s.pushUndo)

  const openOverlay      = useBibleStore(s => s.openOverlay)
  const closeOverlay     = useBibleStore(s => s.closeOverlay)
  const cycleTranslation = useBibleStore(s => s.cycleTranslation)
  const overlayMode      = useBibleStore(s => s.overlayMode)

  const setOutputState = useDisplayStore(s => s.setOutputState)

  const dispatchAction = useCallback(
    async (action: KeyAction, currentSlide: Slide | null): Promise<void> => {
      // Push current output to undo stack before any output-changing action
      const outputChangingActions = new Set<KeyAction>([
        'advance', 'previous', 'blackout', 'white', 'logo', 'clear',
        'jump-1','jump-2','jump-3','jump-4','jump-5',
        'jump-6','jump-7','jump-8','jump-9',
      ])

      if (outputChangingActions.has(action) && currentSlide) {
        pushUndo({
          activeItemIndex,
          activeSlideIndex,
          slideSnapshot: currentSlide,
        })
      }

      switch (action) {
        case 'advance':
          advance()
          break
        case 'previous':
          previous()
          break
        case 'blackout':
          setOutputState('blackout')
          await window.api.output.blackout()
          break
        case 'white':
          setOutputState('white')
          await window.api.output.white()
          break
        case 'logo':
          setOutputState('logo')
          await window.api.output.logo()
          break
        case 'clear':
          setOutputState('clear')
          await window.api.output.clear()
          break
        case 'bible-search':
          if (overlayMode === 'closed') openOverlay('shorthand')
          else closeOverlay()
          break
        case 'undo': {
          const entry = undo()
          if (entry) {
            // Restore previous output state
            // The playlist store position is restored; the effect fires
          }
          break
        }
        case 'fullscreen':
          // Electron handles F11 at OS level — this is a no-op in renderer
          break
        case 'cycle-translation':
          cycleTranslation()
          break
        case 'toggle-mode':
          toggleMode()
          break
        default:
          // jump-N
          if (action.startsWith('jump-')) {
            const n = parseInt(action.slice(5), 10)
            if (!isNaN(n)) jumpToItem(n - 1) // 1-indexed → 0-indexed
          }
      }
    },
    [
      advance, previous, jumpToItem, undo, pushUndo,
      openOverlay, closeOverlay, cycleTranslation,
      setOutputState, toggleMode, overlayMode,
      activeItemIndex, activeSlideIndex,
    ],
  )

  useEffect(() => {
    const handler = (e: KeyboardEvent): void => {
      // Never intercept when user is typing in an input/textarea (except overlay)
      const target = e.target as HTMLElement
      const isEditing = (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      )

      if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        if (e.key === 'ArrowUp') {
          if (!isEditing) {
            e.preventDefault()
            moveActiveItem('up')
          }
          return
        }
        if (e.key === 'ArrowDown') {
          if (!isEditing) {
            e.preventDefault()
            moveActiveItem('down')
          }
          return
        }
      }

      // LIVE mode hard defaults: arrow keys always navigate slides unless typing.
      if (
        mode === 'LIVE' &&
        !isEditing &&
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.shiftKey
      ) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault()
          const slide = usePlaylistStore.getState().activeSlide()
          dispatchAction('advance', slide)
          return
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault()
          const slide = usePlaylistStore.getState().activeSlide()
          dispatchAction('previous', slide)
          return
        }
      }

      // Always allow mode toggle regardless of input focus
      const keyStr = buildKeyString(e)
      const action = shortcutMap.get(keyStr)
      if (!action) return

      if (action === 'toggle-mode') {
        e.preventDefault()
        dispatchAction(action, null)
        return
      }

      // In LIVE mode: intercept shortcuts only when not typing
      if (mode === 'LIVE') {
        if (isEditing) return
        e.preventDefault()
        const slide = usePlaylistStore.getState().activeSlide()
        dispatchAction(action, slide)
        return
      }

      // In PREP mode: intercept only non-typing shortcuts
      if (!isEditing) {
        e.preventDefault()
        const slide = usePlaylistStore.getState().activeSlide()
        dispatchAction(action, slide)
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [mode, shortcutMap, dispatchAction, moveActiveItem])
}

/** Build a normalised key string from a KeyboardEvent. e.g. "ctrl+shift+p" */
function buildKeyString(e: KeyboardEvent): string {
  const parts: string[] = []
  if (e.ctrlKey || e.metaKey) parts.push('ctrl')
  if (e.altKey)  parts.push('alt')
  if (e.shiftKey) parts.push('shift')
  parts.push(normaliseKey(e.key))
  return parts.join('+')
}
