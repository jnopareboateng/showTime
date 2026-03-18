import { resolve } from 'path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    resolve: {
      alias: {
        '@shared': resolve('src/shared'),
      },
    },
    build: {
      rollupOptions: {
        input: {
          index: resolve('src/main/index.ts'),
        },
      },
    },
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    resolve: {
      alias: {
        '@shared': resolve('src/shared'),
      },
    },
    build: {
      rollupOptions: {
        input: {
          operator: resolve('src/preload/operator.ts'),
          output: resolve('src/preload/output.ts'),
        },
      },
    },
  },
  renderer: {
    // Use src/ as root so both src/renderer/ and src/output/ are in scope
    root: 'src',
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer'),
        '@shared': resolve('src/shared'),
      },
    },
    plugins: [react()],
    build: {
      outDir: resolve('out/renderer'),
      emptyOutDir: true,
      rollupOptions: {
        input: {
          operator: resolve('src/renderer/index.html'),
          output: resolve('src/output/index.html'),
          stage: resolve('src/output/stage.html'),
        },
      },
    },
  },
})
