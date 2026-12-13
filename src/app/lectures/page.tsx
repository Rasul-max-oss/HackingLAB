"use client";
import Link from "next/link";
import { useGame } from "@/store";
import { BLOCKS, TOPICS } from "@/data/topics";
import { LECTURES } from "@/data/lectures";
import { H, Icon, Badge } from "@/components/ui";
import { BookOpen } from "lucide-react";
import { STATE } from "@/features/lectures/state";

export default function Lectures() {
  const g = useGame(); if (!g) return null;
  const read = LECTURES.filter((l) => (g.lectures[l.id] || 0) >= 2).length;
  return <div><H sub={`Cyber Knowledge — ${LECTURES.length} коротких лекций по 16 темам. Прочитано: ${read}. За первое прочтение — XP и Cyber Coins, за проверку понимания — ещё бонус.`}>Lectures</H>
    {BLOCKS.map((b) => <section key={b.id} className="mb-8"><h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider" style={{ color: b.color }}><span className="h-px w-6" style={{ background: b.color }} />Блок {b.id}. {b.title}</h2>
      <div className="grid gap-4 lg:grid-cols-2">{TOPICS.filter((t) => t.block === b.id).map((t) => <div key={t.id} className="card p-4"><div className="mb-3 flex items-center gap-2"><div className="rounded-lg bg-white/5 p-2 text-zinc-300"><Icon name={t.icon} /></div><div><div className="text-sm font-medium text-white">{t.id}. {t.title}</div><div className="text-[11px] text-zinc-500">{t.desc}</div></div></div>
        <div className="space-y-1.5">{LECTURES.filter((l) => l.topic === t.id).map((l) => { const s = STATE[g.lectures[l.id] || 0]; return <Link key={l.id} href={`/lectures/${l.id}`} className="flex items-center gap-3 rounded-lg border border-edge bg-black/20 px-3 py-2 text-sm transition hover:border-neon/40"><s.I size={16} style={{ color: s.c }} /><span className="flex-1 text-zinc-200">{l.title}</span><Badge color={s.c}>{s.t}</Badge></Link>; })}</div></div>)}</div></section>)}
    <div className="flex items-center gap-2 text-xs text-zinc-500"><BookOpen size={14} />Совет: после лекции переходи в соответствующую лабораторию — теория занимает 15–20% обучения, остальное — практика.</div></div>;
}
