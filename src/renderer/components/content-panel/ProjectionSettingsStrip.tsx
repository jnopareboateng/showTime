import { useAppStore } from '../../stores/app-store'
import { Badge } from '../ui/badge'
import { Card } from '../ui/card'

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export default function ProjectionSettingsStrip(): JSX.Element {
  const settings = useAppStore(s => s.settings)
  const updateSettings = useAppStore(s => s.updateSettings)

  return (
    <Card className="mx-4 mt-3 rounded-2xl border-[#1e293b] bg-[#07101d] px-4 py-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <Badge variant="info">Projection Type</Badge>
          <p className="text-[12px] text-slate-300">
            Persisted font scales for newly generated scripture and song slides.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:min-w-[520px]">
          <label className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
            <span className="min-w-[124px]">Body Text</span>
            <input
              type="range"
              min="0.85"
              max="1.5"
              step="0.05"
              value={settings.projectionBodyFontScale}
              onChange={event => updateSettings({
                projectionBodyFontScale: clamp(Number(event.target.value), 0.85, 1.5),
              })}
              className="flex-1 accent-blue-500"
            />
            <span className="w-12 text-right text-slate-200">{Math.round(settings.projectionBodyFontScale * 100)}%</span>
          </label>

          <label className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
            <span className="min-w-[124px]">Reference Line</span>
            <input
              type="range"
              min="1"
              max="2.25"
              step="0.05"
              value={settings.projectionReferenceFontScale}
              onChange={event => updateSettings({
                projectionReferenceFontScale: clamp(Number(event.target.value), 1, 2.25),
              })}
              className="flex-1 accent-emerald-500"
            />
            <span className="w-12 text-right text-slate-200">{Math.round(settings.projectionReferenceFontScale * 100)}%</span>
          </label>
        </div>
      </div>
    </Card>
  )
}
