"use client";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Shell, ansiToSegs, CMDS } from "@/engines/terminal";
import { getFS, countCommand } from "@/store";

interface Line { p?: { u: string; d: string; s: string }; t: string }
const hl = (s: string) => s.split(/(\s+)/).map((w, i) => {
  if (!w.trim()) return <span key={i}>{w}</span>;
  const first = s.slice(0, s.indexOf(w)).trim() === "" || /[|;&]\s*$/.test(s.slice(0, s.indexOf(w)));
  const c = first ? (CMDS.includes(w) ? "text-emerald-400" : "text-red-400") : w.startsWith("-") ? "text-amber-300" : /^['"]/.test(w) ? "text-cyan-300" : /^[|;&<>]+$/.test(w) ? "text-fuchsia-400" : "text-zinc-100";
  return <span key={i} className={c}>{w}</span>;
});

export function TerminalView({ onExit, className = "" }: { onExit?: () => void; className?: string }) {
  const sh = useRef<Shell | null>(null); if (!sh.current) { sh.current = new Shell(getFS()); sh.current.onCmd = countCommand; }
  const [lines, setLines] = useState<Line[]>([{ t: "CyberLab OS 24.04 LTS — виртуальный терминал. Введи help, чтобы увидеть команды." }]);
  const [inp, setInp] = useState(""); const [hi, setHi] = useState(-1); const [, force] = useState(0);
  const end = useRef<HTMLDivElement>(null); const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [lines]);
  useEffect(() => { ref.current?.focus(); }, []);
  const s = sh.current; const pr = s.prompt();
  const run = () => {
    const cmd = inp; const p = s.prompt(); const r = s.exec(cmd);
    setLines((l) => { const n = [...l, { p: { u: p.user, d: p.path, s: p.sign }, t: cmd }]; if (r.clear) return []; if (r.out) n.push({ t: r.out }); return n; });
    setInp(""); setHi(-1); force((x) => x + 1); if (r.exit) onExit?.();
  };
  const key = (e: KeyboardEvent<HTMLInputElement>) => {
    const h = s.history;
    if (e.key === "Enter") { run(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); if (!h.length) return; const i = hi < 0 ? h.length - 1 : Math.max(0, hi - 1); setHi(i); setInp(h[i]); }
    else if (e.key === "ArrowDown") { e.preventDefault(); if (hi < 0) return; const i = hi + 1; if (i >= h.length) { setHi(-1); setInp(""); } else { setHi(i); setInp(h[i]); } }
    else if (e.key === "Tab") { e.preventDefault(); const r = s.complete(inp); setInp(r.line); if (r.options.length) setLines((l) => [...l, { p: { u: pr.user, d: pr.path, s: pr.sign }, t: inp }, { t: r.options.join("  ") }]); }
    else if (e.ctrlKey && e.key.toLowerCase() === "l") { e.preventDefault(); setLines([]); }
    else if (e.ctrlKey && e.key.toLowerCase() === "c") { e.preventDefault(); setLines((l) => [...l, { p: { u: pr.user, d: pr.path, s: pr.sign }, t: inp + "^C" }]); setInp(""); }
  };
  const Prompt = ({ p }: { p: { u: string; d: string; s: string } }) => <span><span className="text-emerald-400">{p.u}</span><span className="text-zinc-400">:</span><span className="text-sky-400">{p.d}</span><span className="text-zinc-300">{p.s} </span></span>;
  return (
    <div className={`flex h-full flex-col overflow-auto bg-[#0b0f14] p-2.5 ${className}`} onClick={() => ref.current?.focus()}>
      {lines.map((l, i) => <div key={i} className="term-line text-zinc-200">{l.p && <Prompt p={l.p} />}{l.p ? hl(l.t) : ansiToSegs(l.t).map((g, j) => <span key={j} className={g.c}>{g.t}</span>)}</div>)}
      <div className="term-line flex items-center">
        <Prompt p={{ u: pr.user, d: pr.path, s: pr.sign }} />
        <div className="relative flex-1"><div aria-hidden className="term-line pointer-events-none absolute inset-0 whitespace-pre">{hl(inp)}</div><input ref={ref} value={inp} onChange={(e) => setInp(e.target.value)} onKeyDown={key} spellCheck={false} autoCapitalize="off" autoComplete="off" aria-label="Терминал" className="term-line w-full bg-transparent text-transparent caret-emerald-400 outline-none" /></div>
      </div>
      <div ref={end} />
    </div>
  );
}
