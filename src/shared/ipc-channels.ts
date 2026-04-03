/**
 * Typed IPC channel constants.
 * Import this in both main-process handlers AND renderer hooks.
 * Never hardcode channel strings — one typo kills the bridge silently.
 */

export const IPC = {
  // ─── Bible ────────────────────────────────────────────────────────────────
  BIBLE_SEARCH:           'bible:search',
  BIBLE_GET_VERSE:        'bible:get-verse',
  BIBLE_GET_PASSAGE:      'bible:get-passage',    // range: e.g. John 3:16-20
  BIBLE_BOOK_AUTOCOMPLETE:'bible:book-autocomplete',
  BIBLE_LIST_TRANSLATIONS:'bible:list-translations',

  // ─── Playlist ─────────────────────────────────────────────────────────────
  PLAYLIST_OPEN:          'playlist:open',
  PLAYLIST_SAVE:          'playlist:save',
  PLAYLIST_NEW:           'playlist:new',
  PLAYLIST_RECENT:        'playlist:recent',

  // —— Song Library / Community Import ————————————————————————————————————————
  SONG_LIST:              'song:list',
  SONG_GET:               'song:get',
  SONG_SAVE:              'song:save',
  SONG_DELETE:            'song:delete',
  SONG_COMMUNITY_SEARCH:  'song:community-search',
  SONG_COMMUNITY_FETCH:   'song:community-fetch',
  SONG_COMMUNITY_SAVE:    'song:community-save',

  // ─── Live Output ──────────────────────────────────────────────────────────
  OUTPUT_SHOW_SLIDE:      'output:show-slide',    // main → output renderer
  OUTPUT_BLACKOUT:        'output:blackout',
  OUTPUT_WHITE:           'output:white',
  OUTPUT_LOGO:            'output:logo',
  OUTPUT_CLEAR:           'output:clear',
  OUTPUT_SLIDE_READY:     'output:slide-ready',   // output → main (ACK < 100ms)

  // ─── Display / Screens ────────────────────────────────────────────────────
  DISPLAY_LIST:           'display:list',
  DISPLAY_ASSIGN:         'display:assign',
  DISPLAY_PROFILE_SAVE:   'display:profile-save',
  DISPLAY_PROFILE_LOAD:   'display:profile-load',
  DISPLAY_PROFILE_LIST:   'display:profile-list',
  DISPLAY_CHANGED:        'display:changed',      // main → renderer (push event)

  // ─── Media ────────────────────────────────────────────────────────────────
  MEDIA_IMPORT:           'media:import',
  MEDIA_LIST:             'media:list',
  MEDIA_DELETE:           'media:delete',
  MEDIA_THUMBNAIL:        'media:thumbnail',
  MEDIA_IMPORT_PROGRESS:  'media:import-progress', // push: { id, pct }
  MEDIA_GET_SOURCE:       'media:get-source',

  // ─── Settings ─────────────────────────────────────────────────────────────
  SETTINGS_GET:           'settings:get',
  SETTINGS_SET:           'settings:set',
  SETTINGS_GET_ALL:       'settings:get-all',

  // ─── App lifecycle ────────────────────────────────────────────────────────
  APP_READY:              'app:ready',
  APP_BEFORE_QUIT:        'app:before-quit',
} as const

export type IpcChannel = (typeof IPC)[keyof typeof IPC]
