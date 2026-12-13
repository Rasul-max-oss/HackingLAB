"use client";
import Link from "next/link";
import { useGame } from "@/store";
import { BLOCKS, TOPICS } from "@/data/topics";
import { ALL_TASKS } from "@/data/tasks";
import { doneIn } from "@/engines/rewards";
import { H, Icon, Bar, Badge } from "@/components/ui";
import { AvatarHead } from "@/components/Providers";
import { levelInfo, rankFor } from "@/engines/rewards";

export default function Academy() {
  const g = useGame(); if (!g) return null;
  const done = ALL_TASKS.filter((t) => g.tasks[t.id]?.done).length;
  return <div><H sub="4 блока · 16 тем · 160 практических заданий. Каждая тема — своя лаборатория и 10 заданий по нарастающей сложности.">Academy</H>
    <div className="card mb-6 flex items-center gap-4 p-4"><AvatarHead size={52} emotion={done ? "happy" : "focus"} /><div className="min-w-0 flex-1"><div className="mb-2 flex justify-between text-sm"><span className="text-zinc-300">{g.name} · {rankFor(levelInfo(g.xp).level)} · выбери миссию</span><span className="mono text-neon">{done} / {ALL_TASKS.length}</span></div><Bar pct={(done / ALL_TASKS.length) * 100} h={8} /></div></div>
    {BLOCKS.map((b) => { const ts = TOPICS.filter((t) => t.block === b.id); const bd = ts.reduce((a, t) => a + doneIn(g, t.id), 0); return <section key={b.id} className="mb-8">
      <div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider" style={{ color: b.color }}><span className="h-px w-6" style={{ background: b.color }} />Блок {b.id}. {b.title}</h2><span className="mono text-xs text-zinc-500">{bd}/{ts.length * 10}</span></div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">{ts.map((t) => { const d = doneIn(g, t.id); return <Link key={t.id} href={`/academy/${t.id}`} className="card group p-4 transition hover:border-neon/40">
        <div className="mb-3 flex items-center justify-between"><div className="rounded-lg p-2" style={{ background: b.color + "18", color: b.color }}><Icon name={t.icon} /></div><span className="mono text-xs text-zinc-500">ТЕМА {t.id}</span></div>
        <div className="text-sm font-semibold text-white">{t.title}</div><p className="mt-1 line-clamp-2 min-h-[32px] text-xs text-zinc-400">{t.desc}</p>
        <div className="mt-3"><Bar pct={d * 10} color={b.color} /><div className="mt-1.5 flex justify-between text-[11px] text-zinc-500"><span>{d}/10 заданий</span>{d === 10 ? <Badge color="#2eea7b">пройдено</Badge> : <span className="text-zinc-600">{t.lab}</span>}</div></div></Link>; })}</div></section>; })}</div>;
}
