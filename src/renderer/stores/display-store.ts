import { create } from 'zustand'
import type { Slide } from '@shared/types'
import type { DisplayInfo, DisplayProfile, OutputState } from '@shared/types'

interface DisplayState {
  displays: DisplayInfo[]
  profiles: DisplayProfile[]
  activeProfileId: string | null
  activeLiveDisplayId: string | null
  outputState: OutputState
  liveSlide: Slide | null

  setDisplays: (displays: DisplayInfo[]) => void
  setProfiles: (profiles: DisplayProfile[]) => void
  setActiveProfile: (id: string | null) => void
  setActiveLiveDisplay: (id: string | null) => void
  setOutputState: (state: OutputState) => void
  setLiveSlide: (slide: Slide | null) => void
}

export const useDisplayStore = create<DisplayState>()((set) => ({
  displays: [],
  profiles: [],
  activeProfileId: null,
  activeLiveDisplayId: null,
  outputState: 'clear',
  liveSlide: null,

  setDisplays: (displays) => set({ displays }),
  setProfiles: (profiles) => set({ profiles }),
  setActiveProfile: (id) => set({ activeProfileId: id }),
  setActiveLiveDisplay: (id) => set({ activeLiveDisplayId: id }),
  setOutputState: (outputState) => set({ outputState }),
  setLiveSlide: (liveSlide) => set({ liveSlide }),
}))
