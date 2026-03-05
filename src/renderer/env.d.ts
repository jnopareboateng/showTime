/// <reference types="vite/client" />

import type { OperatorApi } from '../preload/operator'
import type { OutputWindowApi } from '../preload/output'

declare global {
  interface Window {
    api: OperatorApi
    outputApi: OutputWindowApi
  }
}
