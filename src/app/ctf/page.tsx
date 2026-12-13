"use client";
import Link from "next/link";
import { Flag, CheckCircle2, Trophy } from "lucide-react";
import { useGame } from "@/store";
import { ALL_TASKS, ctfTasks } from "@/data/tasks";
import { allProfiles } from "@/engines/save";
import { Avatar } from "@/components/character/Avatar";
import { H, Badge } from "@/components/ui";
import { rankFor, levelInfo } from "@/engines/rewards";

const DIFF = ["", "Лёгкий", "Средний", "Сложный", "Эксперт"]; const DC = ["", "#2eea7b", "#fbbf24", "#fb923c", "#f87171"];
const NPC = [["Nova (NPC)", 340], ["Cipher (NPC)", 210], ["Bit (NPC)", 120]] as const;
export default function Ctf() {
  const g = useGame(); if (!g) return null;
  const list = [...ALL_TASKS.filter((t) => t.topic === 15), ...ctfTasks()]; const solved = list.filter((t) => g.tasks[t.id]?.done).length;
  const board = [...allProfiles().map((p) => ({ n: p.name, pts: p.ctfPts, me: p.id === g.id })), ...NPC.map(([n, pts]) => ({ n, pts, me: false }))].sort((a, b) => b.pts - a.pts);
  return <div className="space-y-5"><div className="card flex flex-wrap items-center gap-5 p-5"><div className="overflow-hidden rounded-xl border border-edge" style={{ width: 84, height: 100 }}><Avatar size={84} emotion={solved ? "happy" : "focus"} /></div><div className="flex-1"><div className="mono text-xs tracking-widest text-neon">CAPTURE THE FLAG</div><h1 className="text-2xl font-semibold text-white">CTF Arena</h1><p className="text-sm text-zinc-400">Находи флаги формата <code className="mono text-neon">CYBER{"{...}"}</code> в шифрах, логах, файлах и пакетах. Персонаж участвует в испытании вместе с тобой.</p></div><div className="text-right"><div className="mono text-3xl font-bold text-warn">{g.ctfPts}</div><div className="text-xs text-zinc-500">очков CTF · флагов {solved}/{list.length}</div></div></div>
    <div className="grid gap-5 lg:grid-cols-[1fr_300px]"><div className="grid gap-3 md:grid-cols-2">{list.map((t) => { const d = g.tasks[t.id]?.done; return <Link key={t.id} href={`/ctf/${t.id}`} className={`card p-4 transition hover:border-neon/40 ${d ? "border-neon/30" : ""}`}><div className="mb-2 flex items-center justify-between"><Badge color={DC[t.diff || 1]}>{DIFF[t.diff || 1]}</Badge>{d ? <CheckCircle2 size={18} className="text-neon" /> : <Flag size={16} className="text-zinc-600" />}</div><div className="text-sm font-semibold text-white">{t.title}</div><p className="mt-1 line-clamp-2 text-xs text-zinc-400">{t.story}</p><div className="mt-3 flex gap-2"><Badge color="#fbbf24">{t.xp} очков</Badge><Badge color="#2eea7b">{t.xp} XP</Badge><Badge color="#fbbf24">{t.coins} CC</Badge></div></Link>; })}</div>
      <div className="card h-fit p-4"><div className="mb-3 flex items-center gap-2 text-xs uppercase tracking-wider text-zinc-500"><Trophy size={14} />Рейтинг</div><ol className="space-y-2">{board.map((b, i) => <li key={b.n + i} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${b.me ? "bg-neon/10 text-neon" : "text-zinc-300"}`}><span className="mono w-5 text-zinc-500">{i + 1}</span><span className="flex-1 truncate">{b.n}</span><span className="mono">{b.pts}</span></li>)}</ol><p className="mt-3 text-[11px] leading-relaxed text-zinc-500">В рейтинге — профили из этого браузера и учебные NPC. Данные других устройств сюда не попадают. Твой ранг: {rankFor(levelInfo(g.xp).level)}.</p></div></div></div>;
}
