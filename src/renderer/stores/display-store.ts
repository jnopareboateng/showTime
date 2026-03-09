import { create } from 'zustand'
import type { Slide } from '@shared/types'
import type { DisplayInfo, DisplayProfile, OutputState } from '@shared/types'

interface DisplayState {
  displays: DisplayInfo[]
  profiles: DisplayProfile[]
  activeProfileId: string | null
  outputState: OutputState
  liveSlide: Slide | null
  /** True when output is showing an ad-hoc scripture (not from the playlist). */
  adHocScripture: boolean

  setDisplays: (displays: DisplayInfo[]) => void
  setProfiles: (profiles: DisplayProfile[]) => void
  setActiveProfile: (id: string | null) => void
  setOutputState: (state: OutputState) => void
  setLiveSlide: (slide: Slide | null) => void
  setAdHocScripture: (value: boolean) => void
}

export const useDisplayStore = create<DisplayState>()((set) => ({
  displays: [],
  profiles: [],
  activeProfileId: null,
  outputState: 'clear',
  liveSlide: null,
  adHocScripture: false,

  setDisplays: (displays) => set({ displays }),
  setProfiles: (profiles) => set({ profiles }),
  setActiveProfile: (id) => set({ activeProfileId: id }),
  setOutputState: (outputState) => set({ outputState }),
  setLiveSlide: (liveSlide) => set({ liveSlide }),
  setAdHocScripture: (adHocScripture) => set({ adHocScripture }),
}))
