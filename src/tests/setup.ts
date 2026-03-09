// Mock window.api so stores that call it don't throw in tests
const mockApi = {
  settings: { set: () => Promise.resolve(true), getAll: () => Promise.resolve({}) },
  playlist: { new: () => Promise.resolve(null), open: () => Promise.resolve(null), save: () => Promise.resolve(null) },
  bible: {},
  output: {},
  display: {},
}

// @ts-ignore
globalThis.window = globalThis.window ?? {}
// @ts-ignore
globalThis.window.api = mockApi
