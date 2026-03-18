import type { Slide, Theme } from './slide'
import type { BiblePassage, TranslationId } from './bible'

export type ItemType =
  | 'song'
  | 'bible'
  | 'media'
  | 'blank'
  | 'custom'
  | 'timer'
  | 'announcement'

// ─── Song ─────────────────────────────────────────────────────────────────

export type SongSectionType = 'verse' | 'chorus' | 'bridge' | 'tag' | 'outro' | 'pre-chorus'

export interface SongSection {
  id: string
  type: SongSectionType
  label: string       // "Verse 1", "Chorus", etc.
  slides: Slide[]
}

export interface Song {
  id: string
  title: string
  artist: string
  ccliNumber: string
  copyright: string
  arrangement: SongSection[]
  importSource: 'manual' | 'songselect' | 'community' | 'openlyrics'
  /** Optional backing track — references a MediaAsset id (audio type). */
  audioAssetId: string | null
  createdAt: number
  updatedAt: number
}

// ─── Playlist items ────────────────────────────────────────────────────────

export interface SongItem {
  id: string
  type: 'song'
  songId: string
  label: string
  themeOverride: Theme | null
  slides: Slide[]       // flattened from arrangement for runtime use
}

export interface BibleItem {
  id: string
  type: 'bible'
  passage: BiblePassage
  translation: TranslationId
  label: string
  themeOverride: Theme | null
  slides: Slide[]
}

export interface MediaItem {
  id: string
  type: 'media'
  assetId: string
  label: string
  slides: Slide[]
}

export interface BlankItem {
  id: string
  type: 'blank'
  label: string
  slides: Slide[]
}

export interface CustomItem {
  id: string
  type: 'custom'
  label: string
  slides: Slide[]
}

export interface TimerItem {
  id: string
  type: 'timer'
  label: string
  durationSeconds: number
  autoAdvance: boolean
  slides: Slide[]
}

export interface AnnouncementItem {
  id: string
  type: 'announcement'
  label: string
  slides: Slide[]
}

export type PlaylistItem =
  | SongItem
  | BibleItem
  | MediaItem
  | BlankItem
  | CustomItem
  | TimerItem
  | AnnouncementItem

// ─── Playlist / service file ───────────────────────────────────────────────

export interface Playlist {
  schemaVersion: number  // bumped on breaking changes
  id: string
  name: string
  createdAt: number
  updatedAt: number
  items: PlaylistItem[]
  globalTheme: Theme | null
  notes: string
}

/** What gets serialised into the .showtime file (zstd-compressed JSON). */
export type PlaylistFile = Playlist
