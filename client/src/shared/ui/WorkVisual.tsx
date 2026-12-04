// Ілюстрація приміщення до і після робіт. Генерується з ключа угоди, без зовнішніх фото.
const palettes = [
  ['#dfe7ea', '#c7d3d8', '#9fb3bb'],
  ['#efe6d8', '#ddcdb5', '#b9a27f'],
  ['#e4e8ef', '#cfd6e2', '#8f9fb8'],
  ['#e9ece6', '#d2d9cc', '#a3b297'],
];

export function WorkVisual({ visual, stage, label }: { visual: string; stage: 'before' | 'after'; label: string }) {
  const [kind, v] = visual.split('-');
  const p = palettes[Number(v) % palettes.length] ?? palettes[0];
  const id = `${visual}-${stage}`;

  return (
    <svg viewBox="0 0 160 120" role="img" aria-label={label} preserveAspectRatio="xMidYMid slice" style={{ width: '100%', height: '100%' }}>
      <defs>
        <pattern id={`tile-${id}`} width={kind === 'tile' && Number(v) % 2 ? 20 : 16} height={kind === 'tile' && Number(v) % 2 ? 10 : 16} patternUnits="userSpaceOnUse">
          <rect width="100%" height="100%" fill={p[0]} />
          <path d="M0 0H40M0 0V40" stroke="#fff" strokeWidth="1.2" />
        </pattern>
        <pattern id={`plank-${id}`} width="40" height="10" patternUnits="userSpaceOnUse">
          <rect width="40" height="10" fill="#c9a77c" />
          <path d="M0 0H40M28 0V10" stroke="#a8865d" strokeWidth="0.8" />
        </pattern>
      </defs>

      {stage === 'before' ? (
        <g>
          <rect width="160" height="120" fill="#b9b6ae" />
          <rect y="88" width="160" height="32" fill="#8f8b82" />
          <path d="M20 20l12 18-6 14M110 10l-8 22 10 12M70 60l14 6" stroke="#8a867d" strokeWidth="1.2" fill="none" />
          <rect x="44" y="30" width="26" height="18" fill="#a9a59c" />
          <rect x="96" y="54" width="34" height="14" fill="#c6c2b9" />
          {kind === 'plumbing' && <path d="M30 120V70h40M70 70v-8" stroke="#6f7a80" strokeWidth="4" fill="none" />}
          {kind === 'electric' && <path d="M20 40h60v30h50" stroke="#5a5a5a" strokeWidth="1.5" strokeDasharray="4 3" fill="none" />}
          {kind === 'drywall' && [20, 50, 80, 110, 140].map((x) => <rect key={x} x={x} y="0" width="4" height="88" fill="#9aa0a6" />)}
          <circle cx="136" cy="100" r="5" fill="#a19d94" />
          <rect x="12" y="96" width="22" height="10" fill="#7c786f" />
        </g>
      ) : (
        <g>
          {kind === 'tile' && (
            <>
              <rect width="160" height="88" fill={`url(#tile-${id})`} />
              <rect y="88" width="160" height="32" fill={p[2]} />
              <path d="M0 88H160" stroke="#fff" strokeWidth="1.5" />
              <rect x="100" y="52" width="40" height="22" rx="10" fill="#fff" stroke={p[1]} />
              <rect x="114" y="40" width="12" height="8" rx="2" fill="#d5dade" />
            </>
          )}
          {kind === 'paint' && (
            <>
              <rect width="160" height="88" fill={p[1]} />
              <rect y="88" width="160" height="32" fill="#d9cbb5" />
              <rect x="20" y="22" width="34" height="26" fill="#fff" stroke={p[2]} strokeWidth="2" />
              <rect x="96" y="56" width="46" height="32" rx="4" fill={p[2]} />
            </>
          )}
          {kind === 'floor' && (
            <>
              <rect width="160" height="70" fill={p[0]} />
              <rect y="70" width="160" height="50" fill={`url(#plank-${id})`} />
              <rect y="68" width="160" height="3" fill="#fff" />
            </>
          )}
          {kind === 'electric' && (
            <>
              <rect width="160" height="88" fill={p[0]} />
              <rect y="88" width="160" height="32" fill="#cdb898" />
              {[30, 80, 130].map((x) => (
                <g key={x}>
                  <circle cx={x} cy="10" r="5" fill="#fff6d8" />
                  <circle cx={x} cy="10" r="12" fill="#fff6d8" opacity="0.35" />
                </g>
              ))}
              <rect x="40" y="60" width="12" height="12" rx="2" fill="#fff" stroke={p[2]} />
              <rect x="58" y="60" width="12" height="12" rx="2" fill="#fff" stroke={p[2]} />
            </>
          )}
          {kind === 'plumbing' && (
            <>
              <rect width="160" height="88" fill={`url(#tile-${id})`} />
              <rect y="88" width="160" height="32" fill={p[2]} />
              <rect x="40" y="56" width="50" height="16" rx="6" fill="#fff" stroke={p[1]} />
              <path d="M65 56v-10h8" stroke="#9aa4aa" strokeWidth="3" fill="none" />
              <rect x="112" y="40" width="26" height="48" rx="4" fill="#fff" stroke={p[1]} />
            </>
          )}
          {kind === 'drywall' && (
            <>
              <rect width="160" height="88" fill={p[0]} />
              <rect y="88" width="160" height="32" fill="#d4c3a8" />
              <rect x="0" y="0" width="160" height="12" fill={p[1]} />
              <rect x="50" y="24" width="60" height="40" fill={p[1]} />
              <rect x="50" y="62" width="60" height="2" fill="#ffe7a8" />
            </>
          )}
        </g>
      )}
    </svg>
  );
}
