// Performance and behaviour constants — numbers live here, not scattered in code.

export const AUTOSAVE_INTERVAL_MS = 5_000
export const UNDO_DEPTH_DEFAULT = 10
export const UNDO_DEPTH_MAX = 50
export const SLIDE_TRANSITION_MS = 300
export const BIBLE_SEARCH_DEBOUNCE_MS = 50
export const BIBLE_AUTOCOMPLETE_MIN_CHARS = 2
export const DISPLAY_RECONNECT_INTERVAL_MS = 2_000
export const MEDIA_IMPORT_CHUNK_MS = 100 // yield to event loop every N ms during import
export const OUTPUT_FRAME_BUDGET_MS = 16  // 60fps budget
export const APP_VERSION = '0.1.0'
export const SHOWTIME_FILE_EXT = '.showtime'
export const SHOWTIME_FILE_MIME = 'application/x-showtime'
export const SCHEMA_VERSION = 1
