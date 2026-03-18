/**
 * Output window preload — minimal surface.
 *
 * Output windows only need to receive slide data and output state commands.
 * They never call back into main except to ACK slide readiness.
 */

import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '@shared/ipc-channels'
import type { OutputSlidePayload } from '@shared/types'

const outputApi = {
  onShowSlide: (cb: (payload: OutputSlidePayload) => void): (() => void) => {
    const handler = (_: Electron.IpcRendererEvent, payload: OutputSlidePayload): void => cb(payload)
    ipcRenderer.on(IPC.OUTPUT_SHOW_SLIDE, handler)
    return () => ipcRenderer.off(IPC.OUTPUT_SHOW_SLIDE, handler)
  },

  onBlackout: (cb: () => void): (() => void) => {
    const handler = (): void => cb()
    ipcRenderer.on(IPC.OUTPUT_BLACKOUT, handler)
    return () => ipcRenderer.off(IPC.OUTPUT_BLACKOUT, handler)
  },

  onWhite: (cb: () => void): (() => void) => {
    const handler = (): void => cb()
    ipcRenderer.on(IPC.OUTPUT_WHITE, handler)
    return () => ipcRenderer.off(IPC.OUTPUT_WHITE, handler)
  },

  onLogo: (cb: () => void): (() => void) => {
    const handler = (): void => cb()
    ipcRenderer.on(IPC.OUTPUT_LOGO, handler)
    return () => ipcRenderer.off(IPC.OUTPUT_LOGO, handler)
  },

  onClear: (cb: () => void): (() => void) => {
    const handler = (): void => cb()
    ipcRenderer.on(IPC.OUTPUT_CLEAR, handler)
    return () => ipcRenderer.off(IPC.OUTPUT_CLEAR, handler)
  },

  ackSlideReady: (): void => {
    ipcRenderer.send(IPC.OUTPUT_SLIDE_READY)
  },

  resolveMediaPath: (id: string): Promise<string | null> => {
    return ipcRenderer.invoke(IPC.MEDIA_RESOLVE_PATH, id)
  },

  closeWindow: (): Promise<boolean> => {
    return ipcRenderer.invoke(IPC.OUTPUT_CLOSE_WINDOW)
  },

  navAdvance: (): void => { ipcRenderer.send(IPC.OUTPUT_NAV_ADVANCE) },
  navPrevious: (): void => { ipcRenderer.send(IPC.OUTPUT_NAV_PREVIOUS) },
}

contextBridge.exposeInMainWorld('outputApi', outputApi)

export type OutputWindowApi = typeof outputApi
