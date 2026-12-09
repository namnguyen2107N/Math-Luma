import { useId } from 'react';

export function Icon({ name, size = 24 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    arrow: <><path d="M4 12h15M13 6l6 6-6 6" /></>,
    back: <path d="M20 12H5m6-6-6 6 6 6" />,
    compass: <><circle cx="12" cy="12" r="9"/><path d="m15.3 8.7-1.9 4.7-4.7 1.9 1.9-4.7 4.7-1.9Z"/></>,
    pencil: <><path d="m14.5 5.5 4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z"/><path d="M13 20h7"/></>,
    message: <><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.7-3A7.5 7.5 0 1 1 20 11.5Z"/><path d="M9 11.5h.01m3.5 0h.01m3.5 0h.01" strokeWidth="2.7"/></>,
    trend: <><path d="M4 19h16M7 15v-3m5 3V9m5 6V5"/></>,
    pie: <><path d="M11 3a9 9 0 1 0 10 10H11V3Z"/><path d="M14 3v7h7a8 8 0 0 0-7-7Z"/></>,
    speed: <><path d="M4 17a8 8 0 1 1 16 0M12 14l4-4m-4 4h.01M7 17h10"/></>,
    star: <path d="M12 2.7c.9 4.9 3.4 7.4 8.3 8.3-4.9.9-7.4 3.4-8.3 8.3-.9-4.9-3.4-7.4-8.3-8.3 4.9-.9 7.4-3.4 8.3-8.3Z"/>,
    check: <path d="m5 12 4.5 4.5L19 7"/>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
    volume: <><path d="M4 9h3l5-4v14l-5-4H4zM16 9c1.8 1.5 1.8 4.5 0 6m2.5-8.5c3 2.8 3 8.2 0 11"/></>,
    book: <><path d="M12 6v14M4 5c4-1 6-.5 8 1 2-1.5 4-2 8-1v13c-4-1-6-.5-8 2-2-2.5-4-3-8-2Z"/></>,
    reset: <><path d="M4 11a8 8 0 1 1 2 6m-2-6V5m0 6h6"/></>,
    clock: <><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></>,
    lock: <><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v2"/></>,
    eye: <><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.6"/></>,
    "eye-off": <><path d="m3 3 18 18M10 6.2c.6-.1 1.3-.2 2-.2 6 0 9.5 6 9.5 6a17 17 0 0 1-2.2 2.8M6.3 7.5A17 17 0 0 0 2.5 12s3.5 6 9.5 6c1.7 0 3.1-.4 4.4-1.1m-6.6-6.4a2.6 2.6 0 0 0 3.7 3.7"/></>,
    "log-out": <><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4m4-12 4 4-4 4m4-4H8"/></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16"/>,
    light: <><path d="M9 18h6m-5 3h4M8 13a5 5 0 1 1 8 0c-.8.6-1 1.3-1 2H9c0-.7-.2-1.4-1-2Z"/></>,
    chevron: <path d="m9 5 7 7-7 7"/>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export function BrandMark() {
  return <svg className="brand-mark" viewBox="0 0 44 44" aria-hidden="true">
    <rect width="44" height="44" rx="15" fill="#e3b9cb"/>
    <path d="M22 5.5c1.8 10.1 6.4 14.7 16.5 16.5-10.1 1.8-14.7 6.4-16.5 16.5C20.2 28.4 15.6 23.8 5.5 22 15.6 20.2 20.2 15.6 22 5.5Z" fill="#f3e1e9" stroke="#964567" strokeWidth="1.45" strokeLinejoin="round"/>
    <path d="M19 21v1m6-1v1m-5 3q2 2 4 0" stroke="#5a325e" strokeWidth="1.55" strokeLinecap="round" fill="none"/>
  </svg>;
}

export function Spark({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  return <path d={['M', x, y-r, 'Q', x+r*.14, y-r*.16, x+r, y, 'Q', x+r*.14, y+r*.16, x, y+r, 'Q', x-r*.16, y+r*.16, x-r, y, 'Q', x-r*.16, y-r*.16, x, y-r, 'Z'].join(' ')} fill={fill}/>;
}

function point(cx: number, cy: number, radius: number, angle: number) {
  return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)].map(value => Number(value.toFixed(3))).join(' ');
}

export function FractionDiagram({ parts, selected, hero = false }: { parts: number; selected: number; hero?: boolean }) {
  const id = useId();
  const cx = 262;
  const cy = 175;
  const radius = 106;
  const angle = -Math.PI / 2;
  return <svg className="math-diagram fraction-diagram" viewBox={hero ? '0 0 520 382' : '101 28 322 307'} role="img" aria-label={selected + (selected === 1 ? ' shaded part out of ' : ' shaded parts out of ') + parts + ' equal parts'}>
    <defs>
      <linearGradient id={id+'slice'} x1="0" y1="0" x2="0.9" y2="1">
        <stop stopColor="#e6c1d0"/><stop offset="1" stopColor="#d2a2b6"/>
      </linearGradient>
      <linearGradient id={id+'plain'} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#f4f0f7"/><stop offset="1" stopColor="#bda2d2"/>
      </linearGradient>
      <pattern id={id+'pattern'} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-34)">
        <path d="M0 0v12" stroke="#964567" strokeOpacity=".38" strokeWidth="2"/>
      </pattern>
    </defs>
    {hero && <>
      <path d="M29 254C57 300 157 327 262 322c137-7 216-42 228-85M46 112c34-49 105-83 220-84 115-1 201 25 231 68" fill="none" stroke="#9568b6" strokeOpacity=".63" strokeDasharray="5 8" strokeWidth="1.6"/>
      <path d="M90 165c25-65 80-102 144-119m111 239c38-9 69-30 88-57" fill="none" stroke="#f6eff2" strokeWidth="2.2" strokeLinecap="round"/>
      <Spark x={106} y={109} r={18} fill="#f4e3ea"/><Spark x={419} y={99} r={19} fill="#d2a2b6"/>
      <Spark x={433} y={288} r={16} fill="#f4e3ea"/><Spark x={109} y={301} r={9} fill="#9f76bd"/>
      <circle cx="63" cy="213" r="4" fill="#9a70ba"/><circle cx="453" cy="154" r="4" fill="#9a70ba"/><circle cx="346" cy="31" r="4" fill="#f4e3ea"/>
    </>}
    <ellipse cx="264" cy="301" rx="112" ry="18" fill="#6d4889" opacity=".15"/>
    <circle cx={cx} cy={cy+15} r="122" fill="#ba708f" stroke="#964567" strokeWidth="2"/>
    <circle cx={cx} cy={cy+10} r="121" fill="#c98fa7"/>
    <circle cx={cx} cy={cy} r="122" fill="#e1b4c7" stroke="#964567" strokeWidth="2"/>
    <circle cx={cx} cy={cy} r="116" fill="#ebcdda" stroke="#d2a2b6" strokeWidth="2"/>
    {Array.from({ length: parts }, (_, i) => {
      const begin = angle + i * 2 * Math.PI / parts;
      const end = angle + (i + 1) * 2 * Math.PI / parts;
      const path = ['M', cx, cy, 'L', point(cx, cy, radius, begin), 'A', radius, radius, 0, 0, 1, point(cx, cy, radius, end), 'Z'].join(' ');
      return <g key={i}>
        <path d={path} fill={i < selected ? 'url(#'+id+'slice)' : 'url(#'+id+'plain)'} stroke="#724494" strokeWidth="1.8" strokeLinejoin="round"/>
        {i < selected && <path d={path} fill={'url(#'+id+'pattern)'}/>}
      </g>;
    })}
    {hero && <>
      <circle cx="304" cy="125" r="9" fill="#c17d99" opacity=".8"/><circle cx="333" cy="199" r="11" fill="#c17d99" opacity=".8"/>
      <circle cx="296" cy="222" r="7" fill="#c17d99" opacity=".8"/>
      <circle cx="207" cy="142" r="8" fill="#e9cad7"/><circle cx="194" cy="191" r="6" fill="#e9cad7"/>
      <path d="M208 105q14-12 35-17m68 153q-13 10-31 12" fill="none" stroke="white" strokeOpacity=".72" strokeWidth="3.5" strokeLinecap="round"/>
      <g transform="translate(78 235) rotate(-9)">
        <rect x="0" y="6" width="104" height="85" rx="20" fill="#9366b5" opacity=".25"/>
        <rect width="104" height="85" rx="20" fill="#faf5f7" stroke="#734596" strokeWidth="1.6"/>
        <text x="52" y="55" textAnchor="middle" fill="#4b325e" fontWeight="800" fontSize="43">½</text>
      </g>
      <g transform="translate(370 207) rotate(8)">
        <rect x="0" y="4" width="104" height="34" rx="17" fill="#734596" opacity=".22"/>
        <rect width="104" height="34" rx="17" fill="#efd9e2"/>
        <text x="52" y="22" fontWeight="700" fontSize="13.5" textAnchor="middle" fill="#5a3c71">Equal parts</text>
      </g>
    </>}
  </svg>;
}

