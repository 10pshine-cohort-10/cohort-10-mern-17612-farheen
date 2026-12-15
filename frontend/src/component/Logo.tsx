// Quick Notes logo: timber tile with a cream note sheet (folded corner) and a quick pen stroke, + wordmark.
// Inline SVG instead of an <img src="logo.svg">, because only inline SVG can use the page's Cinzel web font.
// The same mark is in public/favicon.svg for the browser tab.
function Logo({height = 40, iconOnly = false}: {height?: number; iconOnly?: boolean}) {
  return (
    <svg viewBox={iconOnly ? "0 0 36 48" : "0 0 232 48"} height={height} role="img" aria-label="Quick Notes" className="logo">
      <title>Quick Notes</title>
      {/* mark */}
      <rect x="1" y="7" width="34" height="34" rx="9" fill="#7a4e2d" />
      <path d="M10 14h12l5 5v15a1 1 0 0 1-1 1H10a1 1 0 0 1-1-1V15a1 1 0 0 1 1-1z" fill="#f8f3eb" />
      <path d="M22 14v4a1 1 0 0 0 1 1h4z" fill="#c49a6c" />
      <path d="M13 23h8M13 27.5h5" stroke="#7a4e2d" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M17 33.5l9.5-9.5" stroke="#c49a6c" strokeWidth="2.4" strokeLinecap="round" />
      {!iconOnly && <text className="logo-wordmark" x="46" y="33" textLength="178" lengthAdjust="spacing"
        fontFamily="Cinzel, Georgia, serif" fontWeight="700" fontSize="26" fill="#7a4e2d">
        Quick Notes
      </text>}
    </svg>
  );
}
export default Logo;
