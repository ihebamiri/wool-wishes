import type { CSSProperties, SVGProps } from 'react';

const INK = '#2c4a33';
const PINK = '#f7b9c6';
const PINK_DEEP = '#ec8fa3';

type Look = { lookX?: number; lookY?: number };

/* ------------------------------------------------------------------ */
/*  Paw print                                                          */
/* ------------------------------------------------------------------ */
export function Paw(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" {...props}>
      <g fill="currentColor">
        <path d="M20 21.5c-5.6 0-10.5 4.6-10.5 8.8 0 3.4 2.6 4.9 5.3 4.9 2.2 0 3.4-1 5.2-1s3 1 5.2 1c2.7 0 5.3-1.5 5.3-4.9 0-4.2-4.9-8.8-10.5-8.8z" />
        <ellipse cx="8.6" cy="16.5" rx="3.5" ry="4.6" transform="rotate(-24 8.6 16.5)" />
        <ellipse cx="15.6" cy="10.2" rx="3.6" ry="4.8" transform="rotate(-8 15.6 10.2)" />
        <ellipse cx="24.4" cy="10.2" rx="3.6" ry="4.8" transform="rotate(8 24.4 10.2)" />
        <ellipse cx="31.4" cy="16.5" rx="3.5" ry="4.6" transform="rotate(24 31.4 16.5)" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Sitting cat                                                        */
/* ------------------------------------------------------------------ */
export function Cat({
  fur = '#fffaf0',
  bow = true,
  lookX = 0,
  lookY = 0,
  className,
  style,
}: { fur?: string; bow?: boolean; className?: string; style?: CSSProperties } & Look) {
  const px = Math.max(-1, Math.min(1, lookX)) * 3.2;
  const py = Math.max(-1, Math.min(1, lookY)) * 2.6;
  const silhouette = (
    <>
      <path d="M58 188 C50 150 62 118 100 116 C138 118 150 150 142 188 Z" />
      <path d="M50 78 L55 30 Q57 21 65 26 L94 52 Z" />
      <path d="M150 78 L145 30 Q143 21 135 26 L106 52 Z" />
      <ellipse cx="100" cy="92" rx="55" ry="44" />
    </>
  );
  return (
    <svg viewBox="0 0 200 200" className={className} style={style} aria-hidden="true">
      {/* tail */}
      <path d="M136 182 C178 184 190 150 174 128 C166 117 172 104 184 108" fill="none" stroke={INK} strokeWidth="22" strokeLinecap="round" />
      <path d="M136 182 C178 184 190 150 174 128 C166 117 172 104 184 108" fill="none" stroke={fur} strokeWidth="13" strokeLinecap="round" />
      {/* outline pass then fill pass = one clean merged silhouette */}
      <g fill={INK} stroke={INK} strokeWidth="10" strokeLinejoin="round">{silhouette}</g>
      <g fill={fur}>{silhouette}</g>
      {/* belly */}
      <ellipse cx="100" cy="160" rx="24" ry="22" fill="#ffffff" opacity="0.75" />
      {/* inner ears */}
      <path d="M60 64 L62 38 L82 54 Z" fill={PINK} />
      <path d="M140 64 L138 38 L118 54 Z" fill={PINK} />
      {/* cheeks */}
      <ellipse cx="66" cy="108" rx="10" ry="6" fill={PINK} opacity="0.85" />
      <ellipse cx="134" cy="108" rx="10" ry="6" fill={PINK} opacity="0.85" />
      {/* eyes */}
      <g className="blink">
        <g style={{ transform: `translate(${px}px, ${py}px)`, transition: 'transform .25s ease-out' }}>
          <ellipse cx="79" cy="92" rx="7" ry="8.5" fill={INK} />
          <ellipse cx="121" cy="92" rx="7" ry="8.5" fill={INK} />
          <circle cx="81.5" cy="88.5" r="2.4" fill="#fff" />
          <circle cx="123.5" cy="88.5" r="2.4" fill="#fff" />
        </g>
      </g>
      {/* nose + mouth */}
      <path d="M95.5 103 L104.5 103 L100 108.5 Z" fill={PINK_DEEP} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M90 111 Q95 117 100 111.5 Q105 117 110 111" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {/* whiskers */}
      <g stroke={INK} strokeWidth="2.6" strokeLinecap="round">
        <path d="M58 99 L37 94" />
        <path d="M58 106 L38 108" />
        <path d="M142 99 L163 94" />
        <path d="M142 106 L162 108" />
      </g>
      {/* front paws */}
      <g fill={fur} stroke={INK} strokeWidth="4.5">
        <ellipse cx="83" cy="185" rx="14" ry="9" />
        <ellipse cx="117" cy="185" rx="14" ry="9" />
      </g>
      <g stroke={INK} strokeWidth="2.4" strokeLinecap="round">
        <path d="M79 181 v6" />
        <path d="M87 181 v6" />
        <path d="M113 181 v6" />
        <path d="M121 181 v6" />
      </g>
      {bow && <Bow x={57} y={44} />}
    </svg>
  );
}

function Bow({ x, y, color = '#f39bb0' }: { x: number; y: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(-18)`} stroke={INK} strokeWidth="3.5" strokeLinejoin="round">
      <path d="M0 0 L-18 -11 Q-22 0 -18 11 Z" fill={color} />
      <path d="M0 0 L18 -11 Q22 0 18 11 Z" fill={color} />
      <circle cx="0" cy="0" r="5" fill={color} />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/*  Cat peeking over an edge (head + paws only)                        */
/* ------------------------------------------------------------------ */
export function CatPeek({ fur = '#fffaf0', className, style, lookX = 0, lookY = 0 }: { fur?: string; className?: string; style?: CSSProperties } & Look) {
  const px = Math.max(-1, Math.min(1, lookX)) * 3;
  const py = Math.max(-1, Math.min(1, lookY)) * 2;
  const silhouette = (
    <>
      <path d="M48 70 L53 22 Q55 13 63 18 L92 44 Z" />
      <path d="M152 70 L147 22 Q145 13 137 18 L108 44 Z" />
      <path d="M44 120 C40 80 64 50 100 50 C136 50 160 80 156 120 Z" />
    </>
  );
  return (
    <svg viewBox="0 0 200 128" className={className} style={style} aria-hidden="true">
      <g fill={INK} stroke={INK} strokeWidth="10" strokeLinejoin="round">{silhouette}</g>
      <g fill={fur}>{silhouette}</g>
      <path d="M58 56 L60 30 L80 46 Z" fill={PINK} />
      <path d="M142 56 L140 30 L120 46 Z" fill={PINK} />
      <ellipse cx="66" cy="100" rx="10" ry="6" fill={PINK} opacity="0.85" />
      <ellipse cx="134" cy="100" rx="10" ry="6" fill={PINK} opacity="0.85" />
      <g className="blink">
        <g style={{ transform: `translate(${px}px, ${py}px)`, transition: 'transform .25s ease-out' }}>
          <ellipse cx="79" cy="84" rx="7" ry="8.5" fill={INK} />
          <ellipse cx="121" cy="84" rx="7" ry="8.5" fill={INK} />
          <circle cx="81.5" cy="80.5" r="2.4" fill="#fff" />
          <circle cx="123.5" cy="80.5" r="2.4" fill="#fff" />
        </g>
      </g>
      <path d="M95.5 95 L104.5 95 L100 100.5 Z" fill={PINK_DEEP} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M90 103 Q95 109 100 103.5 Q105 109 110 103" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <g fill={fur} stroke={INK} strokeWidth="4.5">
        <ellipse cx="64" cy="120" rx="17" ry="10" />
        <ellipse cx="136" cy="120" rx="17" ry="10" />
      </g>
      <g stroke={INK} strokeWidth="2.4" strokeLinecap="round">
        <path d="M59 115 v7" />
        <path d="M68 115 v7" />
        <path d="M131 115 v7" />
        <path d="M140 115 v7" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Frog                                                               */
/* ------------------------------------------------------------------ */
export function Frog({
  skin = '#a9d596',
  accessory = 'daisy',
  className,
  style,
  lookX = 0,
  lookY = 0,
}: { skin?: string; accessory?: 'daisy' | 'hat' | 'none'; className?: string; style?: CSSProperties } & Look) {
  const px = Math.max(-1, Math.min(1, lookX)) * 4;
  const py = Math.max(-1, Math.min(1, lookY)) * 3;
  const silhouette = (
    <>
      <circle cx="62" cy="56" r="27" />
      <circle cx="138" cy="56" r="27" />
      <path d="M18 122 C18 78 56 62 100 62 C144 62 182 78 182 122 C182 160 148 172 100 172 C52 172 18 160 18 122 Z" />
      <ellipse cx="50" cy="168" rx="24" ry="11" />
      <ellipse cx="150" cy="168" rx="24" ry="11" />
    </>
  );
  return (
    <svg viewBox="0 0 200 186" className={className} style={style} aria-hidden="true">
      <g fill={INK} stroke={INK} strokeWidth="10" strokeLinejoin="round">{silhouette}</g>
      <g fill={skin}>{silhouette}</g>
      <ellipse cx="100" cy="140" rx="46" ry="27" fill="#e6f4da" />
      {/* eyes */}
      <circle cx="62" cy="56" r="16" fill="#fff" stroke={INK} strokeWidth="3" />
      <circle cx="138" cy="56" r="16" fill="#fff" stroke={INK} strokeWidth="3" />
      <g className="blink">
        <g style={{ transform: `translate(${px}px, ${py}px)`, transition: 'transform .25s ease-out' }}>
          <circle cx="62" cy="58" r="8.5" fill={INK} />
          <circle cx="138" cy="58" r="8.5" fill={INK} />
          <circle cx="65" cy="54.5" r="2.8" fill="#fff" />
          <circle cx="141" cy="54.5" r="2.8" fill="#fff" />
        </g>
      </g>
      <ellipse cx="48" cy="104" rx="13" ry="7.5" fill={PINK} opacity="0.9" />
      <ellipse cx="152" cy="104" rx="13" ry="7.5" fill={PINK} opacity="0.9" />
      <path d="M76 100 Q100 122 124 100" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <g fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round">
        <path d="M56 128 Q62 148 80 148" />
        <path d="M144 128 Q138 148 120 148" />
      </g>
      {accessory === 'daisy' && <Daisy x={100} y={66} r={1} />}
      {accessory === 'hat' && (
        <g stroke={INK} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
          <path d="M76 66 C76 38 124 38 124 66 Z" fill="#f7c9d3" />
          <path d="M72 66 Q100 74 128 66 L128 72 Q100 80 72 72 Z" fill="#fff" />
          <path d="M88 48 V60 M100 44 V60 M112 48 V60" stroke="#ec8fa3" strokeWidth="2.5" />
          <circle cx="100" cy="36" r="7.5" fill="#fff" />
        </g>
      )}
    </svg>
  );
}

export function Daisy({ x, y, r = 1, center = '#f7d77c' }: { x: number; y: number; r?: number; center?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r})`} stroke={INK} strokeWidth="3" strokeLinejoin="round">
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-10" rx="6.5" ry="9" fill="#fff" transform={`rotate(${a})`} />
      ))}
      <circle cx="0" cy="0" r="6" fill={center} />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/*  Small decorative bits                                              */
