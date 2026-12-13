"use client";
import Link from "next/link";
import { Play, Sparkles, Trophy, BookOpen, Coins } from "lucide-react";
import { useGame, useTeacher } from "@/store";
import { Avatar } from "@/components/character/Avatar";
import { levelInfo, rankFor, ACHS, skillPcts, doneCount } from "@/engines/rewards";
import { ALL_TASKS, taskById } from "@/data/tasks";
import { BLOCKS, TOPICS } from "@/data/topics";
import { LECTURES } from "@/data/lectures";
import { Bar, Badge, Icon, Stat, fmtDate } from "@/components/ui";

export default function Dashboard() {
  const g = useGame(); const tc = useTeacher(); if (!g) return null;
  const li = levelInfo(g.xp); const total = ALL_TASKS.length; const done = ALL_TASKS.filter((t) => g.tasks[t.id]?.done).length;
  const active = Object.entries(g.tasks).filter(([id, p]) => !p.done && p.startedAt && !id.startsWith("pg")).sort((a, b) => (b[1].startedAt || 0) - (a[1].startedAt || 0)).map(([id]) => taskById(id)).find(Boolean);
  const rec = ALL_TASKS.find((t) => !g.tasks[t.id]?.done && !tc.locked.includes(t.topic));
  const lec = LECTURES.find((l) => (g.lectures[l.id] || 0) < 2 && rec && l.topic === rec.topic) || LECTURES.find((l) => (g.lectures[l.id] || 0) < 2);
  const skills = skillPcts(g); const ach = ACHS.filter((a) => g.ach[a.id]);
  const mood = done === 0 ? "neutral" : "happy";
  return <div className="space-y-5">
    <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
      <div className="card relative overflow-hidden p-5 text-center"><div className="mx-auto w-fit"><Avatar size={180} emotion={mood} /></div>
        <div className="mt-2 text-lg font-semibold text-white">{g.name}</div><div className="text-sm text-neon">{rankFor(li.level)}</div>
        <div className="mt-3 text-left"><div className="mb-1 flex justify-between text-xs text-zinc-400"><span>Уровень {li.level}</span><span>{li.into}/{li.need} XP</span></div><Bar pct={li.pct * 100} /></div>
        <div className="mt-3 grid grid-cols-3 gap-2"><Stat label="XP" value={g.xp} color="#2eea7b" /><Stat label="CC" value={g.coins} color="#fbbf24" /><Stat label="Задания" value={done} color="#38bdf8" /></div>
        <Link href="/profile" className="mt-3 inline-block text-xs text-cy hover:underline">Изменить внешний вид →</Link></div>
      <div className="space-y-5">
        <div className="card border-neon/20 p-5">
          <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-wider text-neon"><Play size={14} />{active ? "Активная миссия" : "Начни здесь"}</div>
          {(active || rec) ? (() => { const t = (active || rec)!; return <div className="flex flex-wrap items-center gap-4"><div className="min-w-0 flex-1"><div className="mono text-[11px] text-zinc-500">ТЕМА {t.topic}{t.ctf ? " · CTF" : ` · ЗАДАНИЕ ${t.n}`}</div><div className="text-lg font-semibold text-white">{t.title}</div><p className="mt-1 text-sm text-zinc-400">{t.story}</p><div className="mt-2 flex gap-2"><Badge color="#2eea7b">+{t.xp} XP</Badge><Badge color="#fbbf24">+{t.coins} CC</Badge></div></div><Link href={t.id.startsWith("c-") ? `/ctf/${t.id}` : `/academy/${t.topic}/${t.n}`} className="rounded-lg bg-neon px-4 py-2.5 text-sm font-semibold text-black hover:brightness-110">{active ? "Продолжить" : "Начать"}</Link></div>; })() : <div className="text-sm text-zinc-300">Все 160 заданий выполнены — ты настоящий специалист!</div>}
          {active && rec && rec.id !== active.id && <div className="mt-3 border-t border-edge pt-3 text-xs text-zinc-400">Рекомендуем дальше: <Link className="text-cy" href={`/academy/${rec.topic}/${rec.n}`}>{rec.title}</Link></div>}
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="card p-4"><div className="mb-3 flex items-center justify-between text-xs uppercase tracking-wider text-zinc-500"><span>Прогресс курса</span><span className="mono text-neon">{done}/{total}</span></div><Bar pct={(done / total) * 100} h={8} />
            <div className="mt-3 space-y-2">{BLOCKS.map((b) => { const ids = TOPICS.filter((t) => t.block === b.id).map((t) => t.id); const d = ALL_TASKS.filter((t) => ids.includes(t.topic) && g.tasks[t.id]?.done).length; return <div key={b.id}><div className="flex justify-between text-[11px] text-zinc-400"><span>Блок {b.id}. {b.title}</span><span>{d}/{ids.length * 10}</span></div><Bar pct={(d / (ids.length * 10)) * 100} color={b.color} h={4} /></div>; })}</div></div>
          <div className="card p-4"><div className="mb-3 text-xs uppercase tracking-wider text-zinc-500">Навыки</div><div className="space-y-2">{skills.map((s) => <div key={s.skill}><div className="flex justify-between text-[11px] text-zinc-400"><span>{s.skill}</span><span>{s.pct}%</span></div><Bar pct={s.pct} color="#38bdf8" h={4} /></div>)}</div></div>
        </div>
      </div>
    </div>
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="card p-4"><div className="mb-3 flex items-center gap-2 text-xs uppercase tracking-wider text-zinc-500"><Sparkles size={14} />Последняя активность</div>{g.activity.length ? <ul className="space-y-2 text-sm">{g.activity.slice(0, 6).map((a, i) => <li key={i} className="flex justify-between gap-3"><span className="text-zinc-300">{a.text}</span><span className="shrink-0 text-[11px] text-zinc-600">{fmtDate(a.t)}</span></li>)}</ul> : <div className="text-sm text-zinc-500">Пока пусто.</div>}</div>
      <div className="card p-4"><div className="mb-3 flex items-center gap-2 text-xs uppercase tracking-wider text-zinc-500"><Trophy size={14} />Достижения ({ach.length}/{ACHS.length})</div><div className="flex flex-wrap gap-2">{ACHS.map((a) => <div key={a.id} title={`${a.name}: ${a.desc}`} className={`flex h-10 w-10 items-center justify-center rounded-lg ${g.ach[a.id] ? "bg-warn/15 text-warn" : "bg-white/5 text-zinc-700"}`}><Icon name={a.icon} /></div>)}</div></div>
      <div className="card p-4"><div className="mb-3 flex items-center gap-2 text-xs uppercase tracking-wider text-zinc-500"><BookOpen size={14} />Рекомендуем прочитать</div>{lec ? <Link href={`/lectures/${lec.id}`} className="block rounded-lg border border-edge bg-black/20 p-3 hover:border-neon/40"><div className="text-sm font-medium text-white">{lec.title}</div><p className="mt-1 text-xs text-zinc-400">{lec.intro}</p><div className="mt-2 flex items-center gap-1 text-[11px] text-warn"><Coins size={12} />+8 XP и +4 CC за первое прочтение</div></Link> : <div className="text-sm text-zinc-500">Все лекции прочитаны!</div>}</div>
    </div></div>;
}
