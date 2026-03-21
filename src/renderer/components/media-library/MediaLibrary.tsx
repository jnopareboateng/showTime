export default function MediaLibrary(): JSX.Element {
  return (
    <div className="h-full flex flex-col">
      <div className="flex-shrink-0 px-3 py-3" style={{ borderBottom: '1px solid #1a1a26' }}>
        <p
          className="text-[8px] font-semibold tracking-[0.25em] uppercase mb-1.5"
          style={{ color: '#3a3a52', fontFamily: "'SF Mono', Menlo, monospace" }}
        >
          Media Library
        </p>
        <h2 className="text-sm font-semibold" style={{ color: '#c4d4ef' }}>
          Assets
        </h2>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center gap-4 px-5 text-center">
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center"
          style={{
            background: 'rgba(11, 18, 33, 0.82)',
            border: '1px solid rgba(54, 77, 114, 0.26)',
            color: '#4f6387',
          }}
        >
          <span style={{ fontSize: '18px', lineHeight: 1 }}>[]</span>
        </div>
        <div>
          <p className="text-[13px] font-semibold" style={{ color: '#dce8ff' }}>
            Media drawer standby
          </p>
          <p className="mt-2 text-[11px] leading-5" style={{ color: '#7390bc' }}>
            Keep this hidden by default. Open it only when you need logos, stills, or background media.
          </p>
        </div>
      </div>
    </div>
  )
}
