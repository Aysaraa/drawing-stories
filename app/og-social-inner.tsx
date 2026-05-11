/** Shared JSX for `opengraph-image` and `twitter-image` (next/og). */
export function SocialPreviewCard() {
  return (
    <div
      style={{
        height: '100%',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #F59E0B 0%, #EA580C 50%, #F97316 100%)',
        fontFamily: 'ui-sans-serif, system-ui, sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 28,
          marginBottom: 28,
        }}
      >
        <span style={{ fontSize: 88, lineHeight: 1 }}>🎨</span>
        <span
          style={{
            fontSize: 76,
            fontWeight: 800,
            color: 'white',
            letterSpacing: -3,
            lineHeight: 1.05,
          }}
        >
          Drawing Stories
        </span>
      </div>
      <p
        style={{
          fontSize: 34,
          color: 'rgba(255,255,255,0.96)',
          fontWeight: 500,
          margin: 0,
          textAlign: 'center',
          maxWidth: 920,
          lineHeight: 1.35,
        }}
      >
        Every drawing tells a story — we help you hear it.
      </p>
    </div>
  )
}
