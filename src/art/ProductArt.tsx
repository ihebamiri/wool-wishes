import { useId, type ReactNode } from 'react';
import type { ArtKey } from '../lib/types';
import { colorHex } from '../lib/shop';

const INK = '#2c4a33';
const S = { stroke: INK, strokeWidth: 4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

/**
 * Hand-drawn illustrations of her crochet pieces. Used as a cute placeholder
 * until real photos are uploaded from the admin space.
 */
export function ProductArt({ art, colors = [], className }: { art: ArtKey | null; colors?: string[]; className?: string }) {
  const raw = useId();
  const id = 'st' + raw.replace(/[^a-zA-Z0-9]/g, '');
  const c = (i: number, fallback: string) => (colors[i] ? colorHex(colors[i]) : fallback);
  // bags: a one-colour bag gets its handle/bottom in that same colour
  const bag2 = (fallback: string) => (colors.length === 1 ? c(0, fallback) : c(1, fallback));
  const stitch = `url(#${id})`;

  const drawings: Record<ArtKey, ReactNode> = {
    bag: (
      <>
        <path d="M68 78 C66 26 134 26 132 78" fill="none" stroke={INK} strokeWidth="14" strokeLinecap="round" />
        <path d="M68 78 C66 26 134 26 132 78" fill="none" stroke={bag2('#d9b98a')} strokeWidth="7" strokeLinecap="round" />
        <path d="M38 76 H162 L152 168 Q150 180 138 180 H62 Q50 180 48 168 Z" fill={c(0, '#a9cfe8')} {...S} />
        <path d="M44 128 H156 L152 168 Q150 180 138 180 H62 Q50 180 48 168 Z" fill={bag2('#d9b98a')} {...S} />
        <path d="M38 76 H162 L152 168 Q150 180 138 180 H62 Q50 180 48 168 Z" fill={stitch} />
        <g transform="translate(132 102)">
          <Flower />
        </g>
      </>
    ),
    'granny-bag': (
      <>
        <path d="M60 70 C60 20 140 20 140 70" fill="none" stroke={INK} strokeWidth="13" strokeLinecap="round" />
        <path d="M60 70 C60 20 140 20 140 70" fill="none" stroke={c(1, '#6b4532')} strokeWidth="6" strokeLinecap="round" />
        {[0, 1].map((row) =>
          [0, 1].map((col) => (
            <g key={`${row}${col}`} transform={`translate(${46 + col * 54} ${66 + row * 54})`}>
              <rect width="54" height="54" rx="6" fill={c(1, '#6b4532')} {...S} />
              <rect x="9" y="9" width="36" height="36" rx="4" fill={c(2, '#d9a43a')} stroke="none" />
              <rect x="17" y="17" width="20" height="20" rx="3" fill={c(0, '#fbf5e6')} stroke="none" />
              <rect x="23" y="23" width="8" height="8" rx="2" fill={c(1, '#6b4532')} stroke="none" />
            </g>
          )),
        )}
        <rect x="46" y="66" width="108" height="108" rx="8" fill={stitch} />
        <rect x="46" y="66" width="108" height="108" rx="8" fill="none" {...S} />
      </>
    ),
    cherry: (
      <>
        <circle cx="100" cy="30" r="13" fill="none" stroke="#9aa59c" strokeWidth="5" />
        <path d="M100 43 V60" stroke="#9aa59c" strokeWidth="5" />
        <path d="M100 62 C92 90 70 104 66 128" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
        <path d="M100 62 C92 90 70 104 66 128" fill="none" stroke="#4f9a45" strokeWidth="4" strokeLinecap="round" />
        <path d="M100 62 C110 92 128 104 134 128" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
        <path d="M100 62 C110 92 128 104 134 128" fill="none" stroke="#4f9a45" strokeWidth="4" strokeLinecap="round" />
        <path d="M100 62 C116 48 140 52 148 64 C132 76 112 74 100 62 Z" fill="#5fae52" {...S} />
        <path d="M100 62 C84 46 62 50 56 62 C70 74 90 74 100 62 Z" fill="#5fae52" {...S} />
        <circle cx="64" cy="146" r="28" fill={c(0, '#c8272f')} {...S} />
        <circle cx="136" cy="146" r="28" fill={c(0, '#c8272f')} {...S} />
        <circle cx="64" cy="146" r="28" fill={stitch} />
        <circle cx="136" cy="146" r="28" fill={stitch} />
        <ellipse cx="54" cy="136" rx="6" ry="4" fill="#fff" opacity="0.7" />
        <ellipse cx="126" cy="136" rx="6" ry="4" fill="#fff" opacity="0.7" />
      </>
    ),
    bunny: (
      <>
        <path d="M58 70 C30 76 22 130 40 148 C52 142 62 112 72 86 Z" fill={c(0, '#ffffff')} {...S} />
        <path d="M142 70 C170 76 178 130 160 148 C148 142 138 112 128 86 Z" fill={c(0, '#ffffff')} {...S} />
        <path d="M54 88 C40 100 38 124 44 136 C52 128 58 110 62 94 Z" fill="#f7c9d3" />
        <path d="M146 88 C160 100 162 124 156 136 C148 128 142 110 138 94 Z" fill="#f7c9d3" />
        <ellipse cx="100" cy="150" rx="40" ry="34" fill={c(0, '#ffffff')} {...S} />
        <ellipse cx="100" cy="96" rx="48" ry="40" fill={c(0, '#ffffff')} {...S} />
        <ellipse cx="100" cy="96" rx="48" ry="40" fill={stitch} />
        <ellipse cx="82" cy="98" rx="5" ry="6.5" fill={INK} />
        <ellipse cx="118" cy="98" rx="5" ry="6.5" fill={INK} />
        <ellipse cx="72" cy="112" rx="8" ry="5" fill="#f7b9c6" />
        <ellipse cx="128" cy="112" rx="8" ry="5" fill="#f7b9c6" />
        <path d="M95 108 L105 108 L100 113 Z" fill="#ec8fa3" />
        <path d="M100 150 C88 136 72 146 80 160 C86 170 100 176 100 176 C100 176 114 170 120 160 C128 146 112 136 100 150 Z" fill={c(1, '#f6c9d2')} {...S} />
      </>
    ),
    daisy: (
      <>
        <rect x="34" y="96" width="132" height="14" rx="7" fill="#d7d7d7" {...S} />
        {[62, 138].map((x) => (
          <g key={x} transform={`translate(${x} 102)`}>
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <ellipse key={a} cx="0" cy="-26" rx="16" ry="22" fill={c(0, '#ffffff')} transform={`rotate(${a})`} {...S} />
            ))}
            <circle r="18" fill={c(1, '#f7df8f')} {...S} />
            <circle r="18" fill={stitch} />
          </g>
        ))}
      </>
    ),
    bow: (
      <>
        <circle cx="100" cy="30" r="13" fill="none" stroke="#9aa59c" strokeWidth="5" />
        <path d="M100 43 V64" stroke="#9aa59c" strokeWidth="5" />
        <path d="M92 110 L70 176 L88 168 L98 182 L104 112 Z" fill={c(0, '#c9737d')} {...S} />
        <path d="M108 110 L130 176 L112 168 L102 182 L96 112 Z" fill={c(0, '#c9737d')} {...S} />
        <path d="M100 100 C74 62 34 66 34 98 C34 132 74 134 100 106 Z" fill={c(0, '#c9737d')} {...S} />
        <path d="M100 100 C126 62 166 66 166 98 C166 132 126 134 100 106 Z" fill={c(0, '#c9737d')} {...S} />
        <path d="M100 100 C74 62 34 66 34 98 C34 132 74 134 100 106 C126 134 166 132 166 98 C166 66 126 62 100 100 Z" fill={stitch} />
        <rect x="86" y="86" width="28" height="34" rx="10" fill={c(0, '#c9737d')} {...S} />
      </>
    ),
    'moon-star': (
      <>
        <circle cx="70" cy="26" r="12" fill="none" stroke="#9aa59c" strokeWidth="5" />
        <path d="M70 38 C70 70 60 90 72 112 C84 134 112 120 130 96" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
        <path d="M70 38 C70 70 60 90 72 112 C84 134 112 120 130 96" fill="none" stroke={c(1, '#f7df8f')} strokeWidth="4" strokeLinecap="round" />
        <path d="M70 112 C70 140 66 150 70 160" fill="none" stroke={INK} strokeWidth="3" />
        <path d="M130 62 L138 82 L160 84 L143 98 L149 120 L130 108 L111 120 L117 98 L100 84 L122 82 Z" fill={c(1, '#f7df8f')} {...S} />
        <path d="M130 62 L138 82 L160 84 L143 98 L149 120 L130 108 L111 120 L117 98 L100 84 L122 82 Z" fill={stitch} />
        <path d="M86 142 C66 146 56 170 68 186 C52 182 42 164 48 148 C54 132 72 130 86 142 Z" fill={c(0, '#a9cfe8')} {...S} />
      </>
    ),
    sunflower: (
      <>
        {Array.from({ length: 12 }, (_, i) => i * 30).map((a) => (
          <ellipse key={a} cx="100" cy="46" rx="15" ry="26" fill={c(1, '#f7df8f')} transform={`rotate(${a} 100 100)`} {...S} />
        ))}
        <circle cx="100" cy="100" r="42" fill={c(0, '#6b4532')} {...S} />
        <circle cx="100" cy="100" r="42" fill={stitch} />
        <circle cx="100" cy="100" r="28" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="3 7" opacity="0.4" />
      </>
    ),
    top: (
      <>
        <path d="M64 38 L44 50 L18 120 L40 128 L58 84 L62 176 H138 L142 84 L160 128 L182 120 L156 50 L136 38 Q100 62 64 38 Z" fill={c(0, '#fbf5e6')} {...S} />
        <path d="M64 38 L44 50 L18 120 L40 128 L58 84 L62 176 H138 L142 84 L160 128 L182 120 L156 50 L136 38 Q100 62 64 38 Z" fill={stitch} />
        <path d="M28 94 L48 102 M24 106 L44 114" stroke={c(1, '#3b4f8a')} strokeWidth="7" strokeLinecap="round" />
        <path d="M172 94 L152 102 M176 106 L156 114" stroke={c(1, '#3b4f8a')} strokeWidth="7" strokeLinecap="round" />
        <path d="M62 160 H138" stroke={INK} strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />
      </>
    ),
    'heart-blanket': (
      <>
        <rect x="28" y="28" width="144" height="144" rx="12" fill={c(0, '#ffffff')} {...S} />
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((col) => (
            <path
              key={`${r}${col}`}
              transform={`translate(${52 + col * 48} ${56 + r * 48}) scale(0.9)`}
              d="M0 8 C-10 -6 -26 2 -18 16 C-12 24 0 30 0 30 C0 30 12 24 18 16 C26 2 10 -6 0 8 Z"
              fill={c(1, '#c8272f')}
              stroke={INK}
              strokeWidth="3"
              strokeLinejoin="round"
            />
          )),
        )}
        <path d="M76 28 V172 M124 28 V172 M28 76 H172 M28 124 H172" stroke={INK} strokeWidth="2" opacity="0.25" />
        <rect x="28" y="28" width="144" height="144" rx="12" fill={stitch} />
      </>
    ),
    bookmark: (
      <>
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${44 + i * 42} ${30 + (i % 2) * 10}) rotate(${(i - 1) * 6})`}>
            <rect width="32" height="110" rx="6" fill={c(i, ['#c9a77f', '#ffffff', '#c8272f'][i])} {...S} />
            <rect width="32" height="110" rx="6" fill={stitch} />
            <path d="M16 110 C16 130 10 140 16 156" fill="none" stroke={INK} strokeWidth="3" />
            <path d="M10 150 L16 168 L22 150 Z" fill={c(i, ['#c9a77f', '#ffffff', '#c8272f'][i])} {...S} strokeWidth={3} />
          </g>
        ))}
      </>
    ),
    yarn: (
      <>
        <path d="M150 140 Q182 150 170 172 Q160 186 184 182" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <circle cx="100" cy="104" r="62" fill={c(0, '#b9d7a5')} {...S} />
        <g fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" opacity="0.5">
          <path d="M52 70 Q108 98 84 164" />
          <path d="M74 50 Q132 84 118 165" />
          <path d="M106 43 Q156 84 148 140" />
          <path d="M42 110 Q86 116 104 166" />
        </g>
        <path d="M40 30 L150 150" stroke={INK} strokeWidth="9" strokeLinecap="round" />
        <path d="M40 30 L150 150" stroke="#f7c9d3" strokeWidth="4" strokeLinecap="round" />
      </>
    ),
  };

  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <defs>
        <pattern id={id} width="9" height="8" patternUnits="userSpaceOnUse">
          <path d="M1.5 1.8 L4.5 6 L7.5 1.8" fill="none" stroke={INK} strokeWidth="1.1" strokeLinecap="round" opacity="0.2" />
        </pattern>
      </defs>
      {drawings[art ?? 'yarn']}
    </svg>
  );
}

function Flower() {
  return (
    <g stroke={INK} strokeWidth="3">
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-9" rx="6" ry="8" fill="#fff" transform={`rotate(${a})`} />
      ))}
      <circle r="5" fill="#f7df8f" />
    </g>
  );
}