export function JourneyDiagram({ distance, hours, hero = false, showSpeed = true }: { distance: number; hours: number; hero?: boolean; showSpeed?: boolean }) {
  const id = useId();
  const marks = Array.from({ length: hours + 1 }, (_, index) => ({ x: 72 + 366 * index / hours, index }))
    .filter(mark => showSpeed || mark.index === 0 || mark.index === hours);
  return <svg className="math-diagram" viewBox={hero ? '0 0 520 382' : '12 85 484 225'} role="img" aria-label={distance + ' kilometers in ' + hours + ' hours' + (showSpeed ? ', ' + distance / hours + ' kilometers per hour' : '')}>
    <defs><linearGradient id={id+'car'} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#e5bece"/><stop offset="1" stopColor="#d2a2b6"/></linearGradient></defs>
    {hero && <>
      <Spark x={100} y={106} r={24} fill="#f5e7ed"/><Spark x={421} y={110} r={18} fill="#d2a2b6"/><Spark x={414} y={294} r={20} fill="#f5e6ec"/>
      <path d="M39 218 Q72 187 117 195 M385 225 q58 19 104-18" stroke="#c694cc" strokeWidth="2" strokeDasharray="5 8" fill="none"/>
    </>}
    <ellipse cx="253" cy="248" rx="199" ry="22" fill="#be85c4" opacity=".17"/>
    <path d="M72 215h366" stroke="#8e4596" strokeWidth="25" strokeLinecap="round"/>
    <path d="M72 215h366" stroke="#f7f1f8" strokeWidth="2" strokeDasharray="8 9" strokeLinecap="round"/>
    <g transform="translate(211 143)">
      <path d="M1 45c0-16 12-22 23-23L35 8c3-4 9-6 15-6h24c7 0 11 2 15 8l11 16 8 4c6 3 9 7 9 16v9H1Z" fill={'url(#'+id+'car)'} stroke="#964567" strokeWidth="2" strokeLinejoin="round"/>
      <path d="m32 25 10-13c2-2 5-3 9-3h11v16Zm37 0V9h6c3 0 6 1 8 4l8 12Z" fill="#f3eef6" stroke="#8b5bb0" strokeWidth="1.6"/>
      <circle cx="24" cy="54" r="11" fill="#78427e"/><circle cx="92" cy="54" r="11" fill="#78427e"/>
      <circle cx="24" cy="54" r="4" fill="#e5d7ef"/><circle cx="92" cy="54" r="4" fill="#e5d7ef"/>
      <path d="M107 37h6m-46-4h8" stroke="#f2dee6" strokeWidth="3" strokeLinecap="round"/>
    </g>
    {marks.map(mark => <g key={mark.index}>
      <circle cx={mark.x} cy="215" r="6" fill="#f3e2e9" stroke="#713e76" strokeWidth="2"/>
      <text x={mark.x} y="250" textAnchor="middle" fill="#633768" fontWeight="750" fontSize="14">{distance / hours * mark.index} km</text>
      <text x={mark.x} y="269" textAnchor="middle" fill="#8c4494" fontSize="12">{mark.index} h</text>
    </g>)}
    {hero && showSpeed && <g transform="translate(63 76) rotate(-7)">
      <rect y="4" width="111" height="43" rx="16" fill="#a658af" opacity=".2"/>
      <rect width="111" height="43" rx="16" fill="#f1dde5"/>
      <text x="55.5" y="27" textAnchor="middle" fill="#6f3e75" fontSize="16" fontWeight="800">{distance / hours} km/h</text>
    </g>}
  </svg>;
}

