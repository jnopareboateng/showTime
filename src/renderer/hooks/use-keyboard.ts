import { useEffect, useCallback } from 'react'
import { useAppStore, normaliseKey } from '../stores/app-store'
import { usePlaylistStore } from '../stores/playlist-store'
import { useBibleStore } from '../stores/bible-store'
import { useDisplayStore } from '../stores/display-store'
import type { KeyAction } from '@shared/types'
import type { Slide } from '@shared/types'

function isEditingTarget(el: HTMLElement): boolean {
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable
}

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
  const setFilePath = usePlaylistStore(s => s.setFilePath)
  const markClean  = usePlaylistStore(s => s.markClean)
  const activeSlide = usePlaylistStore(s => s.activeSlide)
  const activeItemIndex = usePlaylistStore(s => s.activeItemIndex)
  const activeSlideIndex = usePlaylistStore(s => s.activeSlideIndex)
  const pushUndo   = usePlaylistStore(s => s.pushUndo)

  const openOverlay      = useBibleStore(s => s.openOverlay)
  const closeOverlay     = useBibleStore(s => s.closeOverlay)
  const cycleTranslation = useBibleStore(s => s.cycleTranslation)
  const overlayMode      = useBibleStore(s => s.overlayMode)

  const setOutputState    = useDisplayStore(s => s.setOutputState)
  const setAdHocScripture = useDisplayStore(s => s.setAdHocScripture)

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
          setAdHocScripture(false)
          break
        case 'previous':
          previous()
          setAdHocScripture(false)
          break
        case 'save-playlist': {
          const state = usePlaylistStore.getState()
          if (!state.playlist) break
          const path = await window.api.playlist.save(state.playlist, state.filePath ?? undefined)
          if (path) {
            setFilePath(path)
            markClean()
          }
          break
        }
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
          await window.api.output.toggleFullscreen()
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
      advance, previous, jumpToItem, undo, pushUndo, setFilePath, markClean,
      openOverlay, closeOverlay, cycleTranslation,
      setOutputState, setAdHocScripture, toggleMode, overlayMode,
      activeItemIndex, activeSlideIndex,
    ],
  )

  useEffect(() => {
    const handler = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement
      const isEditing = isEditingTarget(target)

      // ── Escape exits LIVE mode ─────────────────────────────────
      if (e.key === 'Escape' && !e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey) {
        const currentMode = useAppStore.getState().mode
        if (currentMode === 'LIVE') {
          e.preventDefault()
          useAppStore.getState().setMode('PREP')
          void window.api.output.closeWindow()
          return
        }
      }

      // ── Arrow keys for slide navigation (both modes, when not editing) ──
      if (!isEditing && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault()
          advance()
          setAdHocScripture(false)
          return
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault()
          previous()
          setAdHocScripture(false)
          return
        }
      }

      // Hardwired fallbacks so essential shortcuts keep working even if
      // user-custom shortcut settings don't include them.
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && normaliseKey(e.key) === 's') {
        e.preventDefault()
        dispatchAction('save-playlist', null)
        return
      }

      if (!e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey && e.key === 'F11') {
        e.preventDefault()
        dispatchAction('fullscreen', null)
        return
      }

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

      // Always allow mode toggle regardless of input focus
      const keyStr = buildKeyString(e)
      const action = shortcutMap.get(keyStr)
      if (!action) return

      if (action === 'toggle-mode' || action === 'fullscreen' || action === 'save-playlist') {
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
  }, [mode, shortcutMap, dispatchAction, moveActiveItem, advance, previous, setAdHocScripture])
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
