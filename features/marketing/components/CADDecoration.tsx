export function CADDecoration() {
  const dots: { x: number; y: number }[] = [];
  for (let x = 0; x <= 900; x += 45) {
    for (let y = 0; y <= 520; y += 45) {
      dots.push({ x, y });
    }
  }

  const corners: [number, number][] = [
    [240, 80], [660, 80], [660, 145], [500, 145],
    [500, 380], [400, 380], [400, 145], [240, 145],
  ];

  const midMarkers: [number, number][] = [
    [450, 80], [660, 112], [450, 380], [240, 112],
    [500, 262], [400, 262],
  ];

  return (
    <svg
      viewBox="0 0 900 520"
      width="100%"
      height="100%"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <marker id="lp-arr" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
          <path d="M0 0 L5 2.5 L0 5 Z" fill="rgba(255,255,255,0.15)" />
        </marker>
        <marker id="lp-arr-r" markerWidth="5" markerHeight="5" refX="1" refY="2.5" orient="auto-start-reverse">
          <path d="M0 0 L5 2.5 L0 5 Z" fill="rgba(255,255,255,0.15)" />
        </marker>
      </defs>

      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r="0.9" fill="rgba(255,255,255,0.055)" />
      ))}

      <line x1="170" y1="112" x2="730" y2="112" stroke="rgba(255,255,255,0.04)" strokeWidth="0.75" strokeDasharray="10 4 2 4" />
      <line x1="450" y1="36" x2="450" y2="432" stroke="rgba(255,255,255,0.04)" strokeWidth="0.75" strokeDasharray="10 4 2 4" />
      <line x1="320" y1="56" x2="320" y2="164" stroke="rgba(255,255,255,0.035)" strokeWidth="0.75" strokeDasharray="10 4 2 4" />
      <line x1="580" y1="56" x2="580" y2="164" stroke="rgba(75,124,243,0.18)" strokeWidth="0.75" strokeDasharray="10 4 2 4" />

      <path
        d="M 240 80 L 660 80 L 660 145 L 500 145 L 500 380 L 400 380 L 400 145 L 240 145 Z"
        stroke="rgba(255,255,255,0.13)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      <circle cx="320" cy="112" r="22" stroke="rgba(255,255,255,0.10)" strokeWidth="1.25" />
      <line x1="286" y1="112" x2="354" y2="112" stroke="rgba(255,255,255,0.065)" strokeWidth="0.75" strokeDasharray="6 3 1.5 3" />
      <line x1="320" y1="78" x2="320" y2="146" stroke="rgba(255,255,255,0.065)" strokeWidth="0.75" strokeDasharray="6 3 1.5 3" />

      <circle cx="580" cy="112" r="22" stroke="rgba(75,124,243,0.08)" strokeWidth="9" />
      <circle cx="580" cy="112" r="22" stroke="rgba(75,124,243,0.45)" strokeWidth="1.5" />
      <line x1="546" y1="112" x2="614" y2="112" stroke="rgba(75,124,243,0.27)" strokeWidth="0.75" strokeDasharray="6 3 1.5 3" />
      <line x1="580" y1="78" x2="580" y2="146" stroke="rgba(75,124,243,0.27)" strokeWidth="0.75" strokeDasharray="6 3 1.5 3" />

      {corners.map(([x, y], i) => (
        <circle key={`c${i}`} cx={x} cy={y} r="2.5" stroke="rgba(255,255,255,0.17)" strokeWidth="0.75" />
      ))}

      {midMarkers.map(([x, y], i) => (
        <g key={`m${i}`}>
          <line x1={x - 4} y1={y} x2={x + 4} y2={y} stroke="rgba(255,255,255,0.10)" strokeWidth="0.75" />
          <line x1={x} y1={y - 4} x2={x} y2={y + 4} stroke="rgba(255,255,255,0.10)" strokeWidth="0.75" />
        </g>
      ))}

      <line x1="240" y1="418" x2="660" y2="418" stroke="rgba(255,255,255,0.11)" strokeWidth="0.75" markerStart="url(#lp-arr-r)" markerEnd="url(#lp-arr)" />
      <line x1="240" y1="396" x2="240" y2="423" stroke="rgba(255,255,255,0.08)" strokeWidth="0.5" />
      <line x1="660" y1="396" x2="660" y2="423" stroke="rgba(255,255,255,0.08)" strokeWidth="0.5" />
      <text x="450" y="433" textAnchor="middle" fontFamily="'DM Mono', monospace" fontSize="9.5" fill="rgba(255,255,255,0.18)">420.0</text>

      <line x1="698" y1="80" x2="698" y2="380" stroke="rgba(255,255,255,0.11)" strokeWidth="0.75" markerStart="url(#lp-arr-r)" markerEnd="url(#lp-arr)" />
      <line x1="663" y1="80" x2="703" y2="80" stroke="rgba(255,255,255,0.08)" strokeWidth="0.5" />
      <line x1="663" y1="380" x2="703" y2="380" stroke="rgba(255,255,255,0.08)" strokeWidth="0.5" />
      <text x="716" y="234" textAnchor="start" fontFamily="'DM Mono', monospace" fontSize="9.5" fill="rgba(255,255,255,0.18)">300.0</text>

      <line x1="400" y1="448" x2="500" y2="448" stroke="rgba(255,255,255,0.09)" strokeWidth="0.75" markerStart="url(#lp-arr-r)" markerEnd="url(#lp-arr)" />
      <line x1="400" y1="382" x2="400" y2="453" stroke="rgba(255,255,255,0.07)" strokeWidth="0.5" />
      <line x1="500" y1="382" x2="500" y2="453" stroke="rgba(255,255,255,0.07)" strokeWidth="0.5" />
      <text x="450" y="464" textAnchor="middle" fontFamily="'DM Mono', monospace" fontSize="9" fill="rgba(255,255,255,0.14)">100.0</text>

      <line x1="598" y1="92" x2="644" y2="51" stroke="rgba(75,124,243,0.35)" strokeWidth="0.75" />
      <line x1="644" y1="51" x2="712" y2="51" stroke="rgba(75,124,243,0.35)" strokeWidth="0.75" />
      <text x="718" y="55" fontFamily="'DM Mono', monospace" fontSize="10" fill="rgba(75,124,243,0.55)">⌀44.0</text>

      <g transform="translate(76,458)">
        <line x1="0" y1="0" x2="22" y2="0" stroke="rgba(255,255,255,0.12)" strokeWidth="0.75" markerEnd="url(#lp-arr)" />
        <line x1="0" y1="0" x2="0" y2="-22" stroke="rgba(255,255,255,0.12)" strokeWidth="0.75" markerEnd="url(#lp-arr)" />
        <circle cx="0" cy="0" r="2" fill="rgba(255,255,255,0.14)" />
        <text x="26" y="4" fontFamily="'DM Mono', monospace" fontSize="8" fill="rgba(255,255,255,0.11)">X</text>
        <text x="-14" y="-25" fontFamily="'DM Mono', monospace" fontSize="8" fill="rgba(255,255,255,0.11)">Y</text>
      </g>

      <g>
        <rect x="734" y="442" width="138" height="58" stroke="rgba(255,255,255,0.08)" strokeWidth="0.5" />
        <line x1="734" y1="458" x2="872" y2="458" stroke="rgba(255,255,255,0.05)" strokeWidth="0.5" />
        <line x1="734" y1="474" x2="872" y2="474" stroke="rgba(255,255,255,0.05)" strokeWidth="0.5" />
        <line x1="803" y1="442" x2="803" y2="500" stroke="rgba(255,255,255,0.05)" strokeWidth="0.5" />
        <text x="740" y="453" fontFamily="'DM Mono', monospace" fontSize="6.5" fill="rgba(255,255,255,0.10)">DWG NO.</text>
        <text x="740" y="470" fontFamily="'DM Mono', monospace" fontSize="8" fill="rgba(255,255,255,0.20)">BRACKET-01</text>
        <text x="810" y="453" fontFamily="'DM Mono', monospace" fontSize="6.5" fill="rgba(255,255,255,0.10)">SCALE</text>
        <text x="810" y="470" fontFamily="'DM Mono', monospace" fontSize="8" fill="rgba(255,255,255,0.20)">1:1</text>
        <text x="740" y="490" fontFamily="'DM Mono', monospace" fontSize="6.5" fill="rgba(255,255,255,0.09)">drawCAD</text>
        <text x="810" y="490" fontFamily="'DM Mono', monospace" fontSize="6.5" fill="rgba(255,255,255,0.09)">REV A</text>
      </g>
    </svg>
  );
}
