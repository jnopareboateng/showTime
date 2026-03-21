export type OutputRole = 'live' | 'stage' | 'stream' | 'unassigned'

export interface DisplayInfo {
  id: string           // electron Screen.id as string
  label: string        // "Built-in Display", "LG UltraWide", etc.
  width: number
  height: number
  scaleFactor: number
  isPrimary: boolean
  bounds: { x: number; y: number; width: number; height: number }
}

export interface OutputAssignment {
  displayId: string
  role: OutputRole
  rotation: 0 | 90 | 180 | 270
  resolution: { width: number; height: number } | null  // null = native
}

export interface DisplayProfile {
  id: string
  name: string
  assignments: OutputAssignment[]
  createdAt: number
}

/** What the output window receives to render a slide. */
export interface OutputSlidePayload {
  slideJson: string    // serialised Slide — keeps IPC data minimal
  transitionMs: number
  role: OutputRole
  slideIndex?: number   // 0-based current slide within item
  totalSlides?: number  // total slides in active item
  itemLabel?: string    // label of the active playlist item
  nextSlideJson?: string // serialised next Slide — used by stage display
  notes?: string         // operator notes for current slide — used by stage display
}

export interface OutputWindowClosedPayload {
  role: OutputRole
  displayId: string
}

export type OutputState = 'live' | 'blackout' | 'white' | 'logo' | 'clear'
