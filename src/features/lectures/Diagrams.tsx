"use client";
import { Fragment, useEffect, useState } from "react";
import { Play } from "lucide-react";
import type { Diagram } from "@/types";
import { caesar, sha256Hex } from "@/engines/crypto";
import { PassTool } from "@/features/crypto/CryptoTool";
import { WORLD } from "@/data/world";

function Flow({ d }: { d: Diagram }) {
  const [a, setA] = useState(-1); const [info, setInfo] = useState(0); const n = d.nodes!.length;
  useEffect(() => { if (a < 0) return; if (a >= n) { const t = setTimeout(() => setA(-1), 1200); return () => clearTimeout(t); } const t = setTimeout(() => { setInfo(a); setA(a + 1); }, 1000); return () => clearTimeout(t); }, [a, n]);
  return <div><div className="flex flex-wrap items-stretch gap-1">{d.nodes!.map((x, i) => <div key={i} className="flex items-center gap-1"><button onClick={() => { setInfo(i); setA(-1); }} className={`flex min-w-[88px] flex-col items-center rounded-xl border p-3 text-center transition ${a === i || (a < 0 && info === i) ? "border-neon bg-neon/10" : "border-edge bg-black/30 hover:border-neon/40"}`}><span className="text-2xl">{x.i}</span><span className="mt-1 text-xs font-medium text-white">{x.l}</span></button>{i < n - 1 && <span className={`text-lg ${a > i ? "text-neon" : "text-zinc-600"}`}>→</span>}</div>)}</div>
    <div className="mt-3 flex items-center gap-3"><button onClick={() => setA(0)} className="flex items-center gap-1 rounded-lg bg-cy/15 px-3 py-1.5 text-xs text-cy"><Play size={12} />Показать по шагам</button><div className="fadein flex-1 rounded-lg bg-black/30 p-2 text-xs text-zinc-300" key={info}><b className="text-white">{d.nodes![info].l}:</b> {d.nodes![info].d}</div></div></div>;
}
function Compare({ d }: { d: Diagram }) {
  return <div className="grid gap-3 sm:grid-cols-2">{[d.left!, d.right!].map((s, i) => <div key={i} className={`rounded-xl border p-3 ${i ? "border-neon/30 bg-neon/5" : "border-red-400/30 bg-red-400/5"}`}><div className={`mb-2 text-sm font-semibold ${i ? "text-neon" : "text-red-300"}`}>{s.t}</div><ul className="space-y-1.5 text-sm text-zinc-200">{s.l.map((x) => <li key={x} className="flex gap-2"><span>{i ? "✔" : "✘"}</span>{x}</li>)}</ul></div>)}</div>;
}
function Tree({ d, layers }: { d: Diagram; layers?: boolean }) {
  const [s, setS] = useState(0);
  return <div className="grid gap-3 md:grid-cols-2"><div className="space-y-1">{d.nodes!.map((x, i) => <button key={i} onClick={() => setS(i)} className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm ${s === i ? "border-neon bg-neon/10" : "border-edge bg-black/30 hover:border-neon/40"}`} style={layers ? { marginLeft: 0, borderLeftWidth: 4 } : { marginLeft: i ? 16 : 0 }}><span className="text-lg">{x.i}</span><span className="text-white">{x.l}</span></button>)}</div><div className="fadein rounded-xl border border-edge bg-black/30 p-4 text-sm text-zinc-300" key={s}><div className="mb-1 text-2xl">{d.nodes![s].i}</div><div className="font-medium text-white">{d.nodes![s].l}</div><p className="mt-1">{d.nodes![s].d}</p></div></div>;
}
function Caesar() {
  const [k, setK] = useState(3); const [t, setT] = useState("CYBER"); const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  return <div className="space-y-3"><div className="flex flex-wrap items-center gap-3 text-sm"><label className="flex items-center gap-2 text-zinc-400">Сдвиг <input type="range" min={1} max={25} value={k} onChange={(e) => setK(+e.target.value)} className="accent-emerald-400" /><b className="mono text-neon">{k}</b></label><input value={t} onChange={(e) => setT(e.target.value)} className="mono rounded-lg border border-edge bg-black/40 px-2 py-1 outline-none focus:border-neon" /></div>
    <div className="overflow-x-auto rounded-lg bg-black/30 p-3"><div className="mono flex text-xs text-zinc-400">{[...A].map((c) => <span key={c} className="w-5 text-center">{c}</span>)}</div><div className="mono flex text-xs text-neon">{[...A].map((c, i) => <span key={c} className="w-5 text-center">{A[(i + k) % 26]}</span>)}</div></div>
    <div className="mono text-sm">{t} → <b className="text-neon">{caesar(t.toUpperCase(), k)}</b></div></div>;
}
function Perm() {
  const [m, setM] = useState([1, 1, 0, 1, 0, 0, 1, 0, 0]); const oct = [0, 1, 2].map((g) => m[g * 3] * 4 + m[g * 3 + 1] * 2 + m[g * 3 + 2]).join(""); const str = m.map((b, i) => (b ? "rwx"[i % 3] : "-")).join("");
  return <div><div className="grid max-w-sm grid-cols-4 gap-1 text-center text-xs"><span />{["r (4)", "w (2)", "x (1)"].map((x) => <span key={x} className="text-zinc-500">{x}</span>)}{["Владелец", "Группа", "Остальные"].map((w, g) => <Fragment key={w}><span className="text-left text-zinc-400">{w}</span>{[0, 1, 2].map((b) => <button key={b} onClick={() => setM(m.map((v, i) => (i === g * 3 + b ? 1 - v : v)))} className={`rounded py-2 ${m[g * 3 + b] ? "bg-neon text-black" : "bg-white/5 text-zinc-600"}`}>{"rwx"[b]}</button>)}</Fragment>)}</div>
    <div className="mono mt-3 text-sm">chmod <b className="text-neon">{oct}</b> файл &nbsp;→&nbsp; <span className="text-cy">-{str}</span></div></div>;
}
function Hash() {
  const [t, setT] = useState("password"); const h = sha256Hex(t); const h2 = sha256Hex(t + "!");
  return <div className="space-y-2"><input value={t} onChange={(e) => setT(e.target.value)} className="mono w-full rounded-lg border border-edge bg-black/40 px-3 py-2 text-sm outline-none focus:border-neon" /><div className="mono break-all text-xs text-cy">{h}</div><div className="text-xs text-zinc-500">А теперь добавим «!» в конец — хеш полностью другой:</div><div className="mono break-all text-xs">{[...h2].map((c, i) => <span key={i} className={c === h[i] ? "text-zinc-600" : "text-amber-300"}>{c}</span>)}</div></div>;
}
function Dns() {
  const [d, setD] = useState("school.lab"); const [step, setStep] = useState(0); const ip = WORLD.dns[d];
  const steps = ["💻 Браузер: мне нужен " + d, "📒 Спрашиваю DNS-сервер 10.0.0.53: какой IP у " + d + "?", ip ? `📬 DNS отвечает: ${d} → ${ip}` : "❌ DNS отвечает: такого домена нет (NXDOMAIN)", ip ? `🌐 Браузер подключается к ${ip} и запрашивает страницу` : "🚫 Браузеру некуда идти — страница не открывается"];
  return <div className="space-y-3"><div className="flex flex-wrap items-center gap-2 text-sm"><select value={d} onChange={(e) => { setD(e.target.value); setStep(0); }} className="mono rounded-lg border border-edge bg-[#0b1119] px-2 py-1.5">{[...Object.keys(WORLD.dns), "unknown.lab"].map((x) => <option key={x}>{x}</option>)}</select><button onClick={() => setStep((s) => (s >= steps.length ? 1 : s + 1))} className="rounded-lg bg-neon px-3 py-1.5 text-xs font-semibold text-black">{step === 0 ? "Открыть сайт" : "Дальше"}</button></div>
    <div className="space-y-1.5">{steps.slice(0, step).map((s, i) => <div key={i} className={`fadein rounded-lg border px-3 py-2 text-sm ${s.startsWith("❌") || s.startsWith("🚫") ? "border-red-400/40 bg-red-400/5" : "border-neon/30 bg-neon/5"}`}>{s}</div>)}</div></div>;
}
function Risk() {
  const [c, setC] = useState<[number, number]>([3, 3]); const r = c[0] * c[1]; const lv = r >= 6 ? ["Высокий", "#f87171"] : r >= 3 ? ["Средний", "#fbbf24"] : ["Низкий", "#2eea7b"];
  return <div className="flex flex-wrap items-center gap-5"><div><div className="mb-1 text-[11px] text-zinc-500">Ущерб ↑ / Вероятность →</div><div className="grid grid-cols-3 gap-1">{[3, 2, 1].map((i) => [1, 2, 3].map((p) => { const v = i * p; const col = v >= 6 ? "#f87171" : v >= 3 ? "#fbbf24" : "#2eea7b"; const on = c[0] === p && c[1] === i; return <button key={`${i}${p}`} onClick={() => setC([p, i])} className="h-12 w-12 rounded-md text-sm font-semibold text-black" style={{ background: col, outline: on ? "3px solid #fff" : "none", opacity: on ? 1 : 0.7 }}>{v}</button>; }))}</div></div><div className="text-sm"><div>Вероятность <b>{c[0]}</b> × ущерб <b>{c[1]}</b> = <b style={{ color: lv[1] }}>{r}</b></div><div className="mt-1" style={{ color: lv[1] }}>Уровень риска: {lv[0]}</div></div></div>;
}
export function DiagramView({ d }: { d: Diagram }) {
  return <div className="card p-4"><div className="mb-3 text-xs uppercase tracking-wider text-cy">Схема · {d.title}</div>
    {d.type === "flow" && <Flow d={d} />}{d.type === "compare" && <Compare d={d} />}{d.type === "tree" && <Tree d={d} />}{d.type === "layers" && <Tree d={d} layers />}
    {d.type === "special" && (d.id === "caesar" ? <Caesar /> : d.id === "perm" ? <Perm /> : d.id === "hash" ? <Hash /> : d.id === "dns" ? <Dns /> : d.id === "risk" ? <Risk /> : <PassTool />)}</div>;
}
