/**
 * Media Library panel — placeholder for Phase 1 Sprint 3.
 */

export default function MediaLibrary(): JSX.Element {
  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div
        className="flex-shrink-0 px-3 py-3"
        style={{ borderBottom: '1px solid #1a1a26' }}
      >
        <p
          className="text-[8px] font-semibold tracking-[0.25em] uppercase mb-1.5"
          style={{ color: '#3a3a52', fontFamily: "'SF Mono', Menlo, monospace" }}
        >
          Media Library
        </p>
        <h2 className="text-sm font-semibold" style={{ color: '#5a5a72' }}>
          Assets
        </h2>
      </div>

      {/* Empty state */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 gap-4">
        {/* Icon placeholder */}
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center"
          style={{
            background: '#0f0f18',
            border: '1px solid #1e1e2c',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)',
          }}
        >
          {/* Stylized film frame icon using text */}
          <span style={{ fontSize: '22px', color: '#2a2a3e', lineHeight: 1 }}>▤</span>
        </div>

        <div className="text-center">
          <p className="text-xs font-medium mb-1" style={{ color: '#3a3a50' }}>
            Media Library
          </p>
          <p
            className="text-[10px]"
            style={{ color: '#22222e', fontFamily: "'SF Mono', Menlo, monospace" }}
          >
            Coming in Sprint 3
          </p>
        </div>
      </div>
    </div>
  )
}
