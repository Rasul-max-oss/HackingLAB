"use client";
// Character Engine: модульная 2D-система слоёв (фон → тело → лицо → волосы → одежда → аксессуары → эффекты → рамка)
import type { ReactNode } from "react";
import type { Look } from "@/types";
import { useGame } from "@/store";
import { DEFAULT_LOOK } from "@/data/shop";

export type Emotion = "neutral" | "happy" | "surprised" | "focus" | "success" | "reward";
interface Props { look?: Look; emotion?: Emotion; size?: number; className?: string; bare?: boolean; still?: boolean }

const darken = (hex: string, a = 0.25) => { const n = parseInt(hex.slice(1), 16); const f = (c: number) => Math.max(0, Math.round(c * (1 - a))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

function Bg({ id }: { id: string }): ReactNode {
  switch (id) {
    case "bg2": return <><rect width="200" height="260" fill="url(#g-blue)" /><circle cx="150" cy="40" r="50" fill="#38bdf8" opacity="0.08" /></>;
    case "bg3": return <><rect width="200" height="260" fill="#0a1220" />{[10, 62, 114, 166].map((x) => <g key={x}><rect x={x} y="20" width="26" height="200" rx="3" fill="#111c2b" stroke="#1f3248" />{[40, 70, 100, 130, 160, 190].map((y) => <g key={y}><rect x={x + 4} y={y} width="18" height="6" rx="1" fill="#16263a" /><circle cx={x + 19} cy={y + 3} r="1.5" fill={y % 60 === 40 ? "#2eea7b" : "#38bdf8"} className="twinkle" /></g>)}</g>)}</>;
    case "bg4": return <><rect width="200" height="260" fill="#050b10" />{Array.from({ length: 10 }, (_, i) => <text key={i} x={8 + i * 20} y="0" fontSize="10" fill="#2eea7b" opacity="0.55" fontFamily="monospace" className="rain" style={{ animationDelay: `${(i * 0.37) % 2.4}s` }}>{["01", "1f", "a7", "{}", "</", "0x", "ff", "&&", "=>", "10"][i]}</text>)}</>;
    case "bg5": return <><rect width="200" height="260" fill="url(#g-night)" />{[[0, 130, 30, 130], [28, 100, 26, 160], [54, 150, 34, 110], [90, 90, 28, 170], [118, 135, 30, 125], [148, 105, 26, 155], [172, 140, 28, 120]].map(([x, y, w, h], i) => <g key={i}><rect x={x} y={y} width={w} height={h} fill="#0b1626" />{[0, 1, 2, 3].map((r) => <rect key={r} x={x + 5} y={y + 10 + r * 22} width="5" height="6" fill={(i + r) % 3 ? "#fbbf24" : "#38bdf8"} opacity="0.7" />)}</g>)}</>;
    case "bg6": return <><rect width="200" height="260" fill="#050816" />{Array.from({ length: 28 }, (_, i) => <circle key={i} cx={(i * 47) % 200} cy={(i * 83) % 260} r={0.6 + (i % 3) * 0.5} fill="#fff" className="twinkle" style={{ animationDelay: `${(i % 7) * 0.3}s` }} />)}<circle cx="165" cy="45" r="22" fill="#c084fc" opacity="0.25" /><circle cx="158" cy="40" r="22" fill="#050816" opacity="0.6" /></>;
    case "bg7": return <><rect width="200" height="260" fill="#070c14" />{[[8, 24], [74, 14], [140, 24]].map(([x, y], i) => <g key={i}><rect x={x} y={y} width="52" height="38" rx="3" fill="#0c1a2a" stroke="#1f3a52" /><polyline points={`${x + 4},${y + 30} ${x + 14},${y + 20} ${x + 24},${y + 26} ${x + 36},${y + 10} ${x + 48},${y + 18}`} fill="none" stroke={i === 1 ? "#f87171" : "#2eea7b"} strokeWidth="1.5" /></g>)}<rect x="0" y="210" width="200" height="50" fill="#0a1522" /></>;
    default: return <><rect width="200" height="260" fill="#070d16" /><g stroke="#16283a" strokeWidth="0.6">{Array.from({ length: 11 }, (_, i) => <line key={"v" + i} x1={i * 20} y1="0" x2={i * 20} y2="260" />)}{Array.from({ length: 14 }, (_, i) => <line key={"h" + i} x1="0" y1={i * 20} x2="200" y2={i * 20} />)}</g><circle cx="100" cy="110" r="90" fill="url(#g-glow)" /></>;
  }
}
function Frame({ id }: { id: string }): ReactNode {
  const c: Record<string, string> = { fr1: "#2eea7b", fr2: "#38bdf8", fr3: "#fbbf24", fr5: "#c084fc" };
  if (id === "fr4") return <><rect x="3" y="3" width="194" height="254" rx="12" fill="none" stroke="url(#g-gold)" strokeWidth="4" /><rect x="9" y="9" width="182" height="242" rx="9" fill="none" stroke="#2eea7b" strokeWidth="1" opacity="0.7" />{[[10, 10], [190, 10], [10, 250], [190, 250]].map(([x, y], i) => <polygon key={i} points={`${x},${y - 7} ${x + 6},${y - 3.5} ${x + 6},${y + 3.5} ${x},${y + 7} ${x - 6},${y + 3.5} ${x - 6},${y - 3.5}`} fill="#fbbf24" />)}</>;
  if (!c[id]) return null;
  return <><rect x="2" y="2" width="196" height="256" rx="12" fill="none" stroke={c[id]} strokeWidth={id === "fr3" ? 4 : 2.5} />{id === "fr5" && [[2, 2], [198, 2], [2, 258], [198, 258]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill="#c084fc" />)}</>;
}

export function Avatar({ look, emotion = "neutral", size = 160, className = "", bare = false, still = false }: Props) {
  const g = useGame(); const L = look || g?.look || DEFAULT_LOOK; const s = L.slots; const sk = L.skin; const skd = darken(sk, 0.18); const hc = L.hairColor; const hcd = darken(hc, 0.3); const ec = L.eyeColor;
  const bx = [1, 1.1, 0.92][L.body] ?? 1;
  const topColor: Record<string, string> = { t1: "#d1d5db", t2: "#1f2937", t3: "#3f6212", t4: "#0f172a", t5: "#1e293b", t6: "#0f172a", t7: "#0e7490", t8: "#1d4ed8", t9: "#111827" };
  const tc = topColor[s.top] || "#1f2937"; const botColor: Record<string, string> = { b1: "#1d4ed8", b2: "#374151", b3: "#4d7c0f", b4: "#18181b", b5: "#111827" }; const bc = botColor[s.bottom] || "#1d4ed8";
  const shoe = s.shoes === "s2" ? "#78350f" : s.shoes === "s4" ? "#1f2937" : "#f3f4f6"; const glove = s.gloves === "g1" ? "#111827" : s.gloves === "g2" ? "#1e293b" : s.gloves === "g3" ? "#0f172a" : sk;
  const shorts = s.bottom === "b2";
  const happy = emotion === "happy" || emotion === "success"; const reward = emotion === "reward"; const surprised = emotion === "surprised"; const focus = emotion === "focus";
  const anim = still ? "" : L.anim === "float" ? "av-float" : L.anim === "wave" ? "av-wave" : L.anim === "idle" ? "av-idle" : "";
  const eyeY = 78;
  const Eye = ({ x }: { x: number }) => happy ? <path d={`M${x - 6},${eyeY + 2} Q${x},${eyeY - 6} ${x + 6},${eyeY + 2}`} stroke="#1a1a24" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    : reward ? <path d={`M${x},${eyeY - 7} L${x + 2},${eyeY - 2} L${x + 7},${eyeY - 2} L${x + 3},${eyeY + 1.5} L${x + 4.5},${eyeY + 7} L${x},${eyeY + 3.5} L${x - 4.5},${eyeY + 7} L${x - 3},${eyeY + 1.5} L${x - 7},${eyeY - 2} L${x - 2},${eyeY - 2}Z`} fill="#fbbf24" />
    : <><ellipse cx={x} cy={eyeY} rx="6" ry={surprised ? 7.5 : focus ? 3.2 : 5.6} fill="#fff" /><circle cx={x + (focus ? 1 : 0)} cy={eyeY + (focus ? 0.5 : 0.5)} r={surprised ? 3 : 3.4} fill={ec} /><circle cx={x + 1} cy={eyeY - 1} r="1.1" fill="#fff" /></>;
  const brow = (x: number, dir: number) => <path d={focus ? `M${x - 7},${eyeY - 10 + dir * 2} L${x + 7},${eyeY - 10 - dir * 2}` : surprised ? `M${x - 6},${eyeY - 15} Q${x},${eyeY - 19} ${x + 6},${eyeY - 15}` : `M${x - 6},${eyeY - 11} Q${x},${eyeY - 13} ${x + 6},${eyeY - 11}`} stroke={hcd} strokeWidth="2.2" fill="none" strokeLinecap="round" />;
  const mouth = happy || reward ? <path d={emotion === "success" || reward ? "M88,96 Q100,112 112,96 Z" : "M90,96 Q100,106 110,96"} fill={emotion === "success" || reward ? "#7f1d1d" : "none"} stroke="#7f1d1d" strokeWidth="2.2" strokeLinecap="round" />
    : surprised ? <ellipse cx="100" cy="99" rx="4" ry="5.5" fill="#7f1d1d" /> : focus ? <path d="M92,98 L108,98" stroke="#7f1d1d" strokeWidth="2.2" strokeLinecap="round" /> : <path d="M92,97 Q100,102 108,97" stroke="#7f1d1d" strokeWidth="2.2" fill="none" strokeLinecap="round" />;
  const faceShape = s.face === "f2" ? <rect x="68" y="40" width="64" height="72" rx="26" fill={sk} /> : <ellipse cx="100" cy="76" rx="33" ry="37" fill={sk} />;

  const hair = (front: boolean): ReactNode => {
    const id = s.hair;
    if (id === "h8") return null;
    if (!front) {
      if (id === "h3") return <path d="M64,70 Q60,130 74,150 L126,150 Q140,130 136,70 Z" fill={hcd} />;
      if (id === "h5") return <path d="M128,52 Q160,60 152,108 Q146,80 128,70 Z" fill={hcd} />;
      if (id === "h7") return <circle cx="100" cy="56" r="50" fill={hcd} />;
      return null;
    }
    switch (id) {
      case "h2": return <path d="M66,66 L70,44 L80,56 L86,38 L96,52 L104,36 L112,52 L122,40 L126,58 L134,46 L134,68 Q100,48 66,66Z" fill={hc} />;
      case "h3": return <path d="M64,74 Q62,34 100,34 Q138,34 136,74 Q134,54 100,52 Q70,54 64,74Z" fill={hc} />;
      case "h4": return <g fill={hc}>{[68, 80, 92, 104, 116, 128].map((x, i) => <circle key={x} cx={x} cy={i % 2 ? 46 : 52} r="10" />)}<path d="M66,66 Q100,44 134,66 L134,56 Q100,30 66,56Z" /></g>;
      case "h5": return <path d="M66,70 Q64,36 100,36 Q136,36 134,70 Q128,52 100,52 Q76,52 66,70Z" fill={hc} />;
      case "h6": return <g fill={hc}><path d="M92,44 L96,18 L104,18 L108,44Z" /><path d="M96,22 L100,8 L104,22Z" /><path d="M66,70 Q70,52 92,46 L108,46 Q130,52 134,70 Q116,56 100,56 Q84,56 66,70Z" opacity="0.35" /></g>;
      case "h7": return <path d="M64,74 Q58,22 100,22 Q142,22 136,74 Q132,48 100,46 Q70,48 64,74Z" fill={hc} />;
      default: return <path d="M66,70 Q64,36 100,36 Q136,36 134,70 Q124,50 100,50 Q80,50 66,70Z" fill={hc} />;
    }
  };

  return (
    <svg viewBox="0 0 200 260" width={size} height={size * 1.3} className={className} role="img" aria-label="Персонаж" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="g-blue" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0c2340" /><stop offset="1" stopColor="#123a6b" /></linearGradient>
        <linearGradient id="g-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0a1030" /><stop offset="1" stopColor="#1b1040" /></linearGradient>
        <linearGradient id="g-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fde68a" /><stop offset="1" stopColor="#b45309" /></linearGradient>
        <radialGradient id="g-glow"><stop offset="0" stopColor="#2eea7b" stopOpacity="0.14" /><stop offset="1" stopColor="#2eea7b" stopOpacity="0" /></radialGradient>
        <radialGradient id="g-aura"><stop offset="0" stopColor="#2eea7b" stopOpacity="0.5" /><stop offset="1" stopColor="#2eea7b" stopOpacity="0" /></radialGradient>
        <clipPath id="av-clip"><rect x="0" y="0" width="200" height="260" rx="12" /></clipPath>
      </defs>
      {!bare && <g clipPath="url(#av-clip)"><Bg id={s.bg} /></g>}
      <g className={anim}>
        {s.fx === "fx2" && <ellipse cx="100" cy="150" rx="78" ry="110" fill="url(#g-aura)" className="twinkle" />}
        {s.fx === "fx4" && <g className="spin-slow" opacity="0.8"><ellipse cx="100" cy="150" rx="82" ry="22" fill="none" stroke="#38bdf8" strokeWidth="1.5" /><ellipse cx="100" cy="150" rx="64" ry="16" fill="none" stroke="#2eea7b" strokeWidth="1.2" /></g>}
        {/* back */}
        {s.back === "bk1" && <rect x="60" y="120" width="80" height="70" rx="14" fill="#7c2d12" stroke="#431407" />}
        {s.back === "bk2" && <g><rect x="58" y="118" width="84" height="76" rx="12" fill="#1e293b" stroke="#38bdf8" /><rect x="76" y="140" width="48" height="6" rx="3" fill="#38bdf8" opacity="0.5" /></g>}
        {s.back === "bk3" && <g opacity="0.65" fill="#38bdf8"><path d="M60,130 L8,86 L26,140 L14,176 L62,156Z" /><path d="M140,130 L192,86 L174,140 L186,176 L138,156Z" /></g>}
        {s.back === "bk4" && <g stroke="#9ca3af" strokeWidth="3" fill="none"><path d="M140,130 L168,60" /><circle cx="168" cy="58" r="5" fill="#2eea7b" className="twinkle" /></g>}
        {s.head === "hd5" && <path d="M58,86 Q50,28 100,24 Q150,28 142,86 L142,130 L58,130Z" fill="#1f2937" />}
        {hair(false)}
        {/* body */}
        <g transform={`translate(100 0) scale(${bx} 1) translate(-100 0)`}>
          {/* legs */}
          <rect x="78" y="186" width="20" height="52" rx="6" fill={shorts ? sk : bc} /><rect x="102" y="186" width="20" height="52" rx="6" fill={shorts ? sk : bc} />
          {shorts && <><rect x="76" y="184" width="24" height="26" rx="6" fill={bc} /><rect x="100" y="184" width="24" height="26" rx="6" fill={bc} /></>}
          {s.bottom === "b3" && <><rect x="78" y="212" width="20" height="8" fill="#365314" /><rect x="102" y="212" width="20" height="8" fill="#365314" /></>}
          {s.bottom === "b5" && <><rect x="86" y="190" width="3" height="46" fill="#2eea7b" /><rect x="111" y="190" width="3" height="46" fill="#2eea7b" /></>}
          <rect x="70" y="236" width="30" height="14" rx="6" fill={shoe} stroke="#00000033" />
          <rect x="100" y="236" width="30" height="14" rx="6" fill={shoe} stroke="#00000033" />
          {s.shoes === "s2" && <><rect x="78" y="224" width="20" height="14" fill={shoe} /><rect x="102" y="224" width="20" height="14" fill={shoe} /></>}
          {s.shoes === "s3" && <><rect x="70" y="247" width="30" height="3" rx="1.5" fill="#2eea7b" className="twinkle" /><rect x="100" y="247" width="30" height="3" rx="1.5" fill="#2eea7b" className="twinkle" /></>}
          {/* torso */}
          <path d={s.top === "t1" || s.top === "t8" ? "M62,128 Q100,118 138,128 L134,196 L66,196Z" : "M60,128 Q100,116 140,128 L138,200 L62,200Z"} fill={tc} />
          <rect x="92" y="108" width="16" height="16" rx="5" fill={skd} />
          {s.top === "t2" && <><path d="M76,126 Q100,142 124,126 L120,118 Q100,128 80,118Z" fill="#111827" /><path d="M96,134 L96,156 M104,134 L104,156" stroke="#9ca3af" strokeWidth="1.5" /><rect x="82" y="170" width="36" height="16" rx="4" fill="#111827" /></>}
          {s.top === "t1" && <rect x="66" y="150" width="68" height="6" fill="#2eea7b" opacity="0.8" />}
          {s.top === "t3" && <><rect x="62" y="190" width="76" height="10" fill="#365314" /><line x1="100" y1="128" x2="100" y2="200" stroke="#a3e635" strokeWidth="2" /></>}
          {s.top === "t4" && <><line x1="100" y1="128" x2="100" y2="200" stroke="#2eea7b" strokeWidth="2" /><path d="M66,140 L120,160" stroke="#2eea7b" strokeWidth="1.2" opacity="0.6" /></>}
          {s.top === "t5" && <><path d="M88,126 L100,160 L112,126Z" fill="#f3f4f6" /><path d="M98,132 L102,132 L104,166 L100,172 L96,166Z" fill="#dc2626" /></>}
          {s.top === "t6" && <><path d="M76,126 Q100,142 124,126 L120,118 Q100,128 80,118Z" fill="#1e293b" /><text x="100" y="170" fontSize="22" textAnchor="middle">🐧</text></>}
          {s.top === "t7" && <g stroke="#a5f3fc" strokeWidth="1.2" fill="#a5f3fc"><line x1="80" y1="150" x2="100" y2="170" /><line x1="120" y1="150" x2="100" y2="170" /><line x1="80" y1="150" x2="120" y2="150" />{[[80, 150], [120, 150], [100, 170]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.5" />)}</g>}
          {s.top === "t8" && <text x="100" y="172" fontSize="16" textAnchor="middle" fill="#fde047" fontWeight="bold" fontFamily="monospace">Py</text>}
          {s.top === "t9" && <><path d="M62,128 L100,176 L138,128" fill="none" stroke="#fbbf24" strokeWidth="3" /><line x1="100" y1="176" x2="100" y2="200" stroke="#fbbf24" strokeWidth="2" /><circle cx="100" cy="150" r="7" fill="#2eea7b" className="twinkle" /></>}
          {/* arms */}
          <rect x="44" y="128" width="20" height={s.top === "t1" || s.top === "t8" ? 28 : 54} rx="9" fill={s.top === "t1" || s.top === "t8" ? sk : tc} />
          <rect x="136" y="128" width="20" height={s.top === "t1" || s.top === "t8" ? 28 : 54} rx="9" fill={s.top === "t1" || s.top === "t8" ? sk : tc} />
          <rect x="44" y="128" width="20" height="14" rx="7" fill={tc} /><rect x="136" y="128" width="20" height="14" rx="7" fill={tc} />
          <rect x="44" y="156" width="20" height={s.top === "t1" || s.top === "t8" ? 30 : 26} rx="9" fill={s.top === "t1" || s.top === "t8" ? sk : tc} opacity="0" />
          <circle cx="54" cy="188" r="10" fill={glove} /><circle cx="146" cy="188" r="10" fill={glove} />
          {s.gloves === "g2" && <><circle cx="54" cy="188" r="3" fill="#38bdf8" className="twinkle" /><circle cx="146" cy="188" r="3" fill="#38bdf8" className="twinkle" /></>}
          {s.gloves === "g3" && <><circle cx="54" cy="188" r="12" fill="none" stroke="#2eea7b" strokeWidth="2" className="twinkle" /><circle cx="146" cy="188" r="12" fill="none" stroke="#2eea7b" strokeWidth="2" className="twinkle" /></>}
          {s.tech === "te1" && <rect x="42" y="176" width="24" height="10" rx="3" fill="#111827" stroke="#38bdf8" />}
          {s.tech === "te4" && <rect x="42" y="176" width="24" height="7" rx="3" fill="#2eea7b" opacity="0.85" />}
        </g>
        {/* neck accessories */}
        {s.neck === "n1" && <path d="M86,122 Q100,140 114,122" fill="none" stroke="#fbbf24" strokeWidth="2" />}
        {s.neck === "n2" && <><rect x="80" y="112" width="40" height="14" rx="7" fill="#dc2626" /><rect x="108" y="120" width="12" height="28" rx="4" fill="#b91c1c" /></>}
        {s.neck === "n3" && <><path d="M88,122 L100,146 L112,122" fill="none" stroke="#9ca3af" strokeWidth="1.5" /><rect x="95" y="146" width="10" height="14" rx="2" fill="#38bdf8" /></>}
        {s.neck === "n4" && <><path d="M90,122 L100,150 L110,122" fill="none" stroke="#2eea7b" strokeWidth="1.5" /><rect x="88" y="150" width="24" height="16" rx="3" fill="#0f172a" stroke="#2eea7b" /><text x="100" y="161" fontSize="7" textAnchor="middle" fill="#2eea7b">SEC</text></>}
        {/* head */}
        <ellipse cx="66" cy="80" rx="5" ry="8" fill={skd} /><ellipse cx="134" cy="80" rx="5" ry="8" fill={skd} />
        {faceShape}
        {s.face === "f3" && <g fill="#b45309" opacity="0.55">{[[84, 90], [90, 93], [80, 94], [116, 90], [110, 93], [120, 94]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.1" />)}</g>}
        {s.face === "f5" && <path d="M116,60 L108,92" stroke="#9f1239" strokeWidth="1.8" strokeLinecap="round" />}
        {s.face === "f6" && <g stroke="#2eea7b" strokeWidth="1.2" fill="none" opacity="0.9" className="flicker"><path d="M72,70 L82,70 L86,62" /><path d="M128,70 L118,70 L114,62" /><path d="M76,98 L86,98 L90,104" /></g>}
        {(happy || reward) && <><circle cx="80" cy="92" r="5" fill="#f87171" opacity="0.25" /><circle cx="120" cy="92" r="5" fill="#f87171" opacity="0.25" /></>}
        {brow(88, 1)}{brow(112, -1)}
        <Eye x={88} /><Eye x={112} />
        {s.face === "f4" && <g><circle cx="88" cy={eyeY} r="8" fill="none" stroke="#38bdf8" strokeWidth="1.5" /><line x1="80" y1={eyeY} x2="96" y2={eyeY} stroke="#38bdf8" strokeWidth="1" className="flicker" /></g>}
        <path d="M100,82 L97,92 L103,92" fill="none" stroke={skd} strokeWidth="1.6" strokeLinecap="round" />
        {mouth}
        {/* mask */}
        {s.mask === "m1" && <path d="M68,90 Q100,84 132,90 L128,112 Q100,128 72,112Z" fill="#1d4ed8" stroke="#1e3a8a" />}
        {s.mask === "m2" && <g><path d="M66,66 Q100,56 134,66 L130,92 Q100,100 70,92Z" fill="#111827" stroke="#c084fc" /><text x="100" y="86" fontSize="9" textAnchor="middle" fill="#c084fc" fontFamily="monospace">ABC→DEF</text></g>}
        {s.mask === "m3" && <path d="M72,72 Q100,64 128,72 L128,86 Q100,94 72,86Z" fill="#2eea7b" opacity="0.22" stroke="#2eea7b" className="flicker" />}
        {hair(true)}
        {/* glasses */}
        {s.glasses === "gl1" && <g fill="none" stroke="#e5e7eb" strokeWidth="2"><circle cx="88" cy={eyeY} r="10" /><circle cx="112" cy={eyeY} r="10" /><line x1="98" y1={eyeY} x2="102" y2={eyeY} /></g>}
        {s.glasses === "gl2" && <g fill="#0b0b10"><rect x="74" y="70" width="24" height="15" rx="5" /><rect x="102" y="70" width="24" height="15" rx="5" /><rect x="96" y="74" width="8" height="3" /></g>}
        {s.glasses === "gl3" && <g><rect x="76" y="68" width="22" height="18" rx="4" fill="#38bdf8" opacity="0.28" stroke="#38bdf8" strokeWidth="2" /><rect x="102" y="68" width="22" height="18" rx="4" fill="#38bdf8" opacity="0.28" stroke="#38bdf8" strokeWidth="2" /><line x1="98" y1="76" x2="102" y2="76" stroke="#38bdf8" strokeWidth="2" /><path d="M110,72 L116,82" stroke="#fff" strokeWidth="1" opacity="0.6" /></g>}
        {s.glasses === "gl4" && <g><rect x="68" y="66" width="64" height="22" rx="10" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" /><rect x="72" y="70" width="56" height="14" rx="7" fill="#38bdf8" opacity="0.25" className="flicker" /></g>}
        {s.glasses === "gl5" && <g><circle cx="112" cy={eyeY} r="11" fill="#2eea7b" opacity="0.2" stroke="#2eea7b" strokeWidth="2" /><path d="M123,80 L134,96" stroke="#2eea7b" strokeWidth="1.5" /><path d="M106,74 L118,74 M106,82 L114,82" stroke="#2eea7b" strokeWidth="1" /></g>}
        {/* head items */}
        {s.head === "hd1" && <g><path d="M64,62 Q100,22 136,62Z" fill="#dc2626" /><path d="M64,62 L150,62 L148,68 L64,68Z" fill="#991b1b" /></g>}
        {s.head === "hd2" && <g><path d="M64,66 Q64,26 100,26 Q136,26 136,66Z" fill="#6d28d9" /><rect x="62" y="60" width="76" height="10" rx="5" fill="#5b21b6" /><circle cx="100" cy="24" r="5" fill="#ddd6fe" /></g>}
        {s.head === "hd3" && <g><path d="M64,80 Q64,28 100,28 Q136,28 136,80" fill="none" stroke="#374151" strokeWidth="5" /><rect x="56" y="70" width="14" height="26" rx="6" fill="#111827" stroke="#2eea7b" /><rect x="130" y="70" width="14" height="26" rx="6" fill="#111827" stroke="#2eea7b" /></g>}
        {s.head === "hd4" && <g><path d="M64,80 Q64,26 100,26 Q136,26 136,80" fill="none" stroke="#1f2937" strokeWidth="6" /><rect x="54" y="68" width="16" height="30" rx="7" fill="#111827" stroke="#38bdf8" strokeWidth="1.5" /><rect x="130" y="68" width="16" height="30" rx="7" fill="#111827" stroke="#38bdf8" strokeWidth="1.5" /><path d="M58,96 Q62,112 90,106" fill="none" stroke="#9ca3af" strokeWidth="2" /><circle cx="92" cy="106" r="3.5" fill="#f87171" /></g>}
        {s.head === "hd5" && <path d="M62,80 Q58,30 100,28 Q142,30 138,80 Q136,52 100,50 Q64,52 62,80Z" fill="#1f2937" />}
        {s.head === "hd6" && <g><path d="M64,80 Q64,30 100,30 Q136,30 136,80" fill="none" stroke="#111827" strokeWidth="5" /><path d="M68,44 L62,14 L88,34Z" fill="#c084fc" /><path d="M132,44 L138,14 L112,34Z" fill="#c084fc" /><rect x="56" y="70" width="14" height="26" rx="6" fill="#111827" stroke="#c084fc" /><rect x="130" y="70" width="14" height="26" rx="6" fill="#111827" stroke="#c084fc" /></g>}
        {s.tech === "te2" && <g className="av-float"><ellipse cx="170" cy="60" rx="14" ry="4" fill="#9ca3af" /><rect x="162" y="64" width="16" height="8" rx="3" fill="#111827" stroke="#2eea7b" /><circle cx="170" cy="68" r="2" fill="#2eea7b" className="twinkle" /></g>}
        {s.tech === "te3" && <g className="av-float"><rect x="2" y="120" width="40" height="30" rx="4" fill="#38bdf8" opacity="0.25" stroke="#38bdf8" /><path d="M8,142 L16,132 L24,138 L36,126" fill="none" stroke="#2eea7b" strokeWidth="1.5" /></g>}
        {s.fx === "fx1" && [[30, 40], [170, 70], [40, 180], [160, 200], [100, 14]].map(([x, y], i) => <path key={i} d={`M${x},${y - 6} L${x + 2},${y - 2} L${x + 6},${y} L${x + 2},${y + 2} L${x},${y + 6} L${x - 2},${y + 2} L${x - 6},${y} L${x - 2},${y - 2}Z`} fill="#fde047" className="twinkle" style={{ animationDelay: `${i * 0.3}s` }} />)}
        {s.fx === "fx3" && Array.from({ length: 8 }, (_, i) => <text key={i} x={14 + i * 24} y="0" fontSize="9" fill="#2eea7b" fontFamily="monospace" className="rain" style={{ animationDelay: `${(i * 0.43) % 2.6}s` }}>{i % 2 ? "1" : "0"}</text>)}
        {s.fx === "fx5" && <g fill="none" stroke="#fde047" strokeWidth="1.6" className="flicker"><polyline points="20,40 30,70 22,72 34,104" /><polyline points="180,60 168,92 176,94 164,128" /></g>}
      </g>
      {!bare && <Frame id={s.frame} />}
      {emotion === "success" && !still && [[26, 30], [176, 36], [20, 140], [182, 150]].map(([x, y], i) => <text key={i} x={x} y={y} fontSize="14" className="twinkle" style={{ animationDelay: `${i * 0.25}s` }}>✨</text>)}
    </svg>
  );
}
