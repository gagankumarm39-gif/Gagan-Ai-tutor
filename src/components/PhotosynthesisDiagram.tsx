export default function PhotosynthesisDiagram({ zoom, playing, progress = 4 }: { zoom: number; playing: boolean; progress?: number }) {
  const stage = (n: number) => progress >= n ? 1 : 0.12;
  return <svg className={`diagram-svg photo-svg ${playing ? "diagram-playing" : ""}`} viewBox="0 0 760 390" role="img" aria-label="Photosynthesis: light energy drives water splitting in thylakoid membranes; carbon dioxide is fixed in the stroma to form carbohydrate; oxygen released comes from water." style={{ transform: `scale(${zoom})` }}>
    <defs>
      <marker id="photo-arrow-green" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto"><path d="M0 0 L9 4.5 L0 9" fill="none" stroke="#79d7b4" strokeWidth="1.6"/></marker>
      <marker id="photo-arrow-purple" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto"><path d="M0 0 L9 4.5 L0 9" fill="none" stroke="#c2aaff" strokeWidth="1.6"/></marker>
    </defs>
    <text x="380" y="27" textAnchor="middle" fill="#d7caf4" fontSize="11" letterSpacing="2" fontFamily="sans-serif">PHOTOSYNTHESIS · TWO LINKED STAGES</text>
    <g opacity={stage(1)} style={{ transition: "opacity .45s" }}>
      <circle cx="77" cy="104" r="29" fill="rgba(239,182,117,.14)" stroke="#efb675" strokeWidth="1.5"/><text x="77" y="108" textAnchor="middle" fill="#f4c791" fontSize="10">LIGHT</text>
      <line className={playing ? "force-arrow" : ""} x1="111" y1="104" x2="211" y2="120" stroke="#c2aaff" strokeWidth="1.8" markerEnd="url(#photo-arrow-purple)"/><text x="156" y="96" textAnchor="middle" fill="#cdbdff" fontSize="9">excites chlorophyll</text>
      <text x="125" y="179" textAnchor="middle" fill="#91dfc2" fontSize="10">H₂O</text>
      <line className={playing ? "force-arrow" : ""} x1="148" y1="174" x2="217" y2="151" stroke="#85dabc" strokeWidth="1.7" markerEnd="url(#photo-arrow-green)"/>
    </g>
    <ellipse cx="380" cy="169" rx="166" ry="105" fill="rgba(104,179,158,.06)" stroke="#75d6b2" strokeWidth="1.7"/><ellipse cx="380" cy="169" rx="156" ry="95" fill="none" stroke="rgba(117,214,178,.25)" strokeWidth="1"/>
    <text x="380" y="77" textAnchor="middle" fill="#96e3c8" fontSize="11">CHLOROPLAST</text>
    <g opacity={stage(1)} style={{ transition: "opacity .45s" }}>
      <rect x="238" y="106" width="133" height="92" rx="10" fill="rgba(176,151,231,.08)" stroke="rgba(193,167,238,.55)"/>
      <text x="304" y="123" textAnchor="middle" fill="#cbb9f0" fontSize="9">THYLAKOID MEMBRANE</text>
      {[0,1,2].map(i=><g key={i} fill="rgba(176,151,231,.2)" stroke="#c1a7ee" strokeWidth="1"><ellipse cx="280" cy={144+i*15} rx="25" ry="6"/><ellipse cx="328" cy={144+i*15} rx="25" ry="6"/></g>)}
      <text x="304" y="216" textAnchor="middle" fill="#b8a6e1" fontSize="9">Light reactions · ATP + NADPH</text>
    </g>
    <g opacity={stage(2)} style={{ transition: "opacity .45s" }}>
      <circle cx="455" cy="153" r="45" fill="rgba(117,214,178,.08)" stroke="#79d7b4" strokeWidth="1.2" strokeDasharray="4 4"/>
      <path d="M455 112 A41 41 0 0 1 494 158" fill="none" stroke="#79d7b4" strokeWidth="2" markerEnd="url(#photo-arrow-green)"/><path d="M493 167 A41 41 0 0 1 416 166" fill="none" stroke="#79d7b4" strokeWidth="2" markerEnd="url(#photo-arrow-green)"/>
      <text x="455" y="150" textAnchor="middle" fill="#a2e8ce" fontSize="10">CALVIN</text><text x="455" y="164" textAnchor="middle" fill="#a2e8ce" fontSize="9">CYCLE</text><text x="455" y="216" textAnchor="middle" fill="#b8a6e1" fontSize="9">Stroma · carbon fixation</text>
    </g>
    <g opacity={stage(2)} style={{ transition: "opacity .45s" }}><text x="623" y="113" textAnchor="middle" fill="#91dfc2" fontSize="11">CO₂</text><line className={playing ? "force-arrow" : ""} x1="590" y1="119" x2="510" y2="137" stroke="#85dabc" strokeWidth="1.7" markerEnd="url(#photo-arrow-green)"/><text x="628" y="171" textAnchor="middle" fill="#f4c791" fontSize="10">Carbohydrate</text><line x1="500" y1="168" x2="575" y2="168" stroke="#efb675" strokeWidth="1.7" markerEnd="url(#photo-arrow-purple)"/></g>
    <g opacity={stage(3)} style={{ transition: "opacity .45s" }}><text x="193" y="218" textAnchor="middle" fill="#f4c791" fontSize="9">O₂ released</text><text x="194" y="231" textAnchor="middle" fill="#9a8ba7" fontSize="8">from H₂O splitting</text><line x1="216" y1="190" x2="166" y2="214" stroke="#efb675" strokeWidth="1.6" markerEnd="url(#photo-arrow-purple)"/></g>
    <rect x="104" y="278" width="552" height="45" rx="7" fill="rgba(174,151,246,.07)" stroke="rgba(174,151,246,.17)"/><text x="380" y="297" textAnchor="middle" fill="#d5c7ef" fontSize="11" fontFamily="sans-serif">6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂</text><text x="380" y="313" textAnchor="middle" fill="#a99bb9" fontSize="8" fontFamily="sans-serif">Simplified overall equation · O₂ atoms evolved originate in water</text>
  </svg>;
}