/* ------------------------------------------------------------------ */
export function Sparkle(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M12 1.5 C13 8 16 11 22.5 12 C16 13 13 16 12 22.5 C11 16 8 13 1.5 12 C8 11 11 8 12 1.5 Z" fill="currentColor" />
    </svg>
  );
}

export function Heart(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        d="M12 20.5s-8-4.9-8-10.6C4 6.9 6.1 5 8.5 5c1.6 0 2.8.8 3.5 2 .7-1.2 1.9-2 3.5-2C17.9 5 20 6.9 20 9.9c0 5.7-8 10.6-8 10.6z"
        fill="currentColor"
        stroke={INK}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LilyPad(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 120 50" aria-hidden="true" {...props}>
      <path
        d="M60 6 C92 6 116 15 116 26 C116 38 92 46 60 46 C28 46 4 38 4 26 C4 18 18 11 38 8 L56 24 L62 6 Z"
        fill="#8fc47c"
        stroke={INK}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M30 30 Q60 40 92 28" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" opacity="0.35" />
    </svg>
  );
}

export function YarnBall({
  color = '#b9d7a5',
  className,
  style,
  tight,
}: {
  color?: string;
  className?: string;
  style?: CSSProperties;
  /** no loose strand, cropped to the ball (used as the "o" in the logo) */
  tight?: boolean;
}) {
  return (
    <svg viewBox={tight ? '13 13 94 94' : '0 0 130 120'} className={className} style={style} aria-hidden="true">
      {!tight && <path d="M98 88 Q124 98 112 112 Q102 120 124 116" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />}
      <circle cx="60" cy="60" r="44" fill={color} stroke={INK} strokeWidth="4.5" />
      <g fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" opacity="0.55">
        <path d="M26 36 Q66 56 50 102" />
        <path d="M42 22 Q86 46 74 103" />
        <path d="M66 17 Q102 46 96 86" />
        <path d="M18 66 Q48 70 62 104" />
        <path d="M86 24 Q70 60 102 72" />
      </g>
    </svg>
  );
}

/** A tiny crochet hook, used as a divider / bullet. */
export function Hook(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="M5 20 L17 6 Q19 3.5 20.5 5 Q21.6 6.4 19.6 7.4 L18 6.6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
