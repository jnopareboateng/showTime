import { app } from 'electron'
import { existsSync } from 'fs'
import { join } from 'path'
import { spawn } from 'child_process'
import type { CommunityFetchResponse, CommunitySearchResponse } from '@shared/types'

const CRAWL_TIMEOUT_MS = 20_000
const PACKAGED_IMPORT_ERROR = 'Community lyrics import is unavailable in packaged builds.'

function ensureCommunityImportEnabled(): void {
  if (app.isPackaged) {
    throw new Error(PACKAGED_IMPORT_ERROR)
  }
}

function resolvePythonExecutable(): string {
  const appRoot = app.getAppPath()
  const venvPython = join(appRoot, '.venv', 'Scripts', 'python.exe')
  if (existsSync(venvPython)) return venvPython
  return 'python'
}

function resolveRunnerScript(): string {
  const appRoot = app.getAppPath()
  return join(appRoot, 'scripts', 'crawl4ai_runner.py')
}

function runRunner(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const python = resolvePythonExecutable()
    const script = resolveRunnerScript()
    const child = spawn(python, [script, ...args], {
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        PYTHONUTF8: '1',
        PYTHONIOENCODING: 'utf-8',
      },
    })

    let stdout = ''
    let stderr = ''
    const timeout = setTimeout(() => {
      child.kill()
      reject(new Error(`Crawl4AI runner timeout (${CRAWL_TIMEOUT_MS}ms)`))
    }, CRAWL_TIMEOUT_MS)

    child.stdout.on('data', chunk => {
      stdout += String(chunk)
    })
    child.stderr.on('data', chunk => {
      stderr += String(chunk)
    })
    child.on('error', err => {
      clearTimeout(timeout)
      reject(err)
    })
    child.on('close', code => {
      clearTimeout(timeout)
      if (code !== 0) {
        reject(new Error(stderr.trim() || `Runner exited with code ${code}`))
        return
      }
      resolve(stdout)
    })
  })
}

export function parseCommunitySearchResponse(raw: string): CommunitySearchResponse {
  const parsed = JSON.parse(raw) as CommunitySearchResponse
  if (!parsed || typeof parsed.ok !== 'boolean' || !Array.isArray(parsed.candidates)) {
    throw new Error('Invalid Crawl4AI search response')
  }
  return parsed
}

export function parseCommunityFetchResponse(raw: string): CommunityFetchResponse {
  const parsed = JSON.parse(raw) as CommunityFetchResponse
  if (!parsed || typeof parsed.ok !== 'boolean') {
    throw new Error('Invalid Crawl4AI fetch response')
  }
  return parsed
}

export async function communitySearchLyrics(query: string): Promise<CommunitySearchResponse> {
  ensureCommunityImportEnabled()
  const raw = await runRunner(['search', '--query', query])
  return parseCommunitySearchResponse(raw)
}

export async function communityFetchLyrics(url: string, title = ''): Promise<CommunityFetchResponse> {
  ensureCommunityImportEnabled()
  const args = ['fetch', '--url', url]
  if (title.trim()) args.push('--title', title)
  const raw = await runRunner(args)
  return parseCommunityFetchResponse(raw)
}
