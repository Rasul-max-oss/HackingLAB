"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, Circle, Lock, FlaskConical, ChevronLeft } from "lucide-react";
import { useGame, useTeacher } from "@/store";
import { topicById, BLOCKS } from "@/data/topics";
import { tasksOfTopic } from "@/data/tasks";
import { lecturesOfTopic } from "@/data/lectures";
import { H, Icon, Badge, Bar } from "@/components/ui";
import { STATE } from "@/features/lectures/state";
import { doneIn } from "@/engines/rewards";

const LV = ["Знакомство", "Знакомство", "Знакомство", "Комбинирование", "Комбинирование", "Комбинирование", "Самостоятельно", "Самостоятельно", "Самостоятельно", "Комплексное испытание"];
export default function TopicPage() {
  const { topic } = useParams<{ topic: string }>(); const g = useGame(); const tc = useTeacher(); const id = Number(topic); const t = topicById(id);
  if (!g) return null; if (!t) return <div className="text-zinc-400">Тема не найдена.</div>;
  const tasks = tasksOfTopic(id); const lec = lecturesOfTopic(id); const b = BLOCKS[t.block - 1]; const locked = tc.locked.includes(id); const d = doneIn(g, id);
  return <div className="space-y-5"><Link href="/academy" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-white"><ChevronLeft size={16} />Academy</Link>
    <div className="card flex flex-wrap items-center gap-4 p-5"><div className="rounded-xl p-3" style={{ background: b.color + "18", color: b.color }}><Icon name={t.icon} size={28} /></div><div className="min-w-0 flex-1"><div className="mono text-[11px] text-zinc-500">БЛОК {b.id} · ТЕМА {t.id}</div><h1 className="text-xl font-semibold text-white">{t.title}</h1><p className="text-sm text-zinc-400">{t.intro}</p><div className="mt-2 max-w-sm"><Bar pct={d * 10} color={b.color} /></div></div><Link href={`/labs/${t.labId}`} className="flex items-center gap-2 rounded-lg bg-cy/15 px-3 py-2 text-sm text-cy hover:bg-cy/25"><FlaskConical size={16} />{t.lab}</Link></div>
    {locked && <div className="flex items-center gap-2 rounded-lg border border-amber-400/30 bg-amber-400/5 p-3 text-sm text-amber-200"><Lock size={16} />Тема закрыта преподавателем.</div>}
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]"><div className="space-y-2"><h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">10 практических заданий</h2>
      {tasks.map((k) => { const p = g.tasks[k.id]; return <Link key={k.id} href={locked ? "#" : `/academy/${id}/${k.n}`} className={`card flex items-center gap-3 p-3 transition ${locked ? "opacity-50" : "hover:border-neon/40"}`}>{p?.done ? <CheckCircle2 className="text-neon" size={20} /> : locked ? <Lock size={18} className="text-zinc-600" /> : <Circle className="text-zinc-600" size={20} />}<div className="mono w-6 text-center text-xs text-zinc-500">{k.n}</div><div className="min-w-0 flex-1"><div className="truncate text-sm font-medium text-white">{k.title}</div><div className="text-[11px] text-zinc-500">{LV[k.n - 1]}{p?.attempts ? ` · попыток: ${p.attempts}` : ""}</div></div><Badge color="#2eea7b">{k.xp} XP</Badge><Badge color="#fbbf24">{k.coins} CC</Badge></Link>; })}</div>
      <div className="space-y-2"><h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">Лекции по теме</h2>{lec.map((l) => { const s = STATE[g.lectures[l.id] || 0]; return <Link key={l.id} href={`/lectures/${l.id}`} className="card flex items-center gap-2 p-3 text-sm hover:border-neon/40"><s.I size={15} style={{ color: s.c }} /><span className="flex-1 text-zinc-200">{l.title}</span></Link>; })}<p className="text-xs text-zinc-500">Теория — 15–20% обучения. Остальное — практика в лаборатории.</p></div></div></div>;
}
